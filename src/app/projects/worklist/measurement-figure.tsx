"use client"

import {Fragment, useState} from "react"
import {Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis} from "recharts"
import type {Metric} from "./measurements"
import styles from "./measurement.module.css"

const decimal = new Intl.NumberFormat("en-US", {maximumFractionDigits: 2}).format
const percent = new Intl.NumberFormat("en-US", {style: "percent", maximumFractionDigits: 1}).format
const colors = ["var(--baseline)", "var(--blue-ink)"]

function valueLabel(value: number, unit: string) {
  return decimal(value) + unit
}

function RunChart({
  metric,
  selected,
  select,
}: {
  metric: Metric
  selected: number
  select: (i: number) => void
}) {
  const {labels, unit, values, runs, statistic} = metric
  const data = [values, ...(runs ?? [])].map(([before, after], i) => ({
    label: i === 0 ? statistic : i + "회",
    before,
    after,
    opacity: i === selected ? 1 : 0.57,
  }))
  const {label, before, after} = data[selected]
  return (
    <>
      <div className={styles.legend}>
        {labels.map((text, i) => (
          <span key={text}>
            <i style={{background: colors[i]}} />
            {text}
          </span>
        ))}
        <b>{unit}</b>
      </div>
      <div className={styles.plot}>
        <ResponsiveContainer height={166} aria-hidden>
          <BarChart data={data} margin={{top: 10, right: 0, left: 0, bottom: 0}} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--chart-line)" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} interval={0} />
            <YAxis width={50} axisLine={false} tickLine={false} tickCount={5} tickFormatter={decimal} />
            <Bar dataKey="before" fill={colors[0]} maxBarSize={36} isAnimationActive={false} />
            <Bar dataKey="after" fill={colors[1]} maxBarSize={36} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
        <div className={styles.runButtons}>
          {data.map(({label, before, after}, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={selected === i}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") select(i)
              }}
              onFocus={() => select(i)}
              onClick={() => select(i)}
              aria-label={
                label +
                " · " +
                labels[0] +
                " " +
                valueLabel(before, unit) +
                ", " +
                labels[1] +
                " " +
                valueLabel(after, unit)
              }
            />
          ))}
        </div>
      </div>
      <div className={styles.exact} aria-live="polite">
        {label} · {labels[0]} {valueLabel(before, unit)} / {labels[1]} {valueLabel(after, unit)}
      </div>
    </>
  )
}

export function ComparisonBars({
  metric,
  compact = false,
}: {
  metric: Pick<Metric, "labels" | "values" | "baselineMax"> & {unit: string}
  compact?: boolean
}) {
  const {labels, unit, values, baselineMax} = metric
  const data = labels.map((label, i) => ({
    label,
    value: values[i],
    range: i === 0 && baselineMax ? baselineMax - values[i] : 0,
    fill: labels.length === 2 ? colors[i] : colors[1],
  }))
  return (
    <div className={styles.bars} data-compact={compact || undefined}>
      <div style={{gridColumn: 2, gridRow: "1 / span " + data.length}} aria-hidden>
        <ResponsiveContainer height={data.length * (compact ? 26 : 42)}>
          <BarChart
            layout="vertical"
            data={data}
            margin={{top: 0, right: 0, left: 0, bottom: 0}}
            accessibilityLayer={false}
          >
            <XAxis type="number" domain={[0, "dataMax"]} hide />
            <YAxis type="category" dataKey="label" hide />
            <Bar
              dataKey="value"
              stackId="measurement"
              barSize={compact ? 11 : 17}
              isAnimationActive={false}
            />
            {baselineMax && (
              <Bar
                dataKey="range"
                stackId="measurement"
                fillOpacity={0.16}
                stroke={colors[0]}
                strokeDasharray="4 3"
                isAnimationActive={false}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {data.map(({label, value, range}) => (
        <Fragment key={label}>
          <span>{label}</span>
          <b>{range ? decimal(value) + "~" + valueLabel(value + range, unit) : valueLabel(value, unit)}</b>
        </Fragment>
      ))}
    </div>
  )
}

function Comparison({metric}: {metric: Metric}) {
  const [selected, select] = useState(0)
  const {labels, unit, values, runs, baselineMax} = metric
  const [a, b] = runs?.[selected - 1] ?? values
  const seconds = metric.name === "목록 생성" && unit === "ms"
  const display = (n: number) => (seconds ? valueLabel(n / 1000, "초") : valueLabel(n, unit))
  const baseline = baselineMax ? decimal(a) + "~" + display(baselineMax) : display(a)
  const delta = a > 0 && a !== b ? percent(Math.abs(a - b) / a) + (b < a ? " 감소" : " 증가") : ""

  return (
    <>
      {labels.length === 2 && (
        <div className={styles.result} aria-live="polite">
          <span>{baseline}</span>
          <span>→</span>
          <strong>{display(b)}</strong>
          {delta && (
            <small>
              {baselineMax ? display(a) + " 기준 " : ""}
              {delta}
            </small>
          )}
        </div>
      )}
      {runs ? (
        <RunChart metric={metric} selected={selected} select={select} />
      ) : (
        <ComparisonBars metric={metric} />
      )}
      <figcaption className={styles.note}>
        {metric.note}
        {metric.csv && (
          <a download href={`/projects/worklist/data/${metric.csv}.csv`}>
            원본 CSV ↓
          </a>
        )}
      </figcaption>
    </>
  )
}

export function MeasurementFigure({metrics, id}: {metrics: Metric[]; id?: string}) {
  const [index, setIndex] = useState(0)
  const metric = metrics[index]
  return (
    <figure className={styles.figure} id={id} aria-label={metric.name + " 측정 결과"}>
      <div className={styles.controls}>
        {metrics.length === 1 ? (
          <strong>{metric.name}</strong>
        ) : (
          metrics.map(({name}, i) => (
            <button type="button" key={name} aria-pressed={i === index} onClick={() => setIndex(i)}>
              {name}
            </button>
          ))
        )}
      </div>
      <Comparison key={index} metric={metric} />
    </figure>
  )
}
