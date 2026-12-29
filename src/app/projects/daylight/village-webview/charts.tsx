"use client"

import {useState} from "react"
import {format, line, max, median, scaleLinear} from "d3"
import type {Interval, Pair, Window} from "./measurements"
import styles from "./charts.module.css"

const f = format(",.1~f")
const change = (n: number) => (n > 0 ? "+" : "") + f(n)
const ink = "var(--ink)"
const green = "var(--green)"
const amber = "var(--amber)"

function Choices({labels, current, onSelect, label}: {
  labels: string[]; current: number; onSelect: (value: number) => void; label: string
}) {
  return <div role="group" aria-label={label} className={styles.choices}>
    {labels.map((text, i) => <button key={text} type="button" aria-pressed={i === current}
      onClick={() => onSelect(i)}>{text}</button>)}
  </div>
}

function extent(data: Pair[]) {
  return scaleLinear([0, max(data, d => Math.max(d.before, d.after))!], [0, 100]).nice(4)
}

function Axis({scale}: {scale: ReturnType<typeof extent>}) {
  const end = scale.domain()[1]
  return <div className={styles.axis} aria-hidden="true">
    {[0, end / 2, end].map(t => <span key={t}>{f(t)}</span>)}
  </div>
}

export function Overview({series}: {series: Pair[][]}) {
  const [index, select] = useState(0)
  const rows = series[index]
  const x = extent(rows)
  return <>
    <Choices label="표시 시간 백분위" labels={["P50 · 중앙값", "P75", "P90"]} current={index} onSelect={select} />
    <div className={styles.legend}><span>최적화 전</span><span>최적화 후</span></div>
    <div aria-live="polite">
      {rows.map(row => <div className={styles.bars} key={row.label}>
        <div><b>{row.label}</b><span>{f(row.before)} → <strong>{f(row.after)} ms</strong></span></div>
        <svg width="100%" height="24" aria-hidden="true">
          <rect width={x(row.before) + "%"} height="8" fill={ink} rx="2" />
          <rect width={x(row.after) + "%"} height="8" y="12" fill={green} rx="2" />
        </svg>
      </div>)}
    </div>
    <Axis scale={x} />
    <small>화면 생성 요청부터 본문 표시까지 각 조건 10회. 자동 검색은 첫 결과가 보인 시점까지 쟀다.</small>
  </>
}

export function Timeline({series, loader = false}: {series: Interval[][]; loader?: boolean}) {
  const [trial, select] = useState(4)
  const rows = series[trial]
  const x = scaleLinear([0, max(rows, row => row.end)!], [0, 100]).nice(4)
  const diff = (i: number) => loader ? Math.max(0, rows[i].end - Math.max(rows[i].start, rows[i-1].end)) : rows[i].start
  return <>
    <div className={styles.summary}>
      <span aria-live="polite">{loader ? "두 번째 로딩 노출" : "첫 API 요청 시점"}<br/>
        <b>{f(diff(1))} → <strong>{f(diff(3))} ms</strong></b></span>
      <select aria-label="비교할 실험 쌍" value={trial} onChange={e => select(+e.target.value)}>
        {series.map((_, i) => <option key={i} value={i}>{i + 1}번 쌍</option>)}
      </select>
    </div>
    {rows.map(({label, start, end}, i) => <div key={label} className={styles.bars}>
      <div><b>{label}</b><span>{f(start)} ~ {f(end)} ms</span></div>
      <svg width="100%" height="12" aria-hidden="true">
        <rect width="100%" height="10" fill="var(--rule)" rx="2" />
        <rect x={x(start) + "%"} width={x(end - start) + "%"} height="10" rx="2" fill={i % 2 ? green : ink} />
        {loader && i % 2 === 1 && diff(i) > 0 && <rect x={x(end - diff(i)) + "%"}
          width={x(diff(i)) + "%"} height="10" fill={amber} />}
      </svg>
    </div>)}
    <Axis scale={x} />
    <small>{loader ? "화면 생성 요청 기준. 주황색은 앱 진행률이 사라진 뒤에도 웹의 책 로더가 보인 구간이다."
      : "웹 문서 시작 기준. JS 막대는 마지막 스크립트 응답이 끝날 때까지의 경과 시간이다."}</small>
  </>
}

