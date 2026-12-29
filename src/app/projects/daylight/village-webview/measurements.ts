import {readFile} from "node:fs/promises"
import path from "node:path"
import {csvParse, group, median} from "d3"

type Row = Record<string, string>
type Trial = [Row, Row]
export type Pair = {label: string; before: number; after: number}
export type Interval = {label: string; start: number; end: number}
export type Window = {time: number; range: string; values: number[]}

async function read(name: string) {
  const file = path.join(process.cwd(), "public/projects/daylight/village-webview/data", name)
  return csvParse((await readFile(file, "utf8")).replace(/^\uFEFF/, ""))
}

// A pair can run in either order. Never pair neighboring rows by position.
function trials(rows: Row[], before: (row: Row) => boolean) {
  const pairs = group(rows, row => Number(row["쌍"] ?? row.run.slice(1)))
  return Array.from({length: 10}, (_, i): Trial => {
    const pair = pairs.get(i + 1) ?? []
    const a = pair.find(before)
    const b = pair.find(row => !before(row))
    if (!a || !b || pair.length !== 2) throw Error("Missing trial " + (i + 1))
    return [a, b]
  })
}

function num(row: Row, key: string) {
  if (!row[key] || !Number.isFinite(+row[key])) throw Error("Invalid measurement " + key)
  return +row[key]
}

function values(pairs: Trial[], key: string): Pair[] {
  return pairs.map(([a, b], i) => ({label: String(i + 1), before: num(a, key), after: num(b, key)}))
}

// P50 is the median. P75 and P90 are nearest ranks 8 and 9 out of 10.
function summary(pairs: Trial[], key: string, label: string, rank = 0): Pair {
  function statistic(index: number) {
    const sorted = pairs.map(pair => num(pair[index], key)).sort((a, b) => a - b)
    return rank ? sorted[rank - 1] : median(sorted)!
  }
  return {label, before: statistic(0), after: statistic(1)}
}

function memory(pairs: Trial[], keys: string[]) {
  return ["터치 직전", "첫 표시 후", "서재 체류", "복귀 후", "최고치"].map(
    (label, i) => summary(pairs, keys[i], label),
  )
}

function intervals(pairs: Trial[], loader: boolean): Interval[][] {
  return pairs.map(pair => pair.flatMap((row, i) => {
    const name = i === 0 ? "전" : "후"
    return loader ? [
      {label: name + " · 앱", start: 0, end: num(row, "앱 진행률 종료")},
      {label: name + " · 책", start: num(row, "책 로더 시작"), end: num(row, "책 로더 종료")},
    ] : [
      {label: name + " · JS", start: 0, end: num(row, "문서 시작 기준 마지막 JS 종료")},
      {label: name + " · API", start: num(row, "문서 시작 기준 API 시작"), end: num(row, "문서 시작 기준 API 종료")},
    ]
  }))
}

export async function measurements() {
  const [loading, startup, tabs, visits, conditional, idle] = await Promise.all([
    "01-loading.csv", "02-startup.csv", "03-tabs.csv", "04-conditional.csv",
    "07-conditional-tabs.csv", "08-conditional-idle.csv",
  ].map(read))
  const screen = (rows: Row[], name: string) =>
    trials(rows.filter(row => row["화면"] === name), row => row["조건(0=전 1=후)"] === "0")
  const village = screen(startup, "village")
  const search = screen(startup, "search")
  const library = screen(startup, "library")
  const full = trials(tabs, row => row["조건"] === "기본")
  const warm = trials(conditional, row => row.run.startsWith("B"))
  const windows = [
    ["before", "0.15~0.85초", 0.5], ["five", "4.2~5.0초", 4.6], ["ten", "9.8~10.6초", 10.2],
    ["twelve", "12~13초", 12.5], ["late", "16.2~17.2초", 16.7],
  ] as const
  const groups = group(idle, row => row.run[0])
  return {
    overview: [0, 8, 9].map(rank => [
      summary(village, "최종 지표", "Village", rank),
      summary(search, "최종 지표", "서재 자동 검색", rank),
      summary(library, "최종 지표", "서재 둘러보기", rank),
    ]),
    requests: intervals(village, false),
    loading: intervals(screen(loading, "village"), true),
    startup: [village, search, library].map(pairs => values(pairs, "최종 지표")),
    full: [values(full, "첫 터치부터 표시(ms)"), values(full, "복귀 터치부터 표시(ms)")],
    warm: [values(warm, "first_ms"), values(warm, "return_ms")],
    fullMemory: memory(full, ["첫 터치 전", "첫 표시 후", "서재 체류", "복귀 후", "관측 최고"].map(s => s + " 합계(MiB)")),
    warmMemory: memory(warm, ["pre_total", "shown_total", "away_total", "back_total", "peak_total"]),
    visits: visits.map(row => ({
      run: row["실행"], mount: num(row, "홈부터 WebView 생성"),
      tap: row["홈부터 첫 터치"] ? num(row, "홈부터 첫 터치") : null,
    })),
    idle: windows.map(([key, range, time]) => ({
      time, range, values: ["B", "P", "F"].map(name => {
        const samples = groups.get(name)
        if (samples?.length !== 5) throw Error("Idle group " + name)
        return median(samples, row => num(row, key + "_total"))!
      }),
    })),
  }
}
