# 주기적인 대량 데이터 유입으로 인한 웹 UI 응답 지연 개선

- 상태 초안
- 프로젝트 ClariPlatform WorkList
- 검색 설명 검사 목록에 시리즈 31,850건을 누적하고 같은 행을 클릭했다. Chrome Performance에서 DICOM 변환 비용을 추적하고 React Profiler로 썸네일이 다시 만들어지는 이유를 확인했다.

---

ClariPlatform WorkList는 서버에서 대량의 DICOM 시리즈 정보를 주기적으로 받아 목록을 갱신한다. **데이터가 쌓일수록 갱신할 때마다 화면이 멈춘 듯 느려졌다.** 이미 화면에 보이는 행을 클릭해도 한동안 반응이 없다가 뒤늦게 썸네일 영역이 펼쳐졌다.

<!-- chart:click -->
```text
다음 화면이 표시되기까지 · 중앙값 · 한 칸 약 20ms
개선 전  █████████████████████████  496ms
개선 후  █                           24ms
```
<!-- /chart -->

갱신 중에 같은 행을 클릭한 뒤 화면이 다시 그려지기까지 걸린 시간으로 응답성을 비교했다. 개선 전후 버전을 모두 프로덕션으로 빌드해 같은 조건에서 세 번씩 측정하니 **응답 시간 중앙값이 496ms에서 24ms로 줄었다.**

한 행을 여는 데 왜 전체 목록의 크기가 영향을 줬을까? 성능 기록을 따라가 보니 갱신 때마다 메인 스레드가 기존 데이터까지 다시 변환하고 정렬하느라 사용자 입력을 제때 처리하지 못했다. 상세 영역에서는 선택만 바꿔도 썸네일을 새로 만들고 있었다.

도식에서 █는 작업이 이어지는 구간, ↓는 다음 단계다. 실측 그래프에는 단위와 측정값을 함께 적었다.

## 01. 성능창을 열고 어디부터 봐야 할까?

병목을 처음 찾을 때는 개발 환경에서 녹화했다. 위의 개선 전후 비교와는 별도 기록이다. 메모리 그래프가 화면 대부분을 채우고 있었지만, 그래프 오른쪽 끝의 힙 크기보다 왼쪽의 빨간 숫자가 먼저 눈에 들어왔다. 검사 하나를 클릭하고 다음 화면이 나오기까지 4초가 넘었다.

![① INP 4,125ms와 ② 메모리 표시 체크박스를 표시한 성능창](images/01-inp.png)

*그림 1. 대화 중 화면에 펜으로 표시한 안내 그림이다. 그림 1~4는 AI로 주석을 넣은 참고용 이미지여서 일부 글자나 숫자가 다르게 보일 수 있다. 수치는 최초 캡처와 별도 실험 기록을 기준으로 적었다.*

재현할 때는 Chrome 개발자 도구의 성능 탭에서 녹화를 시작하고 누적 갱신 중 목록 행을 클릭한다. 녹화를 멈춘 뒤 상호작용 트랙에서 긴 Pointer 막대를 선택한다. 메모리 그래프가 너무 크면 표시를 끄고 ‘기본’ 트랙 왼쪽 삼각형을 펼친다.

|클릭부터 다음 화면까지|최초 개발 환경 기록|살펴볼 곳|
|---|---:|---|
|입력 지연|약 1.27초|클릭 직전부터 메인 스레드를 점유하던 작업|
|처리 기간|약 2.74초|이벤트 처리 중 실행된 함수|
|표시 지연|115ms|처리가 끝난 뒤 다음 화면이 그려질 때까지|

입력 지연과 처리 기간은 서로 다른 구간이다. 클릭하기 전에 이미 시작된 작업 때문에 1.27초를 기다릴 수 있다. 아래에서 추적한 함수는 두 번째 구간에 있었다. 그 함수 하나로 4.125초 전체를 설명할 수는 없다.

**녹화 화면에서 시간을 좁히는 순서**

```text
Performance · 누적 시작 → 행 클릭 → 녹화 종료
 ├─ CPU     ▂▃▅▂▃▆▃▂▇▇▃▂████▃▂██████
 ├─ NET     ━━━    ━━━    ━━━    ━━━
 ├─ Frames                         프레임 공백 확인
 ├─ Interactions       [ Pointer ]  느린 입력 선택
 ├─ Main / 기본      [작업][작업██][작업███]
 │                    └─ Function Call
 └─ 하단    요약 │ 상향식 │ 호출 트리 │ 이벤트 로그
```

개발자 도구를 열고 성능 탭에서 녹화한다. 처음에는 CPU와 네트워크 제한을 끈다. 전체 타임라인에서 반복되는 노란 구간을 찾아 초반과 후반을 비교한다. 그런 다음 클릭 전부터 이어진 태스크와 클릭 뒤 시작된 태스크를 구분한다. 위 그림의 막대 길이는 화면을 읽는 순서를 보여 주는 예시다.

## 02. 노란색이 길게 보이면 어떤 함수를 찾아야 할까?

상단 CPU 그래프에서 노란색은 스크립트 실행, 보라색은 렌더링, 초록색은 그리기를 뜻한다. 메인 트랙에서 경고 표시가 붙은 긴 작업을 찾고, 아래의 상향식(Bottom-up) 탭을 자체 시간순으로 정렬했다.

![상향식 탭의 968.4ms와 호출자를 여는 삼각형](images/02-bottom-up.png)

*그림 2. 노란 원은 선택 구간에서 함수 자체가 소비한 시간이다. 파란 원을 누르면 이 함수를 부른 곳을 볼 수 있다.*

전체 녹화에서는 danfojs 관련 익명 함수가 2,974.9ms, naturalizeDataset이 2,929.8ms였다. 느린 상호작용의 처리 구간만 선택하자 순위가 바뀌었다. 구간을 바꾸면 집계 범위도 바뀐다.

|선택 구간의 활동|자체 시간|총시간|
|---|---:|---:|
|naturalizeDataset|968.4ms (35.3%)|983.6ms|
|익명 함수 · chunk|490.7ms|2,727.9ms|
|antd의 f|305.6ms|320.9ms|
|스타일 다시 계산|115.5ms|115.5ms|
|Worklist.tsx의 익명 함수|70.5ms|1,803.4ms (65.8%)|

**입력 대기와 이벤트 처리를 가르는 경계**

```text
클릭 발생             처리 시작                       다음 화면
   │                    │                                │
   ├── 대기 1.27초 ─────┼── 처리 2.74초 ──────┬─ 115ms ──┤
   │                    │                     │          │
   이전 작업 확인        상향식에서 함수 추적    표시 지연 확인
```

세 구간은 반올림된 값이다. 첫 번째 구간의 원인을 찾을 때는 Pointer 시작점보다 왼쪽으로 시야를 넓힌다. 두 번째 구간을 분석할 때는 선택 범위가 다른 갱신 회차를 포함하지 않는지 확인한다.

## 03. 1,803.4ms의 근거는 어디에 있을까?

그림 2 하단의 Worklist.tsx:57:15 행에서 ‘총시간’ 열을 읽은 값이다. 자체 시간은 해당 함수 안에서 직접 쓴 시간이고 총시간에는 호출한 하위 함수도 들어간다. 따라서 여기에 968.4ms를 더하면 겹치는 구간을 중복 계산한다.

![naturalizeDataset 아래에 펼쳐진 호출자 Worklist.tsx 링크](images/03-caller.png)

*그림 3. 상향식에서는 아래로 펼칠수록 호출자가 나온다. 실제 호출 방향은 Worklist.tsx에서 naturalizeDataset 쪽이다.*

라이브러리 링크 대신 두 번째 줄의 Worklist.tsx 링크를 눌렀다. 57행 15열은 개발 서버가 보여 준 함수의 시작 위치였다. 저장소의 개선 전 스냅샷에서는 같은 Effect가 67행, 변환이 76행에 있다.

**같은 호출 관계를 두 방향으로 읽기**

```text
상향식에서 펼친 순서              실제 실행 방향
▼ naturalizeDataset              Worklist.tsx · Effect
  └─ Worklist.tsx                    ↓
                                 series.map(...)
                                     ↓
                                 naturalizeDataset

Worklist.tsx 총시간 1,803.4ms
 ├─ 자체 시간 70.5ms
 └─ 하위 호출 포함 1,732.9ms
     ├─ DICOM 변환 경로
     └─ 그 밖의 하위 호출
```

총시간에서 자체 시간을 뺀 1,732.9ms는 하위 호출 전체다. 특정 함수에 귀속할 시간은 해당 호출 경로를 더 펼쳐서 확인한다. 상향식에서 같은 이름의 함수가 여러 경로에 걸쳐 합산될 수 있기 때문이다.

## 04. 한 행을 열었는데 왜 목록 전체를 변환할까?

![57행 Effect와 59행 series.map을 표시한 소스 화면](images/04-map.png)

*그림 4. 함수의 시작 위치에서 두 줄 더 내려가면 변환 대상이 보인다.*

`worklist/before/Worklist.tsx`

