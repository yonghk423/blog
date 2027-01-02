"use client"

import Image from "next/image"
import Link from "next/link"
import {useSearchParams} from "next/navigation"
import {useEffect, useRef, useState, type ReactNode} from "react"
import {usePanelNavigation} from "./company-navigation"
import {hasPanel, selectedPanel} from "./panel-selection"
import {covers, sections, type CoverId} from "./prints"
import {formatValue, monitorRows} from "./project-cover"
import {stories} from "./project-stories"
import type {Project} from "./catalog"
import {Agent} from "./agent"
import styles from "./studio.module.css"

const number = (i: number) => String(i).padStart(2, "0")

function Cover({project: {id, title}, large = false}: {project: Project; large?: boolean}) {
  const image = covers[id]
  return (
    <span className={styles.preview} data-cover={id} data-large={large}>
      {image ? (
        <Image
          fill
          src={image}
          alt={title + " 화면"}
          sizes={large ? "90vw" : "(max-width: 799px) 95vw, 50vw"}
          loading="eager"
          fetchPriority="high"
        />
      ) : (
        <span className={styles.viewer} role="img" aria-label="ClariPlatform Viewer 의료 영상 비교 화면" />
      )}
    </span>
  )
}

function Result({row}: {row: ReturnType<typeof monitorRows>[number]}) {
  const {
    label,
    headline,
    story: {chart, flow, result},
  } = row
  if (!chart)
    return (
      <div className={styles.workflow}>
        <b>{label}</b>
        <span>{result}</span>
        <small>{flow?.join("  →  ")}</small>
      </div>
    )
  const max = Math.max(...chart.values, chart.baselineMax ?? 0)
  return (
    <div className={styles.comparison}>
      <span>
        {label}
        <strong>{headline}</strong>
      </span>
      <span className={styles.graph}>
        {chart.values.map((v, i) => (
          <span key={i}>
            <span>{(chart.labels ?? ["개선 전", "개선 후"])[i]}</span>
            <i aria-hidden data-range={i === 0 && !!chart.baselineMax}>
              <b style={{width: (v / max) * 100 + "%"}} />
            </i>
            <b>
              {i === 0 && chart.baselineMax
                ? v + "–" + formatValue(chart.baselineMax, chart.unit)
                : formatValue(v, chart.unit)}
            </b>
          </span>
        ))}
      </span>
    </div>
  )
}