export function Pairs({series, labels, names}: {series: Pair[][]; labels: string[]; names: string[]}) {
  const [index, select] = useState(0)
  const rows = series[index]
  const x = extent(rows)
  const first = median(rows, row => row.before)!
  const last = median(rows, row => row.after)!
  return <>
    <Choices labels={labels} current={index} onSelect={select} label="비교할 지표" />
    <div className={styles.summary} aria-live="polite">
      <span>중앙값<br/><b>{f(first)} → <strong>{f(last)} ms</strong></b></span>
      <span>단축된 쌍<br/><b>{rows.filter(row => row.after < row.before).length} / {rows.length}</b></span>
    </div>
    <div className={styles.legend}><span>{names[0]}</span><span>{names[1]}</span></div>
    {rows.map(({label, before, after}) => <div key={label} className={styles.pair}>
      <span>{label}번</span>
      <svg width="100%" height="24" aria-hidden="true">
        <line x1="0" x2="100%" y1="12" y2="12" stroke="var(--rule)" />
        <line x1={x(before) + "%"} x2={x(after) + "%"} y1="12" y2="12"
          stroke={after > before ? amber : green} strokeOpacity=".64" strokeWidth="2" />
        <circle cx={x(before) + "%"} cy="12" r="4.5" fill="var(--surface)" stroke={ink} strokeWidth="2" />
        <circle cx={x(after) + "%"} cy="12" r="3.5" fill={green} />
      </svg>
      <span>{f(before)} → <strong>{f(after)}</strong></span>
    </div>)}
    <div className={styles.pair}><span/><Axis scale={x} /><span>단위 ms</span></div>
    <small>한 줄은 같은 번호로 묶은 두 실행이다. 주황색 선은 변경 후 더 오래 걸린 경우다.</small>
  </>
}

export function Memory({rows, names}: {rows: Pair[]; names: string[]}) {
  const [index, select] = useState(0)
  const limit = max(rows, row => Math.abs(row.after - row.before))!
  const delta = scaleLinear([-limit, limit], [0, 100]).nice(4)
  const x = extent(rows)
  return <>
    <Choices labels={["증감", "합산 메모리"]} current={index} onSelect={select} label="메모리 표시 기준" />
    {index === 1 && <div className={styles.legend}><span>{names[0]}</span><span>{names[1]}</span></div>}
    {rows.map(({label, before, after}) => {
      const diff = after - before
      return <div className={styles.bars} key={label}>
        <div><b>{label}</b><span>{index === 0 ? change(diff) : f(before) + " → " + f(after)} MiB</span></div>
        {index === 0 ? <svg width="100%" height="18" aria-hidden="true">
          <line x1="0" x2="100%" y1="9" y2="9" stroke="var(--rule)" />
          <rect x={Math.min(delta(diff), delta(0)) + "%"} y="3" rx="2"
            width={Math.abs(delta(diff) - delta(0)) + "%"} height="12" fill={diff > 0 ? amber : green} />
          <line x1="50%" x2="50%" y1="0" y2="18" stroke="currentColor" />
        </svg> : <svg width="100%" height="22" aria-hidden="true">
          <rect width={x(before) + "%"} height="8" fill={ink} rx="2" />
          <rect width={x(after) + "%"} height="8" y="12" fill={green} rx="2" />
        </svg>}
      </div>
    })}
    <small>앱과 WebKit의 합계 · 조건별 10회 중앙값. 증감은 두 중앙값의 차이({names[1]} − {names[0]})를 반올림했다.</small>
  </>
}