```tsx
useEffect(() => {
  if (
    isSeriesFetching ||
    isTransactionsFetching ||
    isSeriesTimestampsFetching ||
    !series
  )
    return;

  const _series = series.map(DicomMetaDictionary.naturalizeDataset);
  let seriesTableDict = _series.reduce((acc, curr) => {
    if (!acc[curr.StudyInstanceUID]) {
      acc[curr.StudyInstanceUID] = [];
    }
    acc[curr.StudyInstanceUID].push(curr);
    return acc;
  }, {});

  Object.values(seriesTableDict).forEach((instances) => {
    instances.sort((a, b) => Number(a.SeriesNumber) - Number(b.SeriesNumber));
  });
```

map의 입력은 현재 series 배열 전체다. 이어서 reduce로 검사별로 묶고 각 그룹을 정렬한다. 이 코드에는 이미 변환한 행을 건너뛰는 분기가 없다.

가령 매회 500건을 추가하고 회차마다 한 번씩 실행한다면 10회째 목록에는 5,000건이 있지만 누적 변환 대상은 500 × (1 + 2 + … + 10) = 27,500건이다. 실제 실험은 회당 3,185건씩 10회였다. 같은 가정을 적용하면 175,175건이다. 두 수치 모두 반복 구조를 설명하는 계산 예시다. 실제 함수 호출 횟수를 센 값은 아니다.

**매번 새로 들어온 500건과 다시 읽는 기존 행**

```text
예시 · 한 칸은 500건
1회   ▓            500건
2회   █▓         1,000건
3회   ██▓        1,500건
5회   ████▓      2,500건
10회  █████████▓ 5,000건
      █ 이전 회차에도 있던 행   ▓ 신규 행

전체 변환 → 검사별 그룹화 → 그룹별 정렬
                               ↓
화면 상태 반영 ← 작업 이력 연결 ← Study 목록 생성
```

조회 건수가 늘어날 때만 느린지 확인하려면 같은 데이터 양을 반복하는 조건도 둔다. 비교 화면의 ‘고정량 반복’과 ‘누적 시작’이 그 용도다. 이 글의 최종 수치는 누적 조건에서 얻었다.

## 05. 정렬만 바꿔도 변환될까?

Effect 끝까지 내려가 의존성 배열을 확인했다.

![개선 전 Effect 의존성 배열의 시작과 이전 상태 저장 코드](images/05-dependencies.png)

*그림 5. 캡처 오른쪽에서 잘린 항목까지 아래에 원본 코드로 옮겼다.*

`worklist/before/Worklist.tsx`

```tsx
}, [
  isSeriesFetching,
  isTransactionsFetching,
  isSeriesTimestampsFetching,
  filters,
  worklistSort,
  series,
  transactions,
  seriesTimestamps,
]);
```

|변경된 값|Effect가 다시 실행되는 이유|
|---|---|
|세 가지 isFetching|요청 중에는 조기 반환한다. 모두 끝나면 다시 가공 단계에 들어갈 수 있다.|
|filters, worklistSort|UI 조건 변경이 변환과 같은 Effect를 실행한다.|
|series, transactions, seriesTimestamps|다른 데이터만 바뀌어도 동일한 가공 경로를 탄다.|

여기서 첫 번째 설계 결정을 내릴 수 있다. 원본 DICOM을 화면에서 쓸 값으로 바꾸는 일은 새 응답이 왔을 때 수행한다. 필터와 정렬을 바꿀 때는 변환된 값을 재사용한다. 그래서 먼저 고친 곳은 병목을 발견한 컴포넌트보다 앞단에 있는 useSeries였다.

**어떤 시점에 같은 코드가 다시 실행될까?**

```text
자동 갱신 시작
    ↓
isFetching 중 하나가 true → Effect 진입 → 조기 반환
    ↓
모든 조회 완료 · series 존재
    ↓
Effect 재실행 ────────────┐
필터 변경 ────────────────┤
정렬 변경 ────────────────┤
Transaction만 변경 ───────┘
                          ↓
                 전체 series.map 실행 가능
```

필터나 정렬이 바뀌면 보이는 행의 순서나 범위는 바뀐다. 이미 파싱한 DICOM 태그의 의미까지 바뀌지는 않는다. 변환을 API 조회 단계로 옮긴 이유다.

## 06. Web Worker를 실제로 어디에 도입했을까?

`src/react-query-hook/useSeries.tsx`

```tsx
try {
  const res = await apiClient.get(
    `/dicomWeb/${dataSourceId}/series?includefield=StudyDescription,SeriesNumber,PatientSex,PatientName&limit=5000`,
    { signal, responseType: worklist ? "arraybuffer" : "json" }
  );
  if (res.status === 204) return [];

  return worklist ? decodeDicomRows<WorklistSeries>(res.data, signal) : res.data;
```

일반 조회의 JSON 경로를 유지하고 Worklist 조회에는 ArrayBuffer 경로를 뒀다. 응답이 비어 있는 204는 빈 배열로 끝낸다.

**🔴 개선 전**

```text
Main Thread
──────────────────────────────────────────
 API 응답
    ↓
 [JSON 파싱]
 [DICOM 데이터 변환 ████████████████]
 [데이터 그룹화 ████████]
 [데이터 정렬 █████]
 [화면 렌더링 ███]
    ↓
 사용자 클릭 처리
──────────────────────────────────────────
       ↑
       클릭해도 앞선 작업이 끝날 때까지 대기
```

클릭은 데이터 변환 도중에 들어올 수 있다. 실행 중인 동기 JavaScript가 끝나야 브라우저가 입력 이벤트를 처리할 기회를 얻는다. 위 그림은 그런 경우를 단순화한 예시다. 각 블록의 길이는 측정값이 아니며 모든 클릭이 페인트 뒤에 처리된다는 뜻도 아니다.

**🟢 개선 후**

```text
Main Thread                 Web Worker
──────────────────          ──────────────────
 API 응답
    │
    └── 데이터 전달 ────────→ JSON 파싱
                              DICOM 변환
 사용자 클릭 처리 가능         ████████████
 키보드 입력 처리 가능         ████████████
 화면 렌더링 가능              ████████████
    │                              │
    ←──── 변환 결과 전달 ──────────┘
    ↓
 데이터 그룹화 및 정렬
```

그림을 세로로 읽으면 메인 스레드가 다시 바빠지는 지점도 보인다. 결과를 받는 순간부터 객체를 누적하고 그룹을 만드는 일은 여전히 남아 있다. 이 부분을 별도로 측정한 것이 09장의 작업 분할 실험이다.

```text
기존  Main    수신 → JSON 파싱 → DICOM 변환 → 그룹화 → 정렬 → 화면 갱신

개선  Main    수신 → 버퍼 전달 ── 입력과 화면 갱신 가능 ── 결과 수신 → 그룹화·정렬
                       ↓                                 ↑
      Worker           문자열 디코딩 → JSON 파싱 → DICOM 변환
```

Worker는 별도 실행 환경에서 변환을 맡는다. 목록 그룹화와 정렬, 결과를 전달받는 일은 여전히 메인 스레드에 남는다. 전체 응답을 다시 받으면 Worker도 전체를 변환한다. 증분 처리까지 구현한 것으로 해석하면 안 된다.

## 07. ArrayBuffer로 받는 일도 비용이 들지 않을까?

가장 먼저 든 의문이었다. 응답을 받는 동안 메모리 할당과 버퍼 관리 비용은 남는다. 관건은 이미 만들어진 객체를 바이트로 되돌릴 일이 있는가였다. 이 구현은 처음부터 응답 바이트를 받으므로 메인 스레드에서 객체를 먼저 만들 필요가 없다. 서버는 똑같은 JSON을 보낸다.

```ts
// B. JSON을 파싱한 뒤 객체 배열을 구조화 복제로 전달
worker.postMessage(rows)

// C. 바이트 버퍼의 소유권을 이전
worker.postMessage(buffer, [buffer])
```

왜 buffer를 두 번 썼을까? 첫 번째 인자는 메시지 내용이고 두 번째 배열은 소유권을 이전할 객체 목록이다. 전달 후 보낸 쪽 버퍼는 분리되어 기존 내용을 읽을 수 없다. 반대 방향으로 돌아오는 JavaScript 객체 배열에는 복제 비용이 남는다.

### Worker에서는 왜 500건씩 보낼까?

`src/react-query-hook/dicomRows.worker.ts`

```tsx
self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  const rows: Record<string, unknown>[] = JSON.parse(new TextDecoder().decode(data));
  // dcmjs installs accessors on datasets and a custom formatter on PN values.
  // Resolve the display name before crossing the structured clone boundary.
  for (let start = 0; start < rows.length; start += 500) {
    const batch = rows.slice(start, start + 500).map((row) => {
      const dataset = { ...DicomMetaDictionary.naturalizeDataset(row) };
      if (dataset.PatientName != null) dataset.PatientName = dataset.PatientName.toString();
      return dataset;
    });
    try {
      self.postMessage(batch);
    } catch (error) {
      // Nested DICOM sequences can still contain dcmjs proxies.
      if (!(error instanceof DOMException && error.name === "DataCloneError")) {
        throw error;
      }
      self.postMessage(JSON.parse(JSON.stringify(batch)));
    }
  }
  self.postMessage(null);
};
```

