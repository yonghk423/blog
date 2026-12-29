"use client"

import {useState} from "react"
import styles from "./import-comparison.module.css"

const versions = ["기존", "1차 개선", "추가 개선"]
// Each row is a version. Columns are rounds 1–6, excluding warm-ups.
// Production timings and React profiling counts come from separate runs.
const metrics = [
  {
    name: "첫 진행 표시",
    unit: "ms",
    caption: "파일 입력부터 유효 파일 수가 0에서 처음 바뀔 때까지 걸린 시간이다.",
    runs: [
      [12.1, 14, 13.4, 21.7, 12.8, 18.3],
      [101.9, 103.6, 102.1, 103.5, 102.3, 103.1],
      [21.2, 12.2, 9.8, 11.2, 8.9, 10.1],
    ],
  },
  {
    name: "목록 생성",
    unit: "ms",
    caption: "42개 시리즈가 모두 표에 들어온 시점을 쟀다. 썸네일 로딩과 전송은 제외했다.",
    runs: [
      [10735.2, 8809.6, 8158.5, 7988.9, 7825.2, 7182.6],
      [5538.1, 3343.5, 3331.9, 3446.8, 2443.1, 3243.9],
      [3674.9, 2897.8, 2658.9, 3036.5, 2324.3, 2147.1],
    ],
  },
  {
    name: "전체 커밋",
    unit: "회",
    caption: "React Profiler에서 가져오기 중에 기록한 전체 커밋 수다.",
    runs: [
      [4851, 4877, 4854, 4807, 4883, 4862],
      [42, 57, 42, 42, 58, 49],
      [49, 45, 49, 40, 48, 44],
    ],
  },
  {
    name: "Header",
    unit: "회",
    caption: "전체 커밋 중 Header가 렌더링에 참여한 커밋만 세었다.",
    runs: [
      [4746, 4746, 4746, 4746, 4746, 4746],
      [3, 3, 3, 3, 3, 3],
      [3, 3, 3, 3, 3, 3],
    ],
  },
]

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return (sorted[middle] + sorted[sorted.length - 1 - middle]) / 2
}

const number = new Intl.NumberFormat("ko-KR", {maximumFractionDigits: 2})

export function ImportComparison() {
  const [index, setIndex] = useState(0)
  const [round, setRound] = useState(0)
  const metric = metrics[index]
  const values = metric.runs.map((row) => round ? row[round - 1] : median(row))
  const max = Math.max(...values)
  const delta = values[2] - values[1]
  const display = (value: number) => number.format(value) + metric.unit

  return (
    <figure id="import" className={styles.figure} aria-label="세 가지 가져오기 방식 비교">
      <div className={styles.controls}>
        <div className={styles.buttons} role="group" aria-label="지표 선택">
          {metrics.map(({name}, i) => (
            <button type="button" key={name} aria-pressed={index === i} onClick={() => setIndex(i)}>
              {name}
            </button>
          ))}
        </div>
        <select aria-label="측정 회차" value={round} onChange={(event) => setRound(Number(event.target.value))}>
          <option value={0}>6회 중앙값</option>
          {metric.runs[0].map((_, i) => <option key={i} value={i + 1}>{i + 1}회차</option>)}
        </select>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className={styles.summary}>
          <span>1차 개선 → 추가 개선</span>
          <strong>{delta === 0 ? display(values[2]) + " 유지" :
            display(Math.abs(delta)) + (delta < 0 ? " 감소" : " 증가")}</strong>
        </div>
        {versions.map((name, i) => (
          <div key={name} className={styles.row}>
            <span>{name}</span>
            <span aria-hidden="true" className={styles.track}>
              <span style={{width: (values[i] / max * 100) + "%"}} />
            </span>
            <b>{display(values[i])}</b>
          </div>
        ))}
      </div>
      <figcaption>{metric.caption}</figcaption>
    </figure>
  )
}
