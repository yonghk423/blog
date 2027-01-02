import type {TableValue} from "@/components/portable-body"
import {MetricBar} from "./cloud-run-cost-chart"
import styles from "./cloud-run-cost-chart.module.css"

const projects = ["POKIT", "AppGist", "개인 블로그"]

export function renderBuildUsageChart(table: TableValue) {
  const headers = table.headers ?? []
  const projectColumn = headers.indexOf("프로젝트")
  const buildsColumn = headers.indexOf("빌드 횟수")
  const cpuColumn = headers.indexOf("CPU 시간 비중")
  if ([projectColumn, buildsColumn, cpuColumn].some((index) => index < 0)) return null

  const rows = table.rows ?? []
  const findCells = (name: string) => rows.find((row) => row?.cells?.[projectColumn] === name)?.cells
  const readNumber = (value?: string) => {
    if (!value || !/^\s*[\d,.]+[건%]\s*$/.test(value)) return NaN
    return Number.parseFloat(value.replaceAll(",", ""))
  }
  const total = readNumber(findCells("팀 전체")?.[buildsColumn])
  const data = projects.map((name) => {
    const cells = findCells(name)
    return {name, builds: readNumber(cells?.[buildsColumn]), cpu: readNumber(cells?.[cpuColumn])}
  })

  if (!Number.isFinite(total) || total <= 0 || data.some(({builds, cpu}) =>
    !Number.isSafeInteger(builds) || builds < 0 || builds > total ||
    !Number.isFinite(cpu) || cpu < 0 || cpu > 100
  )) return null

  const metrics = [
    {label: "빌드 횟수", scale: `팀 전체 ${total}건 기준`, max: total, key: "builds", unit: "건"},
    {label: "빌드 CPU 시간 비중", scale: "팀 전체 CPU 시간 100% 기준", max: 100, key: "cpu", unit: "%"},
  ] as const

  return (
    <figure className={styles.figure} aria-labelledby="cloud-run-build-usage-caption">
      <figcaption id="cloud-run-build-usage-caption">
        <strong>프로젝트별 Vercel 빌드 사용량</strong>
        <span>2026.12.11–2027.01.02 · 비중의 분모에는 기타 프로젝트도 포함</span>
      </figcaption>
      <div className={styles.metricGrid}>
        {metrics.map(({label, scale, max, key, unit}) => (
          <div className={styles.metricPanel} key={key}>
            <strong>{label}</strong>
            <span className={styles.metricScale}>{scale}</span>
            <div className={styles.metricRows}>
              {data.map((project) => (
                <div className={styles.metricRow} key={project.name} data-project={project.name}>
                  <div className={styles.legend}>
                    <span>{project.name}</span>
                    <strong>{project[key]}{unit}</strong>
                  </div>
                  <MetricBar value={project[key]} max={max} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </figure>
  )
}