전체 JSON 파싱은 한 번에 수행한다. 이후 500건 단위로 변환 결과를 보내 한 번에 넘기는 객체 묶음의 크기를 제한한다. 이름은 전송 전에 문자열로 변환한다. 중첩 데이터의 프록시 때문에 DataCloneError가 발생하면 해당 묶음을 JSON으로 다시 직렬화해서 전송한다. 마지막 null은 완료 신호다. 메인 스레드는 결과를 모두 모은 후 Promise를 완료하므로 500건마다 화면을 다시 그리지 않는다. 500이 최적인지는 따로 측정하지 않았다.

**객체로 전달할까, 바이트로 전달할까?**

```text
기존 처리
네트워크 바이트 → 문자열 → JSON.parse → DICOM 변환
                  └──────── Main ─────────┘

B · JSON + Worker
Main                         Worker
문자열 디코딩
JSON.parse()
객체 배열 ── 구조화 복제 ──→ 객체 배열
                             DICOM 변환

C · ArrayBuffer + Worker
Main                         Worker
버퍼 수신 ── 소유권 이전 ──→ TextDecoder
버퍼 분리                    JSON.parse()
                             DICOM 변환
```

브라우저는 네트워크로 바이트를 받는다. Axios가 이미 만든 객체를 다시 문자열로 바꿔 버퍼로 만드는 구현이라면 변환 비용이 추가될 것이다. 여기서는 응답 형식을 처음부터 바꾸므로 그 왕복이 없다.

**왜 postMessage에 buffer가 두 번 들어갈까?**

```text
예시 · 입력 버퍼가 100MB라면

postMessage(buffer)
Main 100MB ────── 복제 ──────→ Worker 100MB
     원본 사용 가능

postMessage(buffer, [buffer])
Main 100MB ─── 소유권 이전 ───→ Worker 100MB
     전송 후 byteLength = 0
```

100MB는 원리를 설명하는 가정이다. 실제 프로세스 메모리가 정확히 두 배가 된다는 예측은 아니다. 전송 목록은 입력 버퍼에만 적용하고, 반환하는 객체 묶음은 복제한다.

**500건씩 보내면 화면도 그때마다 바뀔까?**

```text
예시 · 5,000건
Worker                          Main
JSON 전체 파싱
1~500 변환 ───────────────────→ rows 500개
501~1,000 변환 ───────────────→ rows 1,000개
        ⋮                              ⋮
4,501~5,000 변환 ─────────────→ rows 5,000개
null ─────────────────────────→ close → resolve(rows)
```

마지막 null을 받기 전에는 중간 배열을 React Query의 완료 값으로 반환하지 않는다. 작은 메시지 여러 개와 한 번의 목록 결과 반영을 구분해야 한다.

**수신부터 완료까지 더 오래 걸려도 클릭이 빨라질 수 있을까?**

```text
가상 예시 · 실제 녹화 수치와 구분

기존   Main   [파싱 300ms][변환 900ms]          총 1,200ms

분리   Main   [전달 10ms] … 입력 가능 … [수신 100ms]
       Worker            [파싱 300ms][변환 900ms]
       합산 경과 시간 1,310ms · Main 작업 110ms
```

직렬로 진행된다고 단순화한 예시다. 완료 시간과 메인 스레드 점유 시간을 따로 비교해야 한다는 가설을 세웠다. 실제로는 아래 B/C 실험에서 두 지표가 모두 줄었다.

### B와 C를 같은 조건으로 비교했다

양쪽 모두 Worker와 작업 분할을 사용했다. 별도 Chrome에서 B → C → C → B 순으로 실행했다. 아래는 각 두 실행의 평균이다.

|항목|B · JSON 객체 복제|C · 버퍼 이전|
|---|---:|---:|
|메인 스레드 전체 작업|3,025ms|1,572.5ms|
|실행별 최대 프레임 간격|250ms|91.5ms|
|50ms 초과 작업 수|8.5회|1회|
|10회 누적 실험 경과 시간|11.63초|10.65초|

메인 스레드 작업은 약 48% 줄었다. 이 차이는 JSON 파싱 위치와 입력 복제 방식이 함께 바뀐 결과다. 최초 녹화에서 JSON.parse만의 비용을 분리하지 않았으므로 48% 전부를 복제 비용으로 볼 수 없다.

|누적 시리즈|B 1차(ms)|B 2차|C 1차|C 2차|
|---|---|---|---|---|
|3,185|17|17|33|150|
|6,370|33|33|17|17|
|9,555|50|67|17|17|
|12,740|67|67|17|17|
|15,925|117|117|17|33|
|19,110|150|117|17|17|
|22,295|133|150|17|17|
|25,480|183|167|17|17|
|28,665|267|217|17|17|
|31,850|250|233|17|17|

<!-- chart:transport -->
**실측 · 메인 스레드 평균 작업 시간**

```text
B  ██████████████████████████████  3,025ms
C  ████████████████  1,572.5ms
```

**실측 · 실행별 최대 프레임 간격의 평균**

```text
B  █████████████████████████  250ms
C  █████████  91.5ms
```
<!-- /chart -->

프레임 간격은 비교 화면에서 requestAnimationFrame 호출 사이의 최댓값을 기록했다. C 두 번째 실행의 첫 회차에는 150ms가 나왔다. 첫 실행의 매끄러운 구간만 골라 보면 놓치기 쉬운 편차다.

## 08. 워커가 실제로 실행됐다는 근거

성능창의 Main 아래에서 Dedicated Worker 트랙을 펼치고 해당 스크립트의 URL을 확인했다. C의 두 기록에서 dicomRows.worker 번들의 CPU 프로필이 Worker 스레드에 있었다. 빌드 결과의 메시지 처리 함수에서도 JSON 파싱과 naturalizeDataset 호출을 확인했다. 프로덕션 CPU 표본에 원래 함수명은 남지 않아 개별 함수의 이동 시간을 수치화하지 않았다.

|관찰한 기록|C 첫 실행|C 두 번째 실행|
|---|---:|---:|
|Dedicated Worker 프로필|11개|10개|
|Worker의 10ms 초과 태스크|33개|30개|
|Main의 50ms 초과 태스크|0개|2개|

프로필 개수는 동시 실행된 Worker 수와 다르다. 두 번째 실행의 Main에는 약 96.7ms, 59.5ms 작업도 남아 있었다. 이 기록만으로 두 작업의 원인을 목록 가공이라고 단정할 수 없어 다음 실험에서는 목록 가공의 시작과 끝을 따로 표시했다.

**성능창의 Worker 트랙을 읽는 순서**

```text
시간 →
Main       [전달]     [수신] [전달]        [수신]
Worker ①     [파싱 · 변환██]
Worker ②                       [파싱 · 변환████]
                ↑
          스크립트 URL과 실행 스레드 확인
```

한 번의 조회가 끝나면 Worker를 종료한다. 여러 Worker 트랙이 보일 때는 시작과 종료 시간을 함께 봐야 동시 실행인지 순차 실행인지 알 수 있다.

## 09. 왜 8ms이고, 왜 setTimeout에 0을 넣었을까?

**총 200ms를 일하는 두 가지 방법**

```text
예시 · 네 개의 연산이 각 50ms라고 가정

🔴 연속 실행
0          50         100        150       200ms
[그룹화████][목록█████][매핑█████][정렬█████]
     ↑ 클릭 도착                          ↑ 처리 기회

🟢 중간에 실행권 반환
[그룹화] → 입력 기회 → [목록] → 렌더링 기회
    → [매핑] → 입력 기회 → [정렬]
```

50ms씩 끊더라도 한 구간이 이미 길다. 개념을 보여 주기 위해 구간을 크게 잡았다. 실험에서는 더 짧은 구간을 목표로 시간을 검사했다.

**8ms 예산과 실제 중단 지점**

```text
60Hz 한 프레임 ≈ 16.67ms
[ 데이터 가공 목표 8ms ][ 다른 작업 여유 약 8.67ms ]

그룹화 3ms → yield → 누적 3ms → 계속
목록   2ms → yield → 누적 5ms → 계속
매핑   4ms → yield → 누적 9ms → 예약 후 반환
정렬   3ms → 다음 태스크에서 재개
```

1ms나 4ms로 줄이면 더 자주 예약할 수 있고, 16ms까지 늘리면 60Hz에서도 화면을 그릴 여유가 적다. 이 값들을 직접 대조한 실험은 없었다. 8ms는 제어 가능한 중단 지점에서 검사하는 기준이다.

**setTimeout(resume, 0)과 이벤트 루프**

```text
runWorklistUpdate(buildWorklist())
    ↓
resume() → deadline = 현재 시각 + 8ms
    ↓
steps.next() ◀───────────────┐
    ├─ done → 종료            │
    └─ yield → 시간 확인      │
                  ├─ 미만 ────┘
                  └─ 이상
                       ↓
           setTimeout(resume, 0)
                       ↓
              현재 태스크 종료
                       ↓
           입력·렌더링이 가능한 시점
                       ↓
                다음 resume()
```

