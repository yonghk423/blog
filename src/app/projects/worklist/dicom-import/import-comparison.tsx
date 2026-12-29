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
    caption: "재측정 · 파일 입력부터 유효 파일 수가 0에서 처음 바뀔 때까지 걸린 시간이다.",
    runs: [
      [10.6, 11.6, 13.3, 12.6, 11.8, 10.9],
      [101.8, 101.8, 101.9, 101.8, 101.9, 101.9],
      [9.5, 9.9, 9.6, 8.9, 9.6, 9.3],
    ],
  },
  {
    name: "목록 생성",
    unit: "ms",
    caption: "재측정 · 42개 시리즈가 모두 표에 들어올 때까지 쟀다.",
    runs: [
      [5874.5, 5649.6, 5701.9, 5725.5, 5776.4, 5845.0],
      [1698.5, 1620.6, 1653.4, 1717.2, 1932.0, 1662.2],
      [1561.7, 1692.6, 1705.5, 1671.8, 1672.8, 1752.2],
    ],
  },
  {
    name: "CPU 사용률",
    unit: "%",
    caption: "재측정 · 테스트용 Chrome의 평균 CPU 사용률이다. 논리 코어 11개 전체를 100%로 두었다.",
    runs: [
      [17.4, 17.7, 17.3, 17.6, 17.7, 17.5],
      [30.8, 28.9, 29.5, 28.6, 28.6, 28.3],
      [28.9, 29.5, 28.6, 29.6, 29.8, 30.1],
    ],
  },
  {
    name: "CPU 시간 추정",
    unit: "초",
    caption: "재측정 · 관측 구간의 평균 사용률을 목록 생성 전체 시간에 적용한 추정치다. 여러 코어에서 쓴 시간을 합산했다.",
    runs: [
      [11.2376498, 10.9782454, 10.8572553, 11.0617536, 11.252546, 11.2769716],
      [5.7494225, 5.152802, 5.3697475, 5.400274, 6.0886884, 5.1722061],
      [4.9725066, 5.495296, 5.3604847, 5.4472995, 5.4816185, 5.8013681],
    ],
  },
  {
    name: "최대 RSS",
    unit: "MiB",
    caption: "재측정 · 각 시점의 Chrome 프로세스별 상주 메모리 합 중 최댓값이다. 공유 영역이 중복될 수 있다.",
    runs: [
      [2003.0, 1913.0, 1977.0, 1814.0, 1984.0, 1826.0],
      [1615.0, 1810.0, 1649.0, 1597.0, 1550.0, 1686.0],
      [1719.0, 1708.0, 1587.0, 1416.0, 1677.0, 1724.0],
    ],
  },
  {
    name: "가용 메모리",
    unit: "MiB",
    caption: "재측정 · 실행 중 시스템 전체의 가용 메모리가 가장 적었던 순간의 값이다.",
    runs: [
      [3125.0, 3096.0, 2858.0, 2958.0, 3393.0, 3008.0],
      [4097.0, 4052.0, 4000.0, 3774.0, 3810.0, 3884.0],
      [4000.0, 3865.0, 3720.0, 3899.0, 4043.0, 3844.0],
    ],
  },
  {
    name: "전체 커밋",
    unit: "회",
    caption: "직전 실험 · React Profiler에서 가져오기 중에 기록한 전체 커밋 수다.",
    runs: [
      [4851, 4877, 4854, 4807, 4883, 4862],
      [42, 57, 42, 42, 58, 49],
      [49, 45, 49, 40, 48, 44],
    ],
  },
  {
    name: "Header",
    unit: "회",
    caption: "직전 실험 · 전체 커밋 중 Header가 렌더링에 참여한 커밋만 세었다.",
    runs: [
      [4746, 4746, 4746, 4746, 4746, 4746],
      [3, 3, 3, 3, 3, 3],
      [3, 3, 3, 3, 3, 3],
    ],
  },
]

const initialLists = [5709.3, 1753.75, null]
const previousLists = [
      [10735.2, 8809.6, 8158.5, 7988.9, 7825.2, 7182.6],
      [5538.1, 3343.5, 3331.9, 3446.8, 2443.1, 3243.9],
      [3674.9, 2897.8, 2658.9, 3036.5, 2324.3, 2147.1],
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
  const history = metric.name === "목록 생성" && !round
  const max = Math.max(...values, ...(history ? previousLists.map(median) : []))
  const estimate = metric.unit === "초"
  const baseline = estimate || metric.unit === "%" ? 0 : 1
  const delta = values[2] - values[baseline]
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
          <span>{metric.unit === "회" ? "직전 실험" : "재측정"} · {versions[baseline]} → 추가 개선</span>
          <strong>{estimate ?
            ((1 - values[2] / values[0]) * 100).toFixed(1) + "% 감소 추정" :
            delta === 0 ? display(values[2]) + " 유지" :
            number.format(Math.abs(delta)) + (metric.unit === "%" ? "%p" : metric.unit) + (delta < 0 ? " 감소" : " 증가")}</strong>
        </div>
        {history && <small>목록 생성 중앙값 · 최초 4회 / 직전 6회 / 재측정 6회</small>}
        {versions.map((name, i) => (
          <div key={name} className={styles.row}>
            {history && <strong style={{gridColumn: "1 / -1"}}>{name}</strong>}
            <span>{history ? "최초" : name}</span>
            {history && (
              <>
                <span className={styles.track} aria-hidden="true">
                  <span style={{width: (((initialLists[i] ?? 0) / max) * 100) + "%"}} />
                </span>
                <b>{initialLists[i] === null ? "미측정" : display(initialLists[i])}</b>
                <span>직전</span>
                <span className={styles.track} aria-hidden="true">
                  <span style={{width: (median(previousLists[i]) / max * 100) + "%"}} />
                </span>
                <b>{display(median(previousLists[i]))}</b>
                <span>재측정</span>
              </>
            )}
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
