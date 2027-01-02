"use client"

import {Bar, BarChart, ResponsiveContainer, XAxis, YAxis} from "recharts"
import styles from "./cloud-run-cost-chart.module.css"

const scenarios = [
  {name: "Vercel Pro", cost: 100, summary: "이전 비용 기준", variant: "baseline"},
  {name: "Cloud Run · 첫 30일", cost: 24, summary: "76% 절감 예상", variant: "first"},
  {name: "Cloud Run · 이미지 관리 후", cost: 17.5, summary: "82.5% 절감 예상", variant: "managed"},
]

export function CloudRunCostChart() {
  return (
    <figure className={styles.figure} aria-labelledby="cloud-run-cost-caption">
      <figcaption id="cloud-run-cost-caption">
        <strong>이전 후 호스팅 비용 비교</strong>
        <span>기존 Vercel Pro 비용을 100%로 환산</span>
      </figcaption>
      <ul className={styles.scenarios}>
        {scenarios.map(({name, cost, summary, variant}) => (
          <li key={variant} className={styles.scenario} data-scenario={variant}>
            <div className={styles.legend}>
              <span>{name}</span>
              <strong>{cost}% <small>{summary}</small></strong>
            </div>
            <MetricBar value={cost} max={100} />
          </li>
        ))}
      </ul>
      <p>체험 크레딧을 제외한 추정치예요. 이미지 관리 시 세 저장소의 월평균 용량을 합쳐 10GiB로 가정했어요.</p>
    </figure>
  )
}


export function MetricBar({value, max}: {value: number; max: number}) {
  return (
    <div className={styles.bar} aria-hidden="true">
      <div className={styles.fallback} style={{width: `${(value / max) * 100}%`}} />
      <ResponsiveContainer width="100%" height={12} minWidth={0}>
        <BarChart data={[{value}]} layout="vertical" margin={{top: 0, right: 0, bottom: 0, left: 0}} accessibilityLayer={false}>
          <XAxis type="number" domain={[0, max]} hide />
          <YAxis type="category" hide />
          <Bar dataKey="value" barSize={12} fill="var(--cost-bar)" radius={3} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