직접 resume()을 호출하면 현재 호출 스택 위에서 계속 실행한다. 타이머에 10이나 100을 주면 그만큼 최소 대기 시간이 생긴다. 0은 타이머로 넘기되 의도적인 대기를 더하지 않는 선택이다.

**Worker와 시간 분할은 각각 어디에 작용할까?**

```text
Worker
Main    [입력][화면 갱신][입력]
Worker  [████ DICOM 변환 ████]

Generator + 스케줄링
Main    [가공][입력][가공][화면 갱신][가공]
```

Worker는 별도 실행 환경에서 계산하며 DOM에 직접 접근할 수 없다. Generator는 메인 스레드에서 같은 실행 상태를 이어 가며 다른 태스크가 끼어들 기회를 만든다. 그래서 두 방식을 함께 사용했다.

### Generator가 멈추는 곳

```js
function* build() {
  console.log("그룹화")
  yield
  console.log("정렬")
  yield
  console.log("목록 생성")
}

const steps = build()
steps.next() // 그룹화, done은 false
steps.next() // 정렬, done은 false
steps.next() // 목록 생성, done은 true
```

function*을 호출하면 실행 위치와 지역 변수를 보존할 수 있는 Generator 객체를 얻는다. next()가 다음 yield까지 진행한다. 위 예시처럼 next()를 연속 호출하면 브라우저는 그 사이에 클릭을 처리할 기회를 얻지 못한다. 실제 코드는 시간을 재며 다음 호출을 예약한다.

`src/features/Worklist/services/runWorklistUpdate.ts`

```tsx
export function runWorklistUpdate(steps: Generator<void>) {
  let timer: number | undefined;
  function resume() {
    const deadline = performance.now() + 8;
    while (!steps.next().done) {
      if (performance.now() >= deadline) {
        timer = window.setTimeout(resume, 0);
        return;
      }
    }
  }

  resume();
  return () => {
    window.clearTimeout(timer);
    steps.return(undefined);
  };
}
```

|실행 순서|이 줄이 하는 일|
|---|---|
|Generator&lt;void&gt;|중간 결과를 전달할 필요 없이 멈춤 지점만 둔다.|
|timer|다음 작업의 예약 번호를 보관한다.|
|resume|첫 실행과 재개에 같은 함수를 쓴다.|
|performance.now() + 8|재개할 때마다 새로운 마감 시각을 계산한다.|
|while (!steps.next().done)|다음 구간을 먼저 실행하고 끝났으면 반복을 마친다.|
|현재 시각과 deadline 비교|yield에 도착해도 시간이 남았으면 계속 진행한다.|
|setTimeout(resume, 0) 후 return|다음 태스크를 예약하고 현재 실행을 끝낸다.|
|첫 resume()|작은 목록은 타이머 없이 끝날 수 있다.|
|마지막 return|React가 이전 작업을 취소할 수 있도록 정리 함수를 돌려준다.|

60Hz 화면에서는 한 프레임이 약 16.67ms다. 90Hz는 11.11ms, 120Hz는 8.33ms, 144Hz는 6.94ms다. 8ms는 60Hz에서 스타일 계산과 레이아웃, 그리기에 시간을 남겨 보려는 경험적 기준이다. 시작 시각이 프레임 경계와 맞는다는 보장도, 8ms가 모든 화면에서 최적이라는 근거도 없다.

예를 들어 그룹화 3ms, 목록 생성 2ms, 매핑 4ms라면 첫 두 지점에서는 계속 실행하고 9ms에 멈춘다. 개별 단계가 100ms라면 그동안 멈출 수 없다. 그래서 긴 반복문에는 500건마다 yield를 두기도 했다. Worker의 500건 전송 단위와 용도가 다르다.

### 0ms면 바로 호출하는 것과 같지 않을까?

resume()을 직접 부르면 현재 태스크에서 계속 달린다. setTimeout의 0은 추가 대기를 최소화하면서 다른 태스크에 재개를 맡긴다. 타이머 제한과 대기 중인 작업 때문에 실제로는 더 늦어질 수 있다. 매번 페인트가 보장되는 것도 아니다. Promise.then과 queueMicrotask로 재개를 계속 예약하면 마이크로태스크가 비워질 때까지 그리기가 밀릴 수 있다.

### 50ms를 넘는 작업이 양쪽 다 0회인데도 차이가 날까?

입력은 두 버전 모두 ArrayBuffer와 Worker로 처리했다. C는 분할을 유지하고 D는 같은 목록 가공 함수를 동기 실행했다. list-start와 list-end 사이의 경과 시간과 Main의 각 RunTask가 이 구간과 겹치는 시간을 따로 구했다. 아래는 각각 네 번 실행한 중앙값이다.

|항목|D · 동기|C · 분할|
|---|---:|---:|
|마지막 목록 가공의 가장 긴 연속 구간|37.89ms|9.85ms|
|마지막 목록 가공 경과 시간|37.89ms|38.66ms|
|최대 프레임 간격|33ms|17ms|
|메인 스레드 누적 작업|1,180.5ms|1,168.5ms|
|50ms 초과 태스크|0회|0회|
|10회 누적 실험 경과 시간|10.080초|10.083초|

|최종 회차 연속 점유|D(ms)|C(ms)|
|---|---|---|
|1차|39.04|9.89|
|2차|39.14|9.81|
|3차|36.69|10.76|
|4차|36.74|9.62|

```text
첫 번째 녹화 · 마지막 회차의 실행 흐름을 단순화한 그림
D  [────────── 한 태스크 안에서 39.04ms ──────────]
C  [작업] ↓ [작업] ↓ [작업] ↓ [작업] ↓ [작업]
          ↓        ↓        ↓        ↓
          다른 입력과 그리기를 처리할 수 있는 경계
   전체 39.64ms, 가장 긴 연속 구간 9.89ms
```

<!-- chart:slicing -->
**실측 · 최종 회차에서 가장 긴 연속 작업의 중앙값**

```text
D  ██████████████████████████████████████  37.89ms
C  ██████████  9.85ms
```
<!-- /chart -->

가공 완료는 중앙값으로 0.77ms 늦어졌지만 연속 점유는 약 74% 줄었다. 38ms는 50ms 경고 기준 아래여도 60Hz 화면의 두 프레임보다 길다. 이 실험에서는 추가 클릭을 하지 않았으므로 INP는 마지막 단계에서 따로 확인했다.

## 10. 이전 작업은 누가 취소할까?

**A를 검색한 직후 AB로 바꾸면 누가 취소할까?**

```text
A 검색 → Effect → 목록 가공 → yield → 재개 타이머 예약
                                       ↓
AB 검색 → 이전 Effect 정리 함수 호출 ───┤
             ├─ clearTimeout(timer)     예약 취소
             └─ steps.return(undefined) 실행 종료
                                       ↓
                              AB 기준 새 Effect
```

처음에 cancel = runWorklistUpdate(buildWorklist())로 받는다고 생각하면 이해하기 쉽다. Effect에서 cancel을 반환하면 React가 의존성 변경이나 언마운트 시 호출한다. 타이머만 지운 상태에서는 참조가 남아 있다면 next()로 정렬을 계속할 수 있다. 이 Generator에서 return을 호출한 뒤에는 next()가 done을 true로 돌려준다.

**취소를 알리는 쪽과 실행을 중단하는 쪽**

```text
React Query가 제공하는 AbortSignal
    ├─ 요청 중 → Axios에 전달한 signal → HTTP 요청 중단
    ├─ 응답 직후 → throwIfAborted() → Worker 생성 생략
    └─ 변환 중 → abort 이벤트 → 등록한 함수 호출

Worker 변환   ███████████████░░░░░░░░░░
                            ↑ terminate()
                       남은 변환 중단
```

직접 만든 AbortController라면 controller.abort()가 신호를 보낸다. 이 조회에서는 React Query가 그 역할을 맡는다. Worker는 신호를 자동으로 해석하지 않으므로 메인 스레드에서 직접 종료 함수를 연결한다.

**정상 완료, 취소, 오류에 공통으로 필요한 정리**

```text
Worker 실행
 ├─ 배열 도착 ───→ rows에 추가하고 다음 메시지 대기
 ├─ null 도착 ───→ close() → resolve(rows)
 ├─ 취소 신호 ───→ close() → reject(signal.reason)
 └─ 실행·수신 오류 → close() → reject(error)

close()
 ├─ worker.terminate()                     연산 종료
 └─ signal.removeEventListener(...)        취소 리스너 제거

Worker만 종료하면?  Worker 종료 ✓    Promise 대기 중 …
```

등록한 함수와 같은 참조로 이벤트 리스너를 제거한다. 작업이 끝난 뒤 불필요한 취소 호출과 참조 유지를 줄일 수 있다. 메시지를 기다리던 Promise의 상태는 resolve 또는 reject가 바꾼다.

### clearTimeout만 해도 되지 않을까?

검색어가 A에서 AB로 바뀌는 동안 A의 목록 가공이 타이머를 기다리는 상황을 생각해 보자. Worklist의 Effect가 다음 값을 반환한다.

