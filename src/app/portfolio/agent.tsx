"use client"

import {useEffect, useRef, useState, type FormEvent} from "react"
import Link from "next/link"
import {answerQuestion, type Answer} from "./guide"
import {formatValue, monitorRows} from "./project-cover"
import {stories} from "./project-stories"
import type {CoverId} from "./prints"
import type {Project} from "./catalog"
import {hasPanel} from "./panel-selection"
import styles from "./agent.module.css"

type Props = {
  project: Project
  projects: Project[]
  astraEnabled: boolean
  onSelect: (id: CoverId, chapter?: number) => void
  cue: number
}

type Reply = Answer & {question: string; local: boolean}

async function queryAstra(
  question: string,
  project: CoverId,
  last: Reply | undefined,
  signal: AbortSignal,
): Promise<Answer | null> {
  const previous = last && {question: last.question, answer: last.text}
  const result = await fetch("/api/portfolio", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
    body: JSON.stringify({question, project, previous}),
  })
  return result.ok ? result.json() : null
}

function Face() {
  return (
    <svg viewBox="0 0 260 100" className={styles.face} aria-hidden="true">
      <g className={styles.gaze} fill="currentColor">
        {[72, 188].map((x) => (
          <g key={x} className={styles.eye}>
            <rect x={x - 10} y="13" width="20" height="49" rx="10" />
          </g>
        ))}
        <g className={styles.dots}>
          {[94, 130, 166].map((x) => (
            <circle key={x} cx={x} cy="51" r="9" />
          ))}
        </g>
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          <path className={styles.smile} d="M112 72 Q130 87 148 72" strokeWidth="5" />
          <path className={styles.cheeks} d="M39 79l6-7m3 7 6-7m152 7 6-7m3 7 6-7" strokeWidth="2.8" />
        </g>
      </g>
      <text className={styles.sleep} x="208" y="28" fill="currentColor" fontSize="18">
        Zzz
      </text>
    </svg>
  )
}

function Summary({project}: {project: Project}) {
  const [first, second] = monitorRows(project.id)
  const {label, story} = project.id === "worklist" ? second : first
  const chart = story.chart
  return (
    <div className={styles.summary}>
      <span>{label}</span>
      {chart ? (
        <strong data-compact={chart.values.some((value) => value >= 100000)}>
          {formatValue(chart.values[0], chart.unit)} → <b>{formatValue(chart.values[1], chart.unit)}</b>
        </strong>
      ) : (
        <b>{story.flow?.join(" → ")}</b>
      )}
    </div>
  )
}