export function Studio({
  projects,
  children,
  astraEnabled,
}: {
  projects: Project[]
  children: ReactNode
  astraEnabled: boolean
}) {
  const params = useSearchParams()
  const navigate = usePanelNavigation()
  const panel = selectedPanel((key) => params.get(key))?.project
  const current = panel ?? params.get("project")
  const index = Math.max(
    0,
    projects.findIndex((p) => p.id === current),
  )
  const project = projects[index]
  const {id, title} = project
  const [local, setLocal] = useState<"image" | "chapters" | null>(null)
  const [pointed, setPointed] = useState<number | null>(null)
  const [cue, setCue] = useState(0)
  const [three, setThree] = useState(false)
  const display = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const modal = panel ?? local

  useEffect(() => {
    const stage = display.current!
    const tracker = new AbortController()
    const {signal} = tracker
    import("./atelier")
      .then(({mountAtelier}) => {
        if (!signal.aborted) mountAtelier(stage, signal, setThree)
      })
      .catch((error) => {
        console.warn("Using the CSS monitor shells", error)
      })
    return () => tracker.abort()
  }, [])

  useEffect(() => {
    const element = dialog.current!
    if (modal) {
      if (!element.open) element.showModal()
      element.scrollTop = 0
    } else if (element.open) element.close()
  }, [modal])

  function select(next: CoverId, highlight: number | null = null, fromAgent = false) {
    if (!fromAgent) setCue((c) => c + 1)
    setPointed(highlight)
    if (next === id) return
    const url = new URL(location.href)
    url.searchParams.set("project", next)
    window.history.replaceState(null, "", url)
  }

  function cycle(direction: number) {
    select(projects[(index + direction + projects.length) % projects.length].id)
  }

  function close() {
    setLocal(null)
    if (panel) navigate()
  }

  const rows = monitorRows(id)
  const articles = stories[id]

  return (
    <main className={styles.studio}>
      <div ref={display} className={styles.stage} data-three={three}>
        <canvas className={styles.scene} aria-hidden />
        <nav className={styles.projects} aria-label="프로젝트 선택">
          <h1>Portfolio</h1>
          {sections.map(({title: heading, ids}) => (
            <section key={heading}>
              <h2>{heading}</h2>
              {ids.map((key) => (
                <button type="button" key={key} aria-pressed={key === id} onClick={() => select(key)}>
                  {projects.find((p) => p.id === key)!.title}
                </button>
              ))}
            </section>
          ))}
          <select aria-label="프로젝트 선택" value={id} onChange={(e) => select(e.target.value as CoverId)}>
            {sections.map(({title: heading, ids}) => (
              <optgroup key={heading} label={heading}>
                {ids.map((key) => (
                  <option key={key} value={key}>
                    {projects.find((p) => p.id === key)!.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </nav>

        <article className={styles.monitor} data-monitor="main" aria-label={title}>
          <div className={styles.screen}>
            <header className={styles.toolbar}>
              <h2 aria-live="polite">{title}</h2>
              <small>
                {number(index + 1)} / {number(projects.length)}
              </small>
              {[-1, 1].map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-label={d < 0 ? "이전 프로젝트" : "다음 프로젝트"}
                  onClick={() => cycle(d)}
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden
                  >
                    <path d="M3 12h18m-7-7 7 7-7 7" transform={d < 0 ? "rotate(180 12 12)" : undefined} />
                  </svg>
                </button>
              ))}
            </header>
            <div key={id} className={styles.work}>
              <button
                type="button"
                className={styles.cover}
                aria-label={title + " 화면 확대"}
                aria-haspopup="dialog"
                onClick={() => setLocal("image")}
              >
                <Cover project={project} />
              </button>
              {rows.map((row) => (
                <Link
                  key={row.index}
                  className={styles.result}
                  data-pointed={row.index === pointed}
                  href={row.story.href}
                  title={row.story.title}
                  prefetch={false}
                  replace={hasPanel(id)}
                  scroll={!hasPanel(id)}
                >
                  <Result row={row} />
                </Link>
              ))}
            </div>
            <footer className={styles.footer}>
              {hasPanel(id) ? (
                <Link aria-haspopup="dialog" href={articles[0].href} prefetch={false} replace scroll={false}>
                  자세히 보기 <span>↗</span>
                </Link>
              ) : (
                <button type="button" aria-haspopup="dialog" onClick={() => setLocal("chapters")}>
                  자세히 보기 <span>↗</span>
                </button>
              )}
            </footer>
          </div>
        </article>
        <Agent
          project={project}
          projects={projects}
          astraEnabled={astraEnabled}
          onSelect={(next, chapter) => select(next, chapter, true)}
          cue={cue}
        />
      </div>

      <dialog
        ref={dialog}
        className={styles.overlay}
        aria-label={title}
        data-panel={!!panel}
        onCancel={(e) => {
          e.preventDefault()
          close()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        <button className={styles.close} aria-label="닫기" type="button" onClick={close}>
          ×
        </button>
        {panel ? (
          children
        ) : local === "image" ? (
          <button className={styles.zoom} type="button" onClick={close} aria-label="확대 화면 닫기">
            <Cover project={project} large />
          </button>
        ) : local === "chapters" ? (
          <section className={styles.catalog}>
            <h2>{title}</h2>
            <p>{project.description}</p>
            {articles.map(({title: heading, result, href}, i) => (
              <Link key={href} href={href} prefetch={false}>
                <small>{number(i + 1)}</small>
                <span>
                  {heading}
                  <b>{result}</b>
                </span>
                <span>↗</span>
              </Link>
            ))}
            {project.href && (
              <Link href={project.href} prefetch={false}>
                {title} 전체 보기 ↗
              </Link>
            )}
          </section>
        ) : null}
      </dialog>
    </main>
  )
}