```tsx
return runWorklistUpdate(buildWorklist())
```

runWorklistUpdate가 반환한 함수가 React의 정리 함수가 된다. 의존성이 바뀌어 다음 Effect를 실행하기 전과 컴포넌트가 사라질 때 React가 호출한다.

```ts
return () => {
  window.clearTimeout(timer)
  steps.return(undefined)
}
```

현재는 재개 경로가 타이머 하나라서 clearTimeout만으로 예약 실행을 막을 수 있다. 다만 일시 정지된 Generator에 대한 참조가 있다면 여전히 next()를 부를 수 있다. return(undefined)는 현재 Generator를 종료하고 별도 결과를 남기지 않는다. 나중에 finally가 추가되면 정리 기회도 제공한다. 참조가 사라진 객체는 가비지 컬렉션 대상이므로 return을 생략한다고 반드시 메모리 누수가 생기지는 않는다. 두 줄 모두 이미 실행 중인 동기 연산을 강제로 끊지는 못한다.

### Worker는 terminate만 하면 되지 않을까?

TanStack Query가 queryFn으로 넘긴 AbortSignal을 HTTP 요청과 변환 함수에 함께 전달했다. AbortController가 취소를 요청하면 signal은 취소 여부와 사유를 전한다. 필터와 정렬은 이 조회 키에 들어 있지 않아 필터 변경이 매번 Worker 종료로 이어지지는 않는다.

`src/react-query-hook/decodeDicomRows.ts`

```tsx
export function decodeDicomRows<T>(buffer: ArrayBuffer, signal: AbortSignal) {
  return new Promise<T[]>((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL("./dicomRows.worker.ts", import.meta.url), {
      type: "module",
    });
    const rows: T[] = [];
    const close = () => {
      worker.terminate();
      signal.removeEventListener("abort", abort);
    };
    const abort = () => {
      close();
      reject(signal.reason);
    };
    signal.addEventListener("abort", abort);
    worker.onmessage = ({ data }) => {
      if (data === null) {
        close();
        resolve(rows);
      } else {
        rows.push(...data);
      }
    };
    worker.onerror = worker.onmessageerror = () => {
      close();
      reject(new Error("Unable to decode DICOM rows"));
    };
    worker.postMessage(buffer, [buffer]);
  });
}
```

1. Promise는 완료된 행 배열을 기다린다. throwIfAborted()가 이미 취소된 요청을 걸러 불필요한 Worker 생성을 막는다.
2. new Worker는 모듈을 별도로 실행하고 rows는 수신한 묶음을 보관한다.
3. close는 terminate로 실행을 중단하고 removeEventListener로 등록했던 취소 함수를 해제한다. 강제 종료 시 Worker 내부의 finally는 보장되지 않는다.
4. abort는 close 후 reject(signal.reason)를 호출한다. Worker만 끝내면 완료 메시지를 기다리던 Promise가 계속 대기할 수 있다.
5. addEventListener는 작업 도중의 취소를 받는다. onmessage는 배열을 누적하고 null에서 close 후 resolve한다.
6. onerror와 onmessageerror는 실행 오류와 메시지 역직렬화 실패를 처리한다. 모든 수신 경로를 준비한 뒤 마지막 줄에서 버퍼를 보낸다.

검토 중 예외 경로도 발견했다. 마지막 postMessage 자체가 동기적으로 예외를 던지면 Promise는 거부되지만 close를 거치지 않는다. 이는 남은 보완점이다. 취소 동작은 코드와 테스트로 확인했고 전체 작업 시간 절감률은 따로 측정하지 않았다.

## 11. 썸네일은 12개인데 업데이트는 왜 36회일까?

### 11-1. 성능창에서 React Profiler로 옮겨 간 이유

Chrome에서 긴 함수는 찾았지만, 컴포넌트가 새로 생겼는지 기존 것을 다시 그렸는지는 구분하기 어려웠다. React DevTools에서 따라가려면 Profiler 설정에서 렌더링 이유 기록 옵션을 켜고 검사 하나를 펼친 뒤 두 번째 시리즈를 선택하고 다시 첫 번째로 돌아온다. 커밋별로 부모가 바뀌었는지, props나 Hook이 바뀌었는지 본다.

실험에서는 별도 Chrome 개발 빌드에 React Profiler API를 임시로 붙였다. Chest CT 한 건과 시리즈 12개를 고정했다. WorklistTable 경계의 actualDuration 합계를 사용하고 자식 시간은 더하지 않았다. 아래 첫 비교는 조건별 3회다.

|동작|개선 전 마운트|개선 후 마운트|목록 렌더 시간 중앙값 전 → 후|
|---|---:|---:|---:|
|최초 펼침|24|12|22.7 → 21.3ms|
|두 번째 선택|12|0|11.5 → 9.1ms|
|첫 번째 재선택|12|0|11.1 → 8.1ms|

**행 하나를 클릭하면 어디까지 다시 그려질까?**

```text
Worklist
 └─ WorklistTable
     ├─ Study A
     ├─ Study B ← 펼침
     │   └─ SeriesListTable
     │       ├─ ThumbnailImage ①
     │       ├─ ThumbnailImage ②
     │       └─ … ⑫
     └─ Study C
```

DevTools 상단에서 Components 옆 Profiler를 연다. 사용할 수 있다면 설정에서 Record why each component rendered while profiling을 켠다. First render는 처음 등장한 경우다. Props changed, Hooks changed, Context changed, Parent component rendered가 보이면 각각 어느 값이 바뀌었는지와 부모의 커밋을 확인한다. 한 번의 커밋에는 여러 컴포넌트가 함께 참여할 수 있다.

### 11-2. 마운트와 업데이트를 구분해야 하는 이유

```tsx
// 이전 구조를 단순화했다.
function SeriesListTable() {
  const ThumbnailImage = () => <img />
  return <ThumbnailImage />
}
```

부모가 실행될 때마다 새 함수가 생겼다. React가 같은 위치에서 다른 컴포넌트 타입을 만나면 이전 상태를 버리고 새로 마운트한다. 개선 후에는 ThumbnailImage를 모듈 최상위로 옮겼다. 상세 목록의 lazy와 Suspense도 정적 import로 바뀌었고 키 처리와 데이터 경로도 달라졌다. 따라서 표의 시간 차이가 모두 외부 선언 한 줄에서 나왔다고 볼 수는 없다.

두 번째 선택에서 마운트는 12회에서 0회가 됐다. 반면 업데이트 콜백은 24회에서 36회로 늘었다. 기존 인스턴스를 살려 두는 것과 그 함수가 다시 실행되는 것을 막는 일은 별개였다.

**부모 안에서 함수를 만들면 매번 다른 타입이 된다**

```text
🔴 부모 내부 선언
첫 렌더 → ThumbnailImage 함수 A
다음 렌더 → ThumbnailImage 함수 B → A 제거 → B 마운트
다음 렌더 → ThumbnailImage 함수 C → B 제거 → C 마운트

🟢 모듈 최상위 선언
첫 렌더 → ThumbnailImage 함수 A
다음 렌더 → 같은 A · 같은 위치와 키 → 기존 상태 유지
```

마운트 시 상태와 Effect가 처음부터 시작한다. 업데이트에서는 기존 상태를 유지하고 의존성에 따라 Effect가 실행된다. 아래는 세 가지 동작에서 각각 기록된 마운트 횟수다.

<!-- chart:mount -->
**실측 · 썸네일 마운트 48회에서 12회로**

```text
                    펼치기             두 번째 선택     첫 번째 재선택
개선 전  24 + 12 + 12 = 48
         ████████████████████████ │ ████████████ │ ████████████
개선 후  12 +  0 +  0 = 12
         ████████████             │              │
```
<!-- /chart -->

최초 펼침까지 합산한 마운트는 75% 줄었다. 선택 변경에 한정하면 두 번 모두 12회에서 0회가 됐다. 아래 11-3은 이미 마운트된 컴포넌트의 업데이트를 다룬다.

### 11-3. React.memo만 붙여도 되지 않을까?

기존 기록을 commitTime으로 묶으니 12 + 12 + 12였다. 부모가 세 번 커밋되는 동안 썸네일마다 한 번씩 참여했다. 구독 경로를 따라가 보니 useRendered 안에도 전역 상태 구독이 세 군데 있었다.

```text
SeriesListTable ── 부모가 다시 렌더링되면 자식으로 전달
  └─ ThumbnailImage × 12
      └─ useRendered ── isDemo
          ├─ useDataSourceId ── dataSourceId, setDataSourceId
          └─ useApiClient ── accessToken
```

```tsx
// 전체 스토어를 구독한 다음 한 필드를 꺼낸다.
const { isDemo } = useStore()

// 실험에서는 필요한 값만 구독했다.
const isDemo = useStore(s => s.isDemo)
const dataSourceId = useStore(s => s.dataSourceId)
const setDataSourceId = useStore(s => s.setDataSourceId)
const accessToken = useStore(s => s.accessToken)
```

