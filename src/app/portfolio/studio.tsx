"use client"

import Link from "next/link"
import {useSearchParams} from "next/navigation"
import {useEffect, useRef, useState, type ReactNode} from "react"
import {viewerFirstChapter, viewerTitle, worklistChapters} from "@/lib/projects"
import {usePanelNavigation} from "./company-navigation"
import {firstChapter, hasPanel, selectedPanel} from "./panel-selection"
import type {AtelierState} from "./atelier"
import {artwork, height, previews, prints, sections, width, type CoverId, type PrintId} from "./prints"
import {ComparisonBars} from "../projects/worklist/measurement-figure"
import {stories} from "./project-stories"
import styles from "./studio.module.css"

export type Project = {
  id: PrintId
  title: string
  href?: string
  description?: string
}

function Cover({item}: {item: Project}) {
  const preview = previews[item.id]
  const {paper: cover} = preview
  return (
    <span className={`${styles.paper} ${styles.cover}`} aria-hidden>
      <b>{item.title}</b>
      <span
        className={styles.preview}
        style={{top: (49 / cover.h) * 100 + "%", bottom: (13 / cover.h) * 100 + "%"}}
      >
        {"image" in preview ? (
          <span style={{background: `url(${preview.image.src}) center / contain no-repeat`}} />
        ) : (
          <span
            style={{
              backgroundImage: `url(${artwork})`,
              backgroundSize: `${(100 * width) / preview.w}% ${(100 * height) / preview.h}%`,
              backgroundPosition: `${(100 * preview.x) / (width - preview.w)}% ${(100 * preview.y) / (height - preview.h)}%`,
              transform: `rotate(${-preview.angle}deg) scale(${preview.angle ? 1.14 : 1})`,
            }}
          />
        )}
      </span>
      {cover.clips.map(([x]) => (
        <i key={x} style={{left: (x / cover.w) * 100 + "%", top: 0}} />
      ))}
    </span>
  )
}

function ProjectStories({id}: {id: CoverId}) {
  const panel = hasPanel(id)
  return (
    <div className={styles.stories}>
      {stories[id].map(({title, result, href, chart, checks, regression, flow}, index) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          scroll={!panel}
          replace={panel}
          aria-haspopup={panel ? "dialog" : undefined}
          data-regression={regression}
        >
          <span className={styles.number} aria-hidden>
            {String(index + 1).padStart(2, "0")}
          </span>
          <h4>{title}</h4>
          <strong className={styles.result}>{result}</strong>
          {chart && <ComparisonBars compact metric={{labels: ["개선 전", "개선 후"], ...chart}} />}
          {flow && (
            <div className={styles.flow}>
              {flow.map((step) => (
                <span key={step}>{step}</span>
              ))}
            </div>
          )}
          {checks && (
            <div className={styles.checks}>
              {checks.map(([check, block]) => (
                <div key={check}>
                  <span>{check} 실패</span>
                  <span aria-hidden />
                  <b>{block}</b>
                </div>
              ))}
            </div>
          )}
          <span className={styles.details}>
            자세히 보기
            <svg
              aria-hidden
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            >
              <path d="M2.5 13.5 13 3M4 3h9v9" />
            </svg>
          </span>
        </Link>
      ))}
    </div>
  )
}

