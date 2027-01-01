import {readFile} from "node:fs/promises"
import path from "node:path"
import {parse} from "csv-parse/sync"
import {marked, type Tokens} from "marked"
import {median} from "@/lib/median"

export type Metric = {
  name: string
  unit: "ms" | "초" | "회" | "건" | "MB"
  labels: string[]
  values: number[]
  baselineMax?: number
  runs?: number[][]
  statistic?: "평균" | "중앙값"
  note: string
  csv?: string
}

const beforeAfter = ["개선 전", "개선 후"]
const intervals = ["50ms", "100ms", "200ms"]

function number(text: string) {
  const value = Number(text.replace(/[,＊*]/g, "").replace(/(ms|회)$/, ""))
  if (!text || !Number.isFinite(value)) throw new Error("Invalid WorkList measurement: " + text)
  return value
}

// Read the exact numbers in sections 10–12, before rounding them for display.
// The interval study is independent of the four before/after runs.
export function importMetrics(source: string) {
  const tables = marked.lexer(source).filter((token): token is Tokens.Table => token.type === "table")
  function rows(heading: string) {
    const table = tables.find((item) => item.header[0].text === heading)
    if (!table) throw new Error("Missing DICOM table: " + heading)
    return table.rows.map((row) => row.map((cell) => cell.text))
  }
  function series(table: string, label: string) {
    const row = rows(table).find(([key]) => key === label)
    if (!row) throw new Error("Missing DICOM metric: " + label)
    return row.slice(1).map(number)
  }
  const runs = rows("회차")
    .filter(([key]) => /^\d+$/.test(key))
    .map((row) => row.slice(2).map(number))
  const profile = (label: string) => series("프로파일링 빌드 · 4회 중앙값", label)
  const interval = (label: string) => series("지표 · 중앙값", label)
  const header = profile("App · RootLayout · Header 각각")
  const progress = profile("FileUploadOption")
  const controlLabels = ["기존", "key 제거", "분리 · 매 파일", "분리 · 100ms"]
  return {
    duration: {
      name: "목록 생성",
      unit: "ms",
      labels: beforeAfter,
      runs,
      statistic: "중앙값",
      values: [0, 1].map((i) => median(runs.map((run) => run[i]))),
      note: "실제 DICOM 파일 4,743개 · 42행이 DOM에 들어오기까지 일반 빌드에서 각 4회 측정했어요.",
    },
    header: {
      name: "Header 렌더링",
      unit: "회",
      labels: beforeAfter,
      values: header,
      note: "프로파일링 빌드에서 Header가 렌더링된 커밋 수예요. 각 조건을 4회 측정한 중앙값이에요.",
    },
    first: {
      name: "첫 진행 표시",
      unit: "ms",
      labels: beforeAfter,
      values: series("일반 빌드 · 4회 중앙값", "첫 유효 파일 수 변경"),
      note: "진행률을 100ms마다 모아 반영하면서 첫 숫자는 더 늦게 바뀌었어요. 조건별 4회 중앙값이에요.",
    },
    controls: {
      name: "Header 렌더링",
      unit: "회",
      labels: controlLabels,
      values: [header[0], 4746, 3, header[1]],
      note: "DICOM 4,743개 · 4회 중앙값. 진행 상태를 분리한 뒤에는 갱신 빈도를 높여도 Header는 3회만 렌더링됐어요.",
    },
    progress: {
      name: "진행률 렌더링",
      unit: "회",
      labels: controlLabels,
      values: [progress[0], 4746, 4747, progress[1]],
      note: "FileUploadOption이 렌더링된 커밋 수예요. 100ms 간격으로 갱신한 네 번의 측정에서 19~20회로 줄었어요.",
    },
    commits: {
      name: "전체 커밋",
      unit: "회",
      labels: intervals,
      values: interval("전체 커밋"),
      note: "진행률 갱신 간격만 바꿔 별도로 측정한 결과예요. 각 간격에서 6회 측정한 중앙값이에요.",
    },
    feedback: {
      name: "첫 진행 표시",
      unit: "ms",
      labels: intervals,
      values: interval("첫 유효 파일 수 변경"),
      note: "각 조건에서 6회 측정한 중앙값이에요. 간격이 짧을수록 첫 진행 숫자가 빨리 보였어요.",
    },
    completion: {
      name: "목록 생성",
      unit: "ms",
      labels: intervals,
      values: interval("목록 생성"),
      note: "각 조건에서 6회 측정한 중앙값이에요. 세 조건의 측정 범위가 서로 겹쳐요.",
    },
  } satisfies Record<string, Metric>
}

async function readSeries(name: string) {
  const file = path.join(process.cwd(), "public/projects/worklist/data", name + ".csv")
  return parse<Row>(await readFile(file), {columns: true, bom: true})
}

type Row = Record<string, string>
function paired(rows: Row[], field: string, key: string, a: string, b: string) {
  const select = (prefix: string) =>
    rows.filter((row) => row[key].startsWith(prefix)).map((row) => number(row[field]))
  // Keep the recording order within each condition, even for ABBA runs.
  const left = select(a),
    right = select(b)
  if (!left.length || left.length !== right.length) throw new Error("Unpaired WorkList experiment: " + field)
  return left.map((value, i) => [value, right[i]])
}

