import type {TableValue} from "@/components/portable-body"
import {MetricBar} from "./cloud-run-cost-chart"
import styles from "./cloud-run-cost-chart.module.css"

const monthlyQuota = 2500
const projects = ["POKIT", "AppGist", "개인 블로그"]
const number = new Intl.NumberFormat("ko-KR")
const percent = (minutes: number) => `${(minutes / monthlyQuota * 100).toFixed(1)}%`

function readMinutes(value?: string) {
  const match = value?.trim().match(/^(?:약\s*)?(\d[\d,]*)분$/)
  return match ? Number(match[1].replaceAll(",", "")) : NaN
}

export function renderCloudBuildQuotaChart(table: TableValue) {
  const headers = table.headers ?? []
  const projectColumn = headers.indexOf("웹 서비스")
  const durationColumn = headers.indexOf("빌드 한 번")
  const monthlyColumn = headers.indexOf("30일 예상 시간")
  if ([projectColumn, durationColumn, monthlyColumn].some((column) => column < 0)) return null

  const findCells = (name: string) =>
    table.rows?.find((row) => row?.cells?.[projectColumn] === name)?.cells
  const total = readMinutes(findCells("합계")?.[monthlyColumn])
  const data = projects.map((name) => {
    const cells = findCells(name)
    const duration = cells?.[durationColumn] ?? ""
    const parts = duration.trim().match(/^(\d+)분\s+(\d{1,2})초$/)
    const seconds = parts ? Number(parts[1]) * 60 + Number(parts[2]) : NaN
    return {name, duration, seconds, minutes: readMinutes(cells?.[monthlyColumn])}
  })
  if (!Number.isSafeInteger(total) || total < 0 || data.some(({seconds, minutes}) =>
    !Number.isSafeInteger(seconds) || seconds <= 0 || !Number.isSafeInteger(minutes) || minutes < 0
  )) return null

  const durationScale = Math.ceil(Math.max(...data.map(({seconds}) => seconds)) / 60)
  const minutesLeft = monthlyQuota - total

  return (
    <figure className={styles.figure} aria-labelledby="cloud-build-quota-caption">
      <figcaption id="cloud-build-quota-caption">
        <strong>Cloud Build 소요 시간과 월 무료 한도</strong>
        <span>서비스별 빌드 1건 실측 · 기존 배포 빈도를 30일로 환산</span>
      </figcaption>
      <div className={styles.metricGrid}>
        <div className={styles.metricPanel}>
          <strong>빌드 1회 소요 시간</strong>
          <span className={styles.metricScale}>0~{durationScale}분 기준</span>
          <div className={styles.metricRows}>
            {data.map(({name, duration, seconds}) => (
              <div className={styles.metricRow} key={name} data-project={name}>
                <div className={styles.legend}>
                  <span>{name}</span>
                  <strong>{duration}</strong>
                </div>
                <MetricBar value={seconds} max={durationScale * 60} />
              </div>
            ))}
          </div>
        </div>
        <div className={styles.metricPanel}>
          <strong>30일 예상 빌드 시간</strong>
          <span className={styles.metricScale}>공유 무료 한도 {number.format(monthlyQuota)}분 기준</span>
          <div className={styles.metricRows}>
            {data.map(({name, minutes}) => (
              <div className={styles.metricRow} key={name} data-project={name}>
                <div className={styles.legend}>
                  <span>{name}</span>
                  <strong>{number.format(minutes)}분 <small>{percent(minutes)}</small></strong>
                </div>
                <MetricBar value={Math.min(minutes, monthlyQuota)} max={monthlyQuota} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.quotaSummary}>
        <div className={styles.legend}>
          <span>공유 한도 사용 예상</span>
          <strong>{number.format(total)} / {number.format(monthlyQuota)}분 <small>{percent(total)}</small></strong>
        </div>
        <MetricBar value={Math.min(total, monthlyQuota)} max={monthlyQuota} />
        <span className={styles.metricScale}>
          {minutesLeft >= 0 ? `남는 시간 약 ${number.format(minutesLeft)}분` : `한도 초과 약 ${number.format(-minutesLeft)}분`}
          {" · 합계는 반올림 전 시간 기준"}
        </span>
      </div>
    </figure>
  )
}