memo는 같은 props가 내려오는 경로를 줄여도 자식 자신의 구독 변경은 막지 못한다. selector만 적용하면 부모를 통한 실행이 남는다. 각각 3회씩 네 조건으로 나눠 봤다.

|실험|두 번째 선택 업데이트|첫 번째 재선택 업데이트|목록 렌더 시간 중앙값 두 번째 / 첫 번째|
|---|---:|---:|---:|
|현재 코드|36|24|9.1 / 6.8ms|
|memo만|36|24|8.8 / 5.8ms|
|selector만|36|24|8.8 / 6.7ms|
|둘 다|0|0|8.5 / 5.6ms|

프로파일러 경계 콜백은 둘 다 적용한 실험에서도 두 번째 선택 때 36번 호출됐다. 컴포넌트 안에 의존성 배열이 없는 useLayoutEffect를 추가해 커밋된 업데이트를 따로 세었다. 통합 실험에서는 함수 본문 실행까지 기록했다. 개발 환경의 짧은 시간 차이보다 세 반복에서 일치한 횟수에 주목했다.

**왜 하나만 적용하면 36회가 그대로일까?**

```text
부모 렌더링 ───→ React.memo ─────→ props가 같으면 생략
                                           ↓
                                     ThumbnailImage
                                           ↑
스토어 변경 ───→ selector ───────→ 선택한 값이 같으면 생략

```

<!-- chart:selector -->
```text
두 번째 시리즈 선택 · 실제 커밋된 썸네일 업데이트
현재 코드       ████████████ ████████████ ████████████ 36
memo만          ████████████ ████████████ ████████████ 36
selector만      ████████████ ████████████ ████████████ 36
둘 다                                                   0
```
<!-- /chart -->

한 경로를 막았을 때 남은 경로만으로도 전체 썸네일이 다시 실행됐다. 두 경로가 각각 36회를 만든다고 더해서는 안 된다.

### 11-4. 값이 그대로인데 왜 Zustand가 알림을 보냈을까?

두 번째 시리즈를 누른 첫 기록을 클릭 시점에 맞춰 다시 정렬했다. 계측 비용이 포함된 값이라 순서를 보는 용도로 사용했다.

|경과|발생한 일|필드 변화|
|---:|---|---|
|0ms|SeriesListTable에서 행 선택|selectedSeriesIndex 0 → 1|
|20.9ms|부모 커밋 ①|선택 반영|
|21.6ms|SidePanelImage가 출력 위치 초기화|outputIndex 0 → 0|
|22.7ms|WorklistSidePanel이 이전 작업 해제|selectedTransaction 객체 → null|
|23.1ms|같은 패널이 영상 위치 초기화|selectedIndex 0 → 0|
|39.5ms|부모 커밋 ②|세 알림이 한 커밋으로 반영|
|40.5ms|SidePanelImage가 다시 초기화|outputIndex 0 → 0|
|53.8ms|부모 커밋 ③|실제 변경 필드 없음|

`src/features/Worklist/components/SidePanelImage.tsx`

```tsx
useEffect(() => {
  setOutputIndex(0);
}, [selectedStudyIndex, selectedSeriesIndex, selectedTransaction]);
```

`src/features/Worklist/components/WorklistSidePanel.tsx`

```tsx
useEffect(() => {
  setSelectedTransaction(null);
  setSelectedIndex(0);
}, [selectedStudyIndex, selectedSeriesIndex]);
```

첫 번째 Effect는 시리즈가 바뀔 때 한 번, 두 번째 Effect에서 Transaction을 비웠을 때 또 한 번 실행됐다. 이때 set({ outputIndex: 0 })은 매번 새 부분 객체를 만든다. 설치된 Zustand의 setState는 전달된 다음 상태와 기존 루트 상태를 Object.is로 비교하고, 다르면 병합한 새 루트 객체를 구독자에게 전달했다. 개별 필드가 같은지 모두 검사하지는 않았다.

```ts
Object.is(0, 0)                           // true
Object.is({ outputIndex: 0 }, { outputIndex: 0 }) // false

// 실험에서 같은 값 쓰기를 건너뛴 방법
if (Object.is(get().outputIndex, newData)) return
set({ outputIndex: newData })
```

|같은 값 검사 범위|두 번째 클릭 알림 / 커밋 / 썸네일 업데이트|첫 번째로 돌아올 때|
|---|---|---|
|없음|5 / 3 / 36|4 / 2 / 24|
|outputIndex만|3 / 2 / 24|3 / 2 / 24|
|관련 네 필드 모두|2 / 2 / 24|1 / 1 / 12|

각 조건을 세 번씩 실행했다. 같은 값 검사를 네 필드에 적용하니 두 클릭에서 변경 없는 알림 6개가 사라졌다. 그래도 두 번째 시리즈 선택에는 두 번의 커밋이 남았다.

**클릭 한 번에서 커밋 세 번까지**

```text
Series 클릭 → selectedSeriesIndex 0 → 1
    ↓
커밋 ① ── 선택 표시 반영
    ├─ SidePanelImage    → outputIndex 0 → 0
    ├─ WorklistSidePanel → selectedTransaction 객체 → null
    └─ WorklistSidePanel → selectedIndex 0 → 0
    ↓
커밋 ② ── Transaction 변경 반영
    └─ SidePanelImage → outputIndex 0 → 0
    ↓
커밋 ③ ── 변경 필드 없음
```

의존성 배열에 selectedSeriesIndex와 selectedTransaction이 모두 들어 있다. 두 값이 서로 다른 커밋에서 바뀌니 같은 초기화가 두 번 실행됐다. outputIndex만 검사한 조건에서 세 번째 커밋이 없어지는지 따로 비교한 이유다.

**값은 0인데 루트 참조가 바뀌는 과정**

```text
기존 루트 A  { outputIndex: 0, selectedIndex: 0, … }
부분 객체 B  { outputIndex: 0 }
    ↓
Object.is(B, A) → false
    ↓
Object.assign({}, A, B) → 새 루트 C
    ↓
구독자에게 알림 → 전체 스토어 구독자는 새 참조를 받음
```

상태 구독자에게 알림이 갔다고 React 커밋이 반드시 한 번씩 생기지는 않는다. 이 기록에서는 다섯 번의 알림이 세 번의 커밋으로 이어졌다.

### 11-5. React가 자동으로 묶어 주는데 왜 Action을 합칠까?

첫 커밋 이후에야 Effect가 이전 Transaction을 초기화한다. 이 작업을 이미 끝난 커밋에 합칠 수는 없다. 실험에서는 선택하는 순간에 함께 결정할 수 있는 값을 한 번에 전달했다.

```ts
// 선택 변경 실험용 Action의 핵심
if (Object.is(get().selectedSeriesIndex, newData)) return
set({
  selectedSeriesIndex: newData,
  selectedTransaction: null,
  selectedIndex: 0,
  outputIndex: 0,
})
```

기존 Effect를 남겨도 같은 값 검사가 추가 알림을 막았다. 두 번째 선택에서 ① 시리즈 변경과 ② Transaction 초기화가 한 알림에 묶였다. 세 번 모두 부모 커밋은 2회에서 1회로 줄었다. 반대로 첫 번째로 돌아올 때는 이미 Transaction이 비어 있어 양쪽 모두 1회였다.

**첫 커밋 이후의 초기화를 클릭 시점으로 이동**

```text
🔴 두 번의 알림
클릭 → 시리즈 선택 → 커밋 ① → Effect → 작업 초기화 → 커밋 ②

🟢 하나의 Action
클릭 → set({
          selectedSeriesIndex: 1,
          selectedTransaction: null,
          selectedIndex: 0,
          outputIndex: 0
       })
    → 알림 한 번 → 커밋 ① → 동일한 값의 후속 쓰기 생략
```

기존 경로에서는 먼저 새 시리즈와 이전 Transaction이 함께 있는 중간 상태가 만들어졌다. 클릭 시점에 함께 결정할 수 있는 네 값을 한 번에 갱신하면 해당 중간 상태를 거치지 않는다.

### 11-6. 네 가지를 함께 적용해도 결과가 유지될까?

각 조건을 세 번씩, 총 아홉 번 실행했다. 한 실행에서 두 번째 행을 선택하고 첫 번째로 돌아왔다.

|두 번의 선택 합계|기존 개선 빌드|동일 값 검사 + 단일 Action|여기에 memo + selector|
|---|---:|---:|---:|
|Zustand 알림|9|2|2|
|부모 커밋|5|2|2|
|썸네일 업데이트|60|24|0|

```text
두 번째 시리즈를 선택한 한 번의 클릭
기존       커밋 ① 12개 ── 커밋 ② 12개 ── 커밋 ③ 12개
상태 개선   커밋 ① 12개
네 가지     커밋 ① 선택 표시와 패널 갱신 · 썸네일 재실행 0개
```

통합 조건에서 Profiler 콜백은 클릭당 12회였다. 썸네일 함수 본문의 실행과 내부 레이아웃 Effect는 둘 다 0회였다. 18번의 선택 동작에서 인덱스와 Transaction ID, 패널 텍스트, 이미지 식별 정보와 크기를 대조했다. 같은 테스트 검사에서 결과가 일치했다. 다른 검사 유형과 자동 Transaction 선택까지 보장하는 테스트는 아니다.

