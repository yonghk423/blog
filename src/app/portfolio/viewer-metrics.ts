import type {Metric} from "../projects/worklist/measurements"

export function cacheMetrics(rows: string[][]): Metric[] {
  function compare(name: string, unit: Metric["unit"], note: string): Metric {
    const row = rows.find(([label]) => label === name)
    const values = row
      ?.slice(1, 3)
      .map((cell) => (cell.endsWith(unit) ? Number(cell.slice(0, -unit.length)) : NaN))
    if (values?.length !== 2 || !values.every(Number.isFinite)) {
      throw new Error("Missing image cache comparison: " + name)
    }
    return {name, unit, labels: ["캐싱 OFF", "캐싱 ON"], values, note}
  }

  return [
    compare(
      "전체 이미지 수신",
      "초",
      "첫 요청부터 모든 이미지의 응답 본문을 받을 때까지 걸린 시간이에요. 조건별 3회 측정한 중앙값이에요.",
    ),
    compare(
      "순차 렌더링",
      "초",
      "첫 요청부터 마지막 이미지가 표시될 때까지의 중앙값이에요. 캐시가 적중해도 응답 검증과 디코딩은 다시 실행돼요.",
    ),
    compare(
      "첫 이미지 렌더링",
      "ms",
      "첫 요청부터 대상 이미지가 뷰포트에 표시되기까지 걸린 시간의 중앙값이에요.",
    ),
    compare(
      "이미지 전송량",
      "MB",
      "캐시를 채운 뒤 페이지에 다시 진입했을 때 서버가 전송한 이미지 응답 본문만 합산했어요.",
    ),
    compare(
      "URL당 서버 GET",
      "회",
      "같은 URL을 다시 조회할 때의 요청 횟수예요. 초기 실험에서만 발생한 중복 요청은 제외했어요.",
    ),
  ]
}

export function hmrMetrics(rows: string[][]): Metric[] {
  const webpack = rows.find(([tool]) => tool === "Webpack")
  const rsbuild = rows.find(([tool]) => tool === "Rsbuild")
  const range = webpack?.[1]?.match(/^(\d+(?:\.\d+)?)~(\d+(?:\.\d+)?)초$/)
  const mean = rsbuild?.[1]?.match(/^(\d+(?:\.\d+)?)초$/)
  if (!range || !mean || webpack?.[2] !== "관측 범위" || rsbuild?.[2] !== "평균") {
    throw new Error("Missing HMR comparison")
  }
  const [low, high, average] = [Number(range[1]), Number(range[2]), Number(mean[1])]
  if (!(low > 0 && high > low && average >= 0)) throw new Error("Invalid HMR comparison")
  return [
    {
      name: "저장 후 화면 반영 시간 (HMR)",
      unit: "초",
      labels: ["Webpack", "Rsbuild"],
      values: [low, average],
      baselineMax: high,
      note: "점선은 Webpack의 관측 범위예요. 이 범위의 하한과 Rsbuild의 평균 반영 시간을 비교했어요.",
    },
  ]
}
