"use client"

import {Bar, BarChart, ResponsiveContainer, XAxis, YAxis} from "recharts"
import styles from "./comparison.module.css"

export function MetricBars({mini, nano}: {mini: number; nano: number}) {
  const max = Math.max(mini, nano)
  return (
    <div className={styles.plot} aria-hidden="true">
      <ResponsiveContainer width="100%" height={48}>
        <BarChart
          layout="vertical"
          data={[{mini, nano}]}
          margin={{top: 0, right: 0, bottom: 0, left: 0}}
          barGap={14}
          barSize={10}
          accessibilityLayer={false}
        >
          <XAxis type="number" domain={[0, max]} hide />
          <YAxis type="category" hide />
          <Bar dataKey="mini" fill="var(--ink)" background={{fill: "var(--rule)", radius: 2}} radius={2} isAnimationActive={false} />
          <Bar dataKey="nano" fill="var(--green)" background={{fill: "var(--rule)", radius: 2}} radius={2} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
      {/* Keep the comparison visible until Recharts paints, even with scripts disabled. */}
      <div className={styles.fallback}>
        <meter value={mini} max={max} />
        <meter value={nano} max={max} />
      </div>
    </div>
  )
}
