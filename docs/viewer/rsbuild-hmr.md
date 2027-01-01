# 로컬 개발 서버를 Rsbuild로 전환해 HMR 반영 시간 약 77% 단축

Webpack 개발 서버에서는 UI 코드를 저장한 뒤 브라우저에 변경 사항이 보이기까지 **3~4초**가 걸렸습니다. 버튼 위치나 스타일을 조금씩 조정할 때마다 이 대기 시간이 반복됐습니다. 배포 빌드는 Webpack으로 유지하고 로컬 개발 서버만 Rsbuild로 전환해 **HMR(Hot Module Replacement) 반영 시간을 평균 0.7초**로 줄였습니다.

## 빌드 도구 선택 기준

개발 서버를 바꿔도 기존 플러그인이 그대로 로드돼야 했습니다. 플러그인마다 여러 경로에서 필요한 파일만 골라 복사하고, 일부는 파일명도 바꿔야 했습니다. 이 규칙을 얼마나 재사용할 수 있는지 기준으로 세 가지 방법을 비교했습니다.

| 후보 | 적용 방식 | 기존 설정과의 호환성 |
| --- | --- | --- |
| Webpack 설정 조정 | 파일 감시 범위와 변경 감지 대기 시간 조정 | 기존 플러그인 설정과 변경 감지 이후의 재컴파일 과정이 그대로 유지됩니다. |
| Vite | PostCSS 설정 연결 및 정적 리소스 처리 | 기본 `public` 디렉터리는 파일명과 경로를 유지하므로 별도로 복사 규칙을 연결해야 합니다. |
| Rsbuild | Rspack 설정과 `output.copy` 활용 | 기존 복사 규칙과 WebAssembly 로딩 설정을 재사용할 수 있습니다. |

Rsbuild를 선택한 이유는 **기존 플러그인 생성 함수가 반환하는 복사 규칙을 `output.copy`에 그대로 전달할 수 있었기 때문**입니다.

## 로컬 개발 서버와 배포 빌드 분리

HMR은 개발 중에 변경된 모듈을 브라우저에 반영하는 기능입니다. 배포 번들까지 전환하면 운영 환경의 정적 파일 경로와 플러그인 로딩을 다시 검증해야 하므로 로컬에서만 Rsbuild를 실행하는 `dev:fast` 명령을 추가했습니다.

<!-- diagram:commands -->

기존 `dev` 명령을 남겨 같은 코드에서 두 개발 서버의 동작을 비교할 수 있게 했습니다. 배포에 사용하는 `build:viewer` 명령과 Webpack 설정은 유지했습니다.

```json
{
  "dev": "cross-env NODE_ENV=development webpack serve --config .webpack/webpack.pwa.js",
  "dev:fast": "rsbuild dev --config ../../rsbuild.config.ts",
  "build:viewer": "cross-env NODE_ENV=production yarn run build"
}
```

## 플러그인 등록과 정적 리소스 복사

기존 생성 함수는 실행 시 플러그인 등록에 필요한 import 파일을 작성하고, 정적 파일의 원본 경로와 대상 경로를 담은 배열을 반환합니다. 두 빌드 설정에서 이 함수를 호출하고 반환된 배열을 각 도구의 복사 옵션에 연결했습니다.

<!-- diagram:plugins -->

Webpack에서는 복사 플러그인의 `patterns`에 배열을 전달했습니다. 아래 코드는 두 설정에서 같은 입력을 어떻게 사용하는지 보여주기 위해 함수명과 경로를 단순화한 예시입니다.

```js
const patterns = generatePluginImports(srcDir, distDir) ?? []

new CopyWebpackPlugin({ patterns })
```

Rsbuild에서는 같은 배열을 `output.copy`에 펼쳤습니다. 환경 변수로 선택한 설정 파일은 항상 `app-config.js`로 복사해 브라우저가 기존 경로에서 읽을 수 있게 했습니다.

```ts
const patterns = generatePluginImports(srcDir, distDir) ?? []

export default defineConfig({
  output: {
    copy: [
      ...patterns,
      { from: path.resolve(publicDir, appConfig), to: 'app-config.js' },
    ],
  },
})
```

이렇게 구성하면 플러그인을 추가할 때도 두 개발 서버가 같은 모듈 목록을 기준으로 등록 파일과 리소스 경로를 결정합니다.

## WebAssembly와 CSS 처리

기존 Webpack 설정에서 `.wasm` 파일을 별도 리소스로 내보내는 규칙과 브라우저용 `buffer` 모듈 설정을 `tools.rspack`으로 옮겼습니다.

```ts
export default defineConfig({
  tools: {
    rspack: {
      module: {
        rules: [{ test: /\.wasm$/, type: 'asset/resource' }],
      },
      resolve: {
        fallback: { buffer: require.resolve('buffer') },
      },
    },
  },
})
```

CSS는 기존 `postcss-loader`에 Tailwind CSS와 Autoprefixer를 연결했습니다. 개발 서버를 전환해도 유틸리티 클래스 생성과 브라우저별 접두사 처리는 같은 설정을 사용합니다.

## HMR 반영 시간 측정

로컬에서 UI 코드를 저장한 시점부터 브라우저 화면에 변경 사항이 표시된 시점까지 측정했습니다. 개발 서버를 처음 실행하는 시간과 배포 번들 생성 시간은 이 구간에 포함되지 않습니다.

| 로컬 개발 서버 | 저장 후 화면 반영 시간 | 집계 기준 |
| --- | ---: | --- |
| Webpack | 3~4초 | 관측 범위 |
| Rsbuild | 0.7초 | 평균 |

Webpack에서 관측한 최솟값 3초와 Rsbuild 평균 0.7초의 차이는 **2.3초**입니다. 3초를 기준으로 계산하면 HMR 반영 시간이 **약 76.7% 줄었습니다.**
