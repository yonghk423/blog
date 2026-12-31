import {Fragment} from "react"
import samples from "../../../../../public/projects/daylight/village-ai/data/greetings.json"
import chart from "../village-webview/charts.module.css"
import styles from "./comparison.module.css"

const languages = [
  ["all", "전체"], ["ko", "한국어"], ["en", "영어"], ["ja", "일본어"], ["zh-TW", "번체 중국어"],
]
const number = new Intl.NumberFormat("en-US", {maximumFractionDigits: 1})

function summarize(locale: string, model: string) {
  const rows = samples.filter(s => (locale === "all" || locale === s.locale) && s.model === model)
  const times = rows.map(s => s.total_ms).sort((a, b) => a - b)
  const mid = Math.floor(times.length / 2)
  return {
    n: rows.length,
    cost: rows.reduce((sum, row) => sum + row.estimated_micro_usd, 0) / 1_000_000,
    output: rows.reduce((sum, row) => sum + row.output, 0),
    duration: (times[mid] + times[times.length - 1 - mid]) / 2,
  }
}

function Bars({title, mini, nano, format}: {
  title: string
  mini: number
  nano: number
  format: (value: number) => string
}) {
  const delta = (nano / mini - 1) * 100
  return (
    <div className={styles.metric}>
      <div className={styles.label}>
        <b>{title}</b>
        <span>{number.format(Math.abs(delta))}% {delta < 0 ? "감소" : "증가"}</span>
      </div>
      {[mini, nano].map((value, i) => (
        <div className={styles.row} key={i}>
          <span>{i ? "Nano" : "Mini"}</span>
          <div aria-hidden="true"><div style={{width: `${100 * value / Math.max(mini, nano)}%`}} /></div>
          <span>{format(value)}</span>
        </div>
      ))}
    </div>
  )
}

export function ModelComparison() {
  return (
    <figure className={chart.figure}>
      <figcaption className={chart.heading}>같은 인사에 두 모델이 쓴 비용과 시간</figcaption>
      <div className={styles.languages} role="group" aria-label="인사말 언어">
        {languages.map(([id, name]) => {
          const mini = summarize(id, "gpt-5.4-mini")
          const nano = summarize(id, "gpt-5.4-nano")
          return (
            <Fragment key={id}>
              <label>
                <input type="radio" name="sample-language" value={id} defaultChecked={id === "all"}
                  aria-controls={`samples-${id}`} />
                {name}
              </label>
              <div id={`samples-${id}`} className={styles.results}>
                <Bars title="추정 비용 합계" mini={mini.cost} nano={nano.cost} format={v => "$" + v.toFixed(8)} />
                <Bars title="출력 토큰 합계" mini={mini.output} nano={nano.output} format={v => number.format(v) + "개"} />
                <Bars title="응답 완료 중앙값" mini={mini.duration} nano={nano.duration} format={v => number.format(v) + "ms"} />
                <small>모델별 {mini.n}건 · Mini 대비 Nano의 변화율이다. 막대의 길이는 각 지표 안에서 비교한다.</small>
              </div>
            </Fragment>
          )
        })}
      </div>
    </figure>
  )
}