export function Studio({projects, children}: {projects: Project[]; children: ReactNode}) {
  const navigate = usePanelNavigation()
  const canvas = useRef<HTMLCanvasElement>(null)
  const board = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const studio = useRef<AtelierState>({selected: null, hovered: null})
  const repaint = useRef<(() => void) | undefined>(undefined)
  const [localSelection, setLocalSelection] = useState<Project | "list" | null>(null)
  const params = useSearchParams()
  const panel = selectedPanel((key) => params.get(key))?.project
  const selected = panel ? projects.find(({id}) => id === panel)! : localSelection
  const [three, setThree] = useState(false)

  // WebGL draws both the title and the image into a single texture.
  const coverKey = projects
    .map(({id, title}) => {
      const preview = previews[id]
      return [id, title, "image" in preview ? preview.image.src : artwork].join(":")
    })
    .join("|")

  useEffect(() => {
    const target = canvas.current!
    const tracker = new AbortController()
    const {signal} = tracker
    const fallBack = () => {
      tracker.abort()
      repaint.current = undefined
      setThree(false)
    }
    target.addEventListener("webglcontextlost", fallBack, {signal})
    const container = board.current!
    import("./atelier")
      .then(async ({mountAtelier}) => {
        if (signal.aborted) return
        const wake = await mountAtelier(target, container, studio.current, signal)
        if (!wake || signal.aborted) return
        repaint.current = wake
        setThree(true)
      })
      .catch((error) => {
        if (signal.aborted) return
        console.warn("Opening the portfolio without WebGL.", error)
        fallBack()
      })
    return () => {
      repaint.current = undefined
      tracker.abort()
    }
  }, [coverKey])

  function hover(id: PrintId | null) {
    studio.current.hovered = id
    repaint.current?.()
  }

  // The enclosing layout keeps the 3D studio mounted while the article changes.
  useEffect(() => {
    const modal = dialog.current!
    studio.current.selected = selected && selected !== "list" ? selected.id : null
    studio.current.hovered = null
    repaint.current?.()
    if (!selected) {
      modal.close()
      return
    }
    if (!modal.open) modal.showModal()
    modal.scrollTo(0, 0)
  }, [selected])

  function show(next: typeof selected) {
    if (next && next !== "list" && hasPanel(next.id)) {
      navigate({project: next.id, slug: firstChapter(next.id)})
    } else {
      setLocalSelection(next)
      if (panel) navigate()
    }
  }

  const project = selected === "list" ? null : selected
  const sheet = project && prints[project.id]
  return (
    <main className={styles.studio} data-three={three}>
      <h1 className="sr-only">김용희의 포트폴리오</h1>
      <div className={styles.board} ref={board}>
        {sections.map(({title, ids}, index) => (
          <section key={title} className={styles.row} aria-labelledby={`portfolio-row-${index}`}>
            <h2 id={`portfolio-row-${index}`} className={styles.label}>
              {title}
            </h2>
            <div className={styles.projects}>
              {ids.map((id) => {
                const item = projects.find((project) => project.id === id)!
                return (
                  <article className={styles.projectRow} key={id} aria-label={item.title}>
                    <h3 className={styles.poster}>
                      <button
                        className={styles.print}
                        type="button"
                        data-print={id}
                        data-title={item.title}
                        style={previews[id].paper.position}
                        aria-label={item.title + " 확대"}
                        aria-haspopup="dialog"
                        onClick={() => show(item)}
                        onPointerEnter={(event) => {
                          if (event.pointerType !== "touch") hover(id)
                        }}
                        onPointerLeave={() => hover(null)}
                        onFocus={(event) => {
                          if (event.target.matches(":focus-visible")) hover(id)
                        }}
                        onBlur={() => hover(null)}
                      >
                        <Cover item={item} />
                      </button>
                    </h3>
                    <ProjectStories id={id} />
                  </article>
                )
              })}
            </div>
          </section>
        ))}
      </div>
      <canvas className={styles.canvas} ref={canvas} aria-hidden />
      <button
        type="button"
        className={styles.menu}
        aria-label="작업 목록"
        onClick={() => show("list")}
        aria-haspopup="dialog"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" stroke="currentColor" fill="none" aria-hidden>
          <path d="M1 1h5v5H1zM10 1h5v5h-5zM1 10h5v5H1zM10 10h5v5h-5z" />
        </svg>
        <span>작업 목록</span>
      </button>
      <dialog
        ref={dialog}
        className={styles.overlay}
        aria-label={project?.title ?? "작업 목록"}
        data-list={selected === "list"}
        data-panel={Boolean(panel)}
        onClose={() => show(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close()
        }}
      >
        <button
          className={styles.close}
          type="button"
          aria-label="닫기"
          onClick={() => dialog.current?.close()}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        {selected === "list" && (
          <section className={styles.catalog}>
            <h2>작업 목록</h2>
            {projects.map((item) => (
              <button key={item.id} type="button" onClick={() => show(item)}>
                <strong>{item.title}</strong>
                {item.description && <span>{item.description}</span>}
              </button>
            ))}
          </section>
        )}
        {panel
          ? children
          : project &&
            sheet && (
              <>
                {!three && (
                  <div
                    className={styles.zoom}
                    style={{
                      aspectRatio: sheet.position.aspectRatio,
                      width: `min(88vw, ${(70 * sheet.w) / sheet.h}dvh)`,
                    }}
                  >
                    <Cover item={project} />
                  </div>
                )}
                {project.href && (
                  <div className={styles.actions}>
                    <Link href={project.href} prefetch={false} aria-label={project.title + " 자세히 보기"}>
                      자세히 보기 <span aria-hidden>↗</span>
                    </Link>
                  </div>
                )}
                <span className="sr-only" aria-live="polite">
                  {project.title} {project.description}
                </span>
              </>
            )}
      </dialog>
      <noscript>
        <div className={styles.catalog}>
          {worklistChapters.map(({slug, title}) => (
            <a key={slug} href={`/projects/worklist/${slug}`}>
              {title}
            </a>
          ))}
          <a href={`/projects/viewer/${viewerFirstChapter}`}>{viewerTitle}</a>
          {projects.map(({id, title, href}) =>
            id === "worklist" || id === "viewer" ? null : href ? (
              <a key={id} href={href}>
                {title}
              </a>
            ) : (
              <span key={id}>{title}</span>
            ),
          )}
        </div>
      </noscript>
    </main>
  )
}