**11-3부터 11-6까지는 별도 Chrome에서만 적용한 실험이다.** 아래 최종 INP를 이 네 기법의 효과로 인용하면 안 된다.

**각 최적화가 개입하는 지점**

```text
사용자 선택
  ↓ 단일 Action으로 함께 변경
스토어 쓰기
  ↓ 같은 값이면 생략
구독자 알림
  ↓ selector로 필요한 값만 비교
부모 렌더링
  ↓ memo에서 자식 props 비교
썸네일 렌더링 여부 결정
```

구독 경로와 부모 경로가 자식에 각각 도달하는 구조는 11-3 그림에 있다. 여기서는 최적화를 어느 위치에 적용했는지 순서대로 표시했다.

<!-- chart:combined -->
**실측 · 두 번의 클릭을 합산한 비교**

```text
                 기존               상태 최적화       네 가지 통합
Zustand 알림     █████████ 9         ██ 2              ██ 2
부모 커밋        █████ 5             ██ 2              ██ 2
썸네일 업데이트  ███████████████ 60  ██████ 24         0

기존 대비 감소   알림 77.8%    커밋 60%    썸네일 업데이트 100%
```
<!-- /chart -->

두 번째 선택에서 함수 본문은 기존 72회, 상태 최적화 24회, 통합 0회 실행됐다. 첫 번째 재선택에서는 48회, 24회, 0회였다. 개발 빌드의 함수 실행 횟수와 커밋된 업데이트 횟수를 분리해 읽었다.

## 12. 검사 하나를 펼칠 때 어떤 데이터가 필요할까?

```text
Study 한 건
  ├─ Series A ── Instance 10, 2, 1, 3
  └─ Series B ── Instance 2, 1

화면 왼쪽의 Series 썸네일 → 정렬된 가운데 영상
오른쪽 미리보기           → 지금 선택한 영상
AI 검증과 일괄 선택       → 응답 순서 기준 대표 객체
```

### 12-1. 기존 상세 행이 떠맡은 일

`worklist/before/SeriesListTable.tsx`

```tsx
useEffect(() => {
  if (isMetaDataFetching || !metaData?.data) return;
  const df = worklistService.jsonToDataFrame(metaData.data);
  mergeStudyMetaDataFrame(studyInstanceUID, df);
  const groupBySeries = df.groupby(["SeriesInstanceUID"]);
  let seriesUIDs = Object.keys(groupBySeries.colDict);
  seriesUIDs.forEach((uid) => {
    const thisSeries = groupBySeries.getGroup([uid]);
    const sortedSeries = [...thisSeries.$data.map((l) => l[3])].sort(
      (a, b) => a.InstanceNumber - b.InstanceNumber
    );
    const sample = sortedSeries[Math.floor(sortedSeries.length / 2)];
    if (seriesThumbnailInstanceUIDs[sample.SeriesInstanceUID]) return;
    setSeriesThumbnailInstanceUIDs((prev) => ({
      ...prev,
      [sample.SeriesInstanceUID]: sample.SOPInstanceUID,
    }));
  });
}, [metaData, isMetaDataFetching]);
```

메타데이터가 들어오면 Effect가 DICOM을 변환하고 Danfo DataFrame을 만들었다. 그룹마다 데이터를 꺼내 배열로 복사하고 정렬한 뒤 썸네일 식별자가 없을 때마다 전역 상태를 갱신했다. 12개 시리즈의 식별자가 모두 비어 있으면 setter 호출과 기존 객체 복사가 최대 12번 발생한다. Commit 12회라는 뜻은 아니다.

**상세 메타데이터가 썸네일이 되기까지**

```text
🔴 개선 전
응답 → DICOM 변환 → DataFrame 생성 → 전역 저장
       ↓
groupby → 그룹 키 추출 → getGroup → 배열 복사 → 정렬
       ↓
중앙 영상 선택 → UID 사전 복사 → Zustand 쓰기 ↺ 그룹마다

🟢 개선 후
응답 → Worker에서 변환 → UID별 Map → 그룹별 정렬
       ↓
Query 결과에 instances · thumbnailUID · representative 저장
       ↓
컴포넌트에서 Map.get(uid)로 조회
```

이미 저장된 UID가 없다고 가정할 때 시리즈가 12개, 100개, 500개라면 이전 경로에서 각각 최대 12번, 100번, 500번 사전을 복사할 수 있다. 변경 후에는 이 전역 사전 갱신 루프가 사라졌다.

### 12-2. 표 형태의 DataFrame에서 Map으로

DataFrame은 행과 열을 갖춘 자료구조라 열 단위 그룹화와 분석에 편리하다. 여기서 필요한 질문은 ‘이 Series UID에 속한 영상은 무엇인가’였다. 그래서 UID를 키로 배열을 찾고 그 배열과 대표값을 함께 보관하도록 했다.

`src/features/Worklist/services/studyMetadata.ts`

```tsx
export function indexStudyMetadata(studyUID: string, rows: StudyInstance[]) {
  const groups = new Map<string, StudyInstance[]>();
  for (const row of rows) {
    const uid = row.SeriesInstanceUID;
    if (row.StudyInstanceUID !== studyUID || !uid || !row.SOPInstanceUID) continue;
    const group = groups.get(uid);
    if (group) group.push(row);
    else groups.set(uid, [row]);
  }

  const metadata = new Map<string, SeriesMetadata>();
  for (const [uid, instances] of groups) {
    const middle = Math.floor(instances.length / 2);
    // AI validation and bulk selection use response order. Previews use slice order.
    const representative = instances[middle];
    instances.sort((a, b) => Number(a.InstanceNumber) - Number(b.InstanceNumber));
    metadata.set(uid, {
      instances,
      thumbnailUID: instances[middle].SOPInstanceUID,
      representative,
    });
  }
  return metadata;
}
```

다른 검사에 속한 행과 식별자가 비어 있는 행은 제외한다. A의 응답 순서가 10, 2, 1, 3이면 가운데 인덱스는 2다. 정렬 전에 고른 대표 객체는 1번이고 숫자순 1, 2, 3, 10에서 고른 썸네일은 3번이다. 정렬부터 해 버리면 AI 검증에 쓰는 대표 객체까지 달라질 수 있다.

**같은 가운데 인덱스로 다른 영상을 고르는 이유**

```text
응답 순서      [10] [2] [1] [3]
                         ↑ 대표 객체 1번
숫자 정렬 후    [1] [2] [3] [10]
                         ↑ 썸네일 3번

Map.get(A)
 ├─ instances      → 1, 2, 3, 10
 ├─ thumbnailUID   → A.3
 └─ representative → A.1에 해당하는 객체
```

0부터 세므로 네 장에서 Math.floor(4 / 2)는 2다. 문자열 정렬이면 10이 2보다 먼저 나올 수 있어 숫자로 변환한다.

### 12-3. 상세 데이터에도 Worker를 쓴 이유

`src/react-query-hook/useMetaData.tsx`

```tsx
return useQuery({
  queryKey: ["metaData", studyInstanceUID, dataSourceId],
  queryFn: async ({ signal }) => {
    if (!dataSourceId || !studyInstanceUID) throw new Error("Missing study or data source");
    const res = await apiClient.get<ArrayBuffer>(
      `/dicomWeb/${dataSourceId}/studies/${studyInstanceUID}/metadata`,
      { signal, responseType: "arraybuffer" }
    );
    const rows = res.status === 204 ? [] : await decodeDicomRows<StudyInstance>(res.data, signal);
    return indexStudyMetadata(studyInstanceUID, rows);
  },
  enabled: !!dataSourceId && !!studyInstanceUID,
  structuralSharing: false,
  refetchOnMount: false,
  staleTime: 1000 * 60 * 5,
  retry: 1,
  refetchOnWindowFocus: false,
});
```

조회 키에는 검사와 데이터 소스가 포함된다. 상세 응답도 ArrayBuffer로 받아 같은 디코더를 사용한다. Query가 반환하는 결과는 가공된 Map이다. Map 생성과 정렬은 메인 스레드에 남는다. 5분의 staleTime과 마운트 시 재조회 비활성화는 이전에도 있었다.

### 12-4. 썸네일 UID는 어디에 저장했을까?

```tsx
const { data: metaData } = useMetaData(studyInstanceUID)
const thumbnailUID = metaData?.get(el.SeriesInstanceUID)?.thumbnailUID
```

컴포넌트가 별도 전역 사전을 동기화할 필요가 없어졌다. 중앙 이미지 선택 규칙은 서비스 한 곳에서 관리한다.

### 12-5. 휠을 한 번 돌리면 몇 장을 요청할까?

이전 미리보기는 모든 Instance를 순회했다. 첫 인덱스에서는 첫 영상만 만들었지만 selectedIndex가 0이 아니면 전체 항목에 ThumbnailImage를 만들 수 있었다. 캐시에 따라 실제 네트워크 요청 수는 달라진다. 개선 후 미리보기는 현재 항목 하나를 고른다.