async function clickMetrics() {
  const rows = await readSeries("inp")
  const compare = (field: string, name: string, note: string): Metric => {
    const runs = paired(rows, field, "run", "A", "B")
    return {
      name,
      unit: "ms",
      labels: beforeAfter,
      values: [0, 1].map((i) => median(runs.map((run) => run[i]))),
      runs,
      statistic: "중앙값",
      note,
      csv: "inp",
    }
  }
  return {
    interaction: compare(
      "interaction_ms",
      "클릭 응답",
      "합성 시리즈 31,850건 · 로컬에서 같은 행을 3회씩 클릭했어요. 실제 사용자 INP 통계와는 측정 범위가 달라요.",
    ),
    delay: compare(
      "click_delay_ms",
      "입력 대기",
      "click 이벤트가 발생한 뒤 핸들러 실행이 시작되기까지의 시간이에요.",
    ),
    processing: compare(
      "click_processing_ms",
      "이벤트 처리",
      "click 이벤트 한 건의 처리 시간이에요. 입력 대기와 처리 시간의 합은 전체 클릭 응답 시간과 다를 수 있어요.",
    ),
  }
}

export async function refreshMetrics() {
  const [clicks, transport, slicing, mount, selector, combined] = await Promise.all([
    clickMetrics(),
    ...["transport", "slicing", "mount", "selector", "combined"].map(readSeries),
  ] as const)
  function transfer(field: string, name: string): Metric {
    const runs = paired(transport, field, "run", "B", "C")
    return {
      name,
      unit: "ms",
      labels: ["JSON 복제", "버퍼 이전"],
      statistic: "평균",
      runs,
      values: [0, 1].map((i) => runs.reduce((sum, run) => sum + run[i], 0) / runs.length),
      csv: "transport",
      note: "각 조건 2회 평균이에요. 양쪽 모두 Worker와 작업 분할을 사용했어요.",
    }
  }
  function slice(field: string, name: string): Metric {
    const runs = paired(slicing, field, "trace", "D", "C")
    return {
      name,
      unit: "ms",
      labels: ["동기 실행", "작업 분할"],
      statistic: "중앙값",
      runs,
      values: [0, 1].map((i) => median(runs.map((run) => run[i]))),
      csv: "slicing",
      note: "마지막 목록 가공 구간을 각 4회 측정했어요. 이 실험에서는 별도 클릭을 하지 않았어요.",
    }
  }
  function totals(rows: Row[], key: string, prefixes: string[], field: string) {
    return prefixes.map((prefix) => {
      const totals = new Map<string, number>()
      for (const row of rows) {
        const id = row[key]
        if (id.startsWith(prefix)) totals.set(id, (totals.get(id) ?? 0) + number(row[field]))
      }
      return median([...totals.values()])
    })
  }
  function actions(field: string, name: string): Metric {
    return {
      name,
      unit: "회",
      labels: ["기존", "상태 최적화", "네 가지 통합"],
      csv: "combined",
      values: totals(combined, "trace", ["B", "U", "X"], field),
      note: "선택과 재선택 두 번을 합산했어요. 이 추가 실험은 최종 클릭 응답 측정과 별개예요.",
    }
  }
  function mounts(name: string, stage?: string): Metric {
    const rows = stage ? mount.filter((row) => row.stage === stage) : mount
    return {
      name,
      unit: "회",
      labels: beforeAfter,
      values: totals(rows, "file", ["4199", "4299"], "thumbnail_mount"),
      csv: "mount",
      note: stage
        ? "해당 동작에서 썸네일이 새로 마운트된 횟수예요. 각 조건을 세 번씩 측정한 중앙값이에요."
        : "목록 펼치기, 다른 행 선택, 첫 행 재선택을 합산했어요. 세 번의 반복 측정에서 결과가 같았어요.",
    }
  }
  return {
    ...clicks,
    main: transfer("main_ms", "메인 스레드 작업"),
    gap: transfer("gap_ms", "최대 프레임 간격"),
    peak: slice("last_list_peak_ms", "최장 연속 작업"),
    elapsed: slice("last_list_elapsed_ms", "총 가공 시간"),
    mount: mounts("썸네일 마운트"),
    open: mounts("펼치기", "open"),
    second: mounts("다른 행 선택", "second"),
    first: mounts("첫 행 재선택", "first"),
    selector: {
      name: "썸네일 업데이트",
      unit: "회",
      labels: ["기존", "memo", "selector", "둘 다"],
      values: totals(
        selector.filter((row) => row.stage === "second"),
        "record",
        ["B", "M", "S", "X"],
        "thumbnail_layout_effects",
      ),
      csv: "selector",
      note: "두 번째 행을 선택할 때 커밋된 업데이트 횟수예요. 각 조건의 3회 중앙값이에요.",
    },
    notifications: actions("notifications", "상태 알림"),
    parent: actions("worklist_commits", "부모 커밋"),
    thumbnails: actions("thumbnail_updates", "썸네일 업데이트"),
  } satisfies Record<string, Metric>
}
