"use client"

import {useState} from "react"
import styles from "./regression-flow.module.css"

const scenarios = {
  all: {label: "전체 흐름", detail: ""},
  local: {
    label: "로컬 실패",
    detail: "push할 커밋이 검사를 통과하지 못해 원격 저장소에 브랜치가 생성되지 않았다.",
  },
  ci: {label: "CI 실패", detail: "PR의 필수 검사인 AI regression이 실패해 병합 상태가 BLOCKED로 바뀌었다."},
}

type Scenario = keyof typeof scenarios

const symbols = {
  commit: "M2 12h5m10 0h5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z",
  terminal: "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM7 9l3 3-3 3m6 0h4",
  workflow: "M3 3h7v7H3zM14 14h7v7h-7zM6.5 10v4.5q0 3 3 3H14",
  pass: "m5 12 5 5 9-10",
  stop: "M8 2h8l6 6v8l-6 6H8l-6-6V8ZM9 9l6 6m0-6-6 6",
}

function Icon({name}: {name: keyof typeof symbols}) {
  return (
    <svg
      aria-hidden
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={symbols[name]} />
    </svg>
  )
}

function Failure({label}: {label: string}) {
  return (
    <div className={styles.failure}>
      <span className={styles.branch}>실패</span>
      <strong>
        <Icon name="stop" />
        {label}
      </strong>
    </div>
  )
}

export function RegressionFlow() {
  const [scenario, setScenario] = useState<Scenario>("all")
  return (
    <figure className={styles.flow} aria-labelledby="regression-flow-title" data-scenario={scenario}>
      <figcaption className={styles.caption}>
        <strong id="regression-flow-title">AI 회귀 테스트 흐름</strong>
        <div className={styles.controls} role="group" aria-label="검사 결과별 경로">
          {(Object.keys(scenarios) as Scenario[]).map((key) => (
            <button type="button" key={key} onClick={() => setScenario(key)} aria-pressed={scenario === key}>
              {scenarios[key].label}
            </button>
          ))}
        </div>
      </figcaption>
      <div className={styles.diagram}>
        <div className={styles.endpoint}>
          <Icon name="commit" />
          코드 커밋
        </div>
        <div className={styles.arrow} aria-hidden />
        <div className={styles.stage}>
          <div className={styles.check}>
            <strong>
              <Icon name="terminal" />
              로컬 pre-push
            </strong>
            <span>타입 검사 · 회귀 테스트</span>
          </div>
          <Failure label="push 차단" />
        </div>
        <div className={styles.arrow}>
          <b>통과</b>
          <span>push 후 PR 생성</span>
        </div>
        <div className={styles.stage}>
          <div className={styles.check}>
            <strong>
              <Icon name="workflow" />
              GitHub Actions
            </strong>
            <span>타입 검사 · 회귀 테스트 · 빌드</span>
          </div>
          <Failure label="PR 병합 차단" />
        </div>
        <div className={styles.arrow}>
          <b>통과</b>
        </div>
        <div className={styles.endpoint}>
          <Icon name="pass" />
          병합 가능
        </div>
      </div>
      <div className={styles.detail} role="status">
        {scenarios[scenario].detail}
      </div>
    </figure>
  )
}