`src/features/Worklist/components/SeriesThumbnailPreview.tsx`

```tsx
const instance = instances[selectedIndex];
const { data: rendered, isFetched } = useRendered(
  instance?.StudyInstanceUID,
  instance?.SeriesInstanceUID,
  instance?.SOPInstanceUID,
  instance
);
```

목록에 보이는 시리즈별 썸네일과 사이드 패널에서 이동하는 슬라이스는 별개다. 이 변경의 범위는 사이드 패널이다.

**슬라이더를 1번에서 3번으로 움직이면**

```text
기존 · 선택 인덱스가 0을 벗어나면
[영상 1] [영상 2] [영상 3] [영상 4] … 각 항목에 컴포넌트 생성 가능

개선 · 현재 인덱스만 조회
                    [영상 3] ← instances[2]
                         ↓
             useRendered → 캐시 확인 → 필요할 때 요청
```

화면에 보이는 한 장을 기준으로 조회 대상을 좁혔다. 이동 중 이전 요청이 쓸모없어지면 취소 신호가 HTTP 클라이언트까지 전달될 수 있다.

### 12-6. 이미지 요청이 끝나기 전에 다른 영상을 선택하면?

`src/react-query-hook/useRendered.tsx`

```tsx
const fetchRendered = async ({ signal }: { signal: AbortSignal }) => {
  const res = await apiClient.get<Blob>(
    `/dicomWeb/${dataSourceId}/studies/${studyInstanceUID}/series/${seriesInstanceUID}/instances/${sopInstanceUID}/rendered`,
    { responseType: "blob", signal: abortController?.signal ?? signal }
  );
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(res.data);
  });
```

명시적인 취소 컨트롤러가 있으면 그 신호를, 없으면 Query의 신호를 HTTP 요청에 전달한다. 받은 Blob을 다시 File로 감싸지 않고 FileReader에 넘긴다. 읽기 오류도 Promise에 전달한다. HTTP 요청을 취소한다고 이미 시작된 FileReader 작업까지 자동으로 중지되지는 않는다.

### 12-7. 어디까지 확인했을까?

메타데이터 테스트 세 건은 숫자 정렬과 대표 객체, 홀수 및 단일 영상, 다른 검사와 잘못된 UID의 제외를 확인했다. 미리보기 테스트 두 건은 휠과 슬라이더 이동 시 선택한 영상만 조회하는지, 상세 태그가 선택에 맞춰 바뀌고 접으면 사라지는지 확인했다. 다섯 건이 모두 통과했다. DataFrame과 Map만 교체한 독립 시간 실험은 수행하지 않았다. 전체 녹화에서 보였던 danfojs 시간 전부를 절감량으로 계산하지 않았다.

## 13. 같은 회차, 같은 행, 같은 클릭으로 다시 녹화했다

최초 4,125ms는 개발 환경에서 병목을 찾기 위한 기록이다. 실험에서는 개선 전후를 모두 프로덕션으로 빌드했다. 1,440 × 900 크기의 별도 Chrome에서 A → B → B → A → A → B 순으로 실행했다. 여기서 A와 B는 최종 실험의 파일 표기이며 07장의 B와 C 비교와 다르다.

1. 합성 데이터 3,185건씩 10회 자동 누적했다. 최종 31,850건은 시리즈 수다.
2. 아홉 번째 회차가 끝나면 녹화를 준비했다. 열 번째 시리즈 응답 헤더가 도착하고 120ms 뒤 첫 Chest CT 행의 같은 위치를 클릭했다.
3. Worklist 프레임에서 신뢰된 클릭이 한 번인지, 대상이 같은 행인지 확인했다. Event Timing에서 동일 interactionId의 pointerdown, pointerup, click을 묶어 가장 긴 duration을 읽었다. 세 시간을 합산하지 않았다.

|단일 클릭 응답|1회|2회|3회|중앙값|
|---|---|---|---|---|
|개선 전|472ms|512ms|496ms|496ms|
|개선 후|24ms|32ms|24ms|24ms|

**로컬 단일 상호작용의 중앙값은 496ms에서 24ms로 약 95.2% 줄었다.** 계산은 (496 − 24) ÷ 496이다. 첫 비교에서 click의 처리 시작 전 대기는 160.8ms에서 0.8ms로, 이벤트 처리 시간은 295.9ms에서 11.6ms로 줄었다. 이 두 값은 첫 한 쌍의 기록이다.

이 지표는 다음 페인트까지의 지연을 나타낸다. 모든 썸네일 다운로드 완료 시간이나 실제 사용자 집단의 INP 75백분위와는 측정 범위가 다르다. 헤더 이후 클릭 시점을 바꾸면 대기하는 작업도 달라질 수 있다.

<!-- chart:firstClick -->
**첫 녹화 한 쌍의 클릭 응답을 다시 나눠 보기**

```text
          클릭 이벤트 대기    click 처리      상호작용 전체
개선 전       160.8ms          295.9ms            472ms
개선 후         0.8ms           11.6ms             24ms

개선 전  [ 대기 ████████ ][ 처리 ███████████████ ] → 화면
개선 후  [처리] → 화면
```
<!-- /chart -->

대기와 처리 수치는 click 이벤트 한 건에서 읽었다. 클릭 응답은 같은 상호작용에 속한 이벤트 중 가장 긴 duration이다. 반올림과 측정 시작점이 달라서 단순 차감으로 표시 지연을 확정하지 않았다.

## 14. 다음에 같은 문제가 생기면 무엇부터 볼까?

|확인한 질문|비교한 값|해석|
|---|---|---|
|입력 전달 방식을 바꾸면 메인 작업이 줄까?|3,025 → 1,572.5ms|Worker를 양쪽에 두고 두 번씩 측정한 평균|
|작업을 나누면 한 번에 얼마나 덜 막힐까?|37.89 → 9.85ms|네 번씩 측정한 마지막 가공 구간의 중앙값|
|같은 화면을 유지하면서 부모 커밋을 줄일 수 있을까?|5 → 2회|추가 실험에서 두 클릭의 합계|
|선택만 바뀌어도 썸네일을 다시 실행해야 할까?|60 → 0회|추가 실험에서 커밋된 썸네일 업데이트 합계|
|클릭한 사용자가 실제로 덜 기다렸을까?|496 → 24ms|기존 개선 빌드와 최초 버전을 세 번씩 비교한 중앙값|

각 행은 비교 대상과 단위가 다르다. 개선율을 더하거나 최종 수치에 각 기법의 기여도를 배분할 수 없다.

**다음 프로젝트에서도 따라갈 분석 순서**

```text
느린 입력을 녹화한다
    ↓
상호작용 구간을 고르고 Main에서 긴 태스크를 찾는다
    ↓
상향식 자체 시간 → 호출자 → 소스 → 재실행 조건
    ↓
입력 방식 · 작업 분할 · 상태 구독을 각각 대조한다
    ↓
같은 데이터와 클릭으로 다시 측정한다
    ↓
응답 시간과 화면 결과를 함께 확인한다
```

다음 측정에서는 고정량과 누적 조건, 다른 검사 유형, 클릭 시점을 나눠 확인할 수 있다. 이번 글에서 직접 검증한 조건은 각 실험의 표와 부록 자료에 한정된다.

가장 오래 기억에 남은 결과는 37.89ms와 38.66ms였다. 가공이 끝나는 시각만 보면 분할한 쪽이 조금 늦었다. 그 사이 메인 스레드가 입력을 받을 기회는 더 많았고 프레임 간격은 짧아졌다. 다음에도 느린 클릭 하나를 먼저 고르고, 입력 전과 처리 중을 나눠 본 뒤, 고친 코드가 정말 그 클릭을 앞당겼는지 같은 조건으로 확인할 생각이다.

## 부록 · 수치를 직접 확인하는 법

성능창에서 기록을 불러오고 상호작용 구간을 선택한다. 목록 분할 실험은 Timings 트랙의 list-start와 list-end 표시를 찾는다. React 측정 파일은 Profiler API 콜백을 기록한 자료이므로 확장 프로그램의 가져오기 형식과 다르다.

- [07 · 입력 형식별 측정](data/transport.csv)
- [09 · 분할 실험](data/slicing.csv)
- [11-1 · 최초 마운트 비교](data/mount.csv)
- [11-3 · memo와 selector](data/selector.csv)
- [11-4 · 클릭부터 커밋까지](data/timeline.csv)
- [11-5 · 단일 Action](data/action.csv)
- [11-6 · 통합 실험](data/combined.csv)
- [13 · 최종 클릭 기록](data/inp.csv)

파일을 읽을 때 second는 두 번째 행 선택, first는 첫 번째 행 재선택을 뜻한다. 11-1의 4199는 개선 전, 4299는 개선 후다. 11-3의 B/M/S/X는 기준·memo·selector·동시 적용, 11-4의 B/O/A는 기준·출력 인덱스만 검사·네 필드 검사다. 11-5의 A/U는 네 필드 검사·단일 Action, 11-6의 B/U/X는 기준·상태 최적화·전체 조합이다. 동일한 글자도 실험마다 의미가 다르다.