export function Visits({rows}: {rows: {run: string; mount: number; tap: number | null}[]}) {
  const x = scaleLinear([0, max(rows, r => Math.max(r.mount, r.tap ?? 0))!], [0, 100]).nice(4)
  return <>
    <div className={styles.legend}><span>WebView 생성</span><span>첫 터치</span></div>
    {rows.map(({run, mount, tap}) => <div key={run} className={styles.pair}>
      <span>{run}회</span>
      <svg width="100%" height="26" aria-hidden="true">
        <line x1="0" x2="100%" y1="13" y2="13" stroke="var(--rule)" />
        <circle cx={x(mount) + "%"} cy="9" r="4.5" stroke={ink} fill="var(--surface)" strokeWidth="2"/>
        {tap !== null && <circle cx={x(tap) + "%"} cy="17" r="4" fill={green} />}
      </svg>
      <span>{tap === null ? "미방문 · 해제" : "터치 " + f(Math.abs(tap - mount)) + (mount < tap ? " ms 전" : " ms 후")}</span>
    </div>)}
    <div className={styles.pair}><span/><Axis scale={x} /><span>생성 시점</span></div>
    <small>시간축은 홈 탭 바 생성 이후 경과 시간(ms)이다. 4회차에는 준비한 화면을 해제했고 5회차에는 터치 후에 만들었다.</small>
  </>
}

export function Idle({rows}: {rows: Window[]}) {
  const [index, select] = useState(2)
  const [off, eligible, empty] = rows[index].values
  const x = scaleLinear([0, 17.5], [3, 97])
  const y = scaleLinear([200, 500], [94, 6])
  const path = line<[number, number]>().x(d => x(d[0])).y(d => y(d[1]))
  const groups = ["끔", "켬 · 이력 충족", "켬 · 이력 없음"]
  return <>
    <div className={styles.summary} aria-live="polite">
      <span>홈 진입 후 {rows[index].range}<br/><b>이력 충족 시 <strong>{change(eligible - off)} MiB</strong></b></span>
    </div>
    <div className={styles.idle}>
      {[200, 300, 400, 500].map(tick => <span key={tick} style={{top: y(tick) + "%"}}>{tick}</span>)}
      <svg width="100%" height="100%" aria-hidden="true">
        {[200, 300, 400, 500].map(tick => <line key={tick} x2="100%" y1={y(tick) + "%"} y2={y(tick) + "%"} stroke="var(--rule)" />)}
        <line x1={x(rows[index].time) + "%"} x2={x(rows[index].time) + "%"} y2="100%" stroke="currentColor" opacity=".42"/>
        {[ink, green, amber].map((color, i) => <g key={color}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
            <path d={path(rows.map(row => [row.time, row.values[i]]))!} stroke={color} fill="none"
              strokeWidth={i === 0 ? 4 : 2.5} strokeDasharray={i === 2 ? "5 5" : undefined} vectorEffect="non-scaling-stroke"/>
          </svg>
          {rows.map((row, j) => <circle key={row.time} cx={x(row.time) + "%"} cy={y(row.values[i]) + "%"}
            fill={i === 0 ? "var(--surface)" : color} stroke={color}
            strokeWidth={i === 0 ? 2 : 1} r={(i === 0 ? 5 : 3) + (index === j ? 2 : 0)} />)}
        </g>)}
      </svg>
      {rows.map((row, j) => <button type="button" key={row.time} aria-label={row.range}
        style={{left: x(row.time) + "%"}} aria-pressed={index === j} onClick={() => select(j)}
        onPointerEnter={() => select(j)}>{row.time}</button>)}
    </div>
    <div className={styles.readout} aria-live="polite">
      {[off, eligible, empty].map((value, i) => <div key={i}><span>{groups[i]}</span><b>{f(value)} MiB</b></div>)}
    </div>
    <small>가로축은 홈 체류 시간(초), 세로축은 앱과 WebKit의 메모리 합계(MiB)다. 점을 선택하면 해당 구간의 조건별 중앙값(각 5회)이 보인다. 선은 각 구간의 중간 시각을 잇는다.</small>
  </>
}