export function Agent({project, projects, onSelect, cue, astraEnabled}: Props) {
  const [power, setPower] = useState(true)
  const [phase, setPhase] = useState<"boot" | "ready" | "thinking" | "speaking">("boot")
  const [idle, setIdle] = useState(false)
  const [focused, setFocused] = useState(false)
  const [message, setMessage] = useState("")
  const [response, setResponse] = useState<Reply>()
  const [lastCue, setLastCue] = useState(0)
  const [introducing, setIntroducing] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const id = project.id

  if (lastCue !== cue) {
    setLastCue(cue)
    setIntroducing(true)
    setResponse(undefined)
    setPhase("ready")
  }

  useEffect(() => {
    if (!power) return
    let timeout: number
    let activity = performance.now()
    const wake = () => {
      activity = performance.now()
      setIdle(false)
    }
    const check = () => {
      const delay = 45000 - (performance.now() - activity)
      if (delay <= 0) setIdle(true)
      timeout = window.setTimeout(check, delay > 0 ? delay : 45000)
    }
    const controller = new AbortController()
    for (const event of ["keydown", "pointermove", "pointerdown", "scroll", "focusin"]) {
      window.addEventListener(event, wake, {passive: true, signal: controller.signal})
    }
    check()
    return () => {
      clearTimeout(timeout)
      controller.abort()
    }
  }, [power])

  useEffect(() => {
    if (!introducing) return
    const timer = window.setTimeout(() => setIntroducing(false), 1750)
    return () => clearTimeout(timer)
  }, [introducing, cue])

  useEffect(() => {
    // A late answer must never undo a manual project selection or wake a powered-off CRT.
    return () => pending.current?.abort()
  }, [cue, power])

  useEffect(() => {
    if (!power || phase === "ready" || phase === "thinking") return
    const timer = window.setTimeout(() => setPhase("ready"), phase === "boot" ? 1550 : 2250)
    return () => clearTimeout(timer)
  }, [power, phase])

  async function ask(e: FormEvent) {
    e.preventDefault()
    const question = message.trim()
    if (!question || phase === "thinking" || !power) return
    const controller = new AbortController()
    pending.current = controller
    setPhase("thinking")
    setMessage("")
    input.current?.blur()

    const [answer] = await Promise.all([
      astraEnabled ? queryAstra(question, id, response, controller.signal).catch(() => null) : null,
      new Promise((resolve) => window.setTimeout(resolve, 580)),
    ])
    if (controller.signal.aborted) return
    pending.current = null
    const next = answer ?? answerQuestion(question, project, projects, response)
    setPhase("speaking")
    setResponse({...next, question, local: !answer})
    if (next.id) onSelect(next.id, next.chapter)
  }

  const mode = !power
    ? "off"
    : idle
      ? "sleep"
      : phase !== "ready"
        ? phase
        : focused
          ? "listen"
          : introducing
            ? "introduce"
            : "idle"
  const story =
    response?.id === id && response.chapter !== undefined ? stories[id][response.chapter] : undefined
  const local = !astraEnabled || (phase !== "thinking" && response?.local)
  return (
    <aside className={styles.crt} data-monitor="agent" data-mode={mode} aria-label="포트폴리오 AI Agent Sheep">
      <div className={styles.glass}>
        {power && (
          <div className={styles.pixels}>
            <h2 data-local={local}>
              Sheep <i />
              {local && <small>로컬 검색</small>}
            </h2>
            <Face />
            <div role="status" className={styles.reply} aria-live="polite">
              {mode === "sleep" ? (
                "잠시 쉬고 있어요…"
              ) : mode === "boot" ? (
                "안녕하세요!"
              ) : phase === "thinking" ? (
                "관련 작업을 찾고 있어요…"
              ) : focused && astraEnabled ? (
                "질문과 직전 대화를 OpenAI에 보내요. 개인 정보는 빼주세요."
              ) : response ? (
                <div key={response.text} className={styles.answer}>
                  {response.text}{" "}
                  {story && (
                    <Link href={story.href} prefetch={false} scroll={!hasPanel(id)} replace={hasPanel(id)}>
                      관련 글 ↗
                    </Link>
                  )}
                </div>
              ) : (
                <Summary project={project} />
              )}
            </div>
            <form onSubmit={ask} className={styles.ask}>
              <input
                ref={input}
                name="question"
                aria-label="프로젝트 질문"
                maxLength={240}
                placeholder="질문을 입력하세요"
                autoComplete="off"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <button
                type="submit"
                aria-label="질문 보내기"
                disabled={phase === "thinking"}
                onClick={(e) => {
                  if (!message.trim()) {
                    e.preventDefault()
                    input.current?.focus()
                  }
                }}
              >
                <svg
                  viewBox="0 0 20 20"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden
                >
                  <path d="M10 17V3M3 10l7-7 7 7" />
                </svg>
              </button>
            </form>
          </div>
        )}
      </div>
      <b className={styles.badge}>AI Agent</b>
      <span className={styles.light} />
      <button
        type="button"
        aria-pressed={power}
        className={styles.power}
        aria-label={"에이전트 전원 " + (power ? "끄기" : "켜기")}
        onClick={() => {
          setPower(!power)
          setPhase("boot")
          setFocused(false)
          setIdle(false)
          setResponse(undefined)
          setMessage("")
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M10 2v8M6 5a7 7 0 1 0 8 0" />
        </svg>
      </button>
    </aside>
  )
}
