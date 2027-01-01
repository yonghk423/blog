"use client"

import {useLayoutEffect, useRef, useTransition, type ReactNode} from "react"
import {viewerTitle, worklistTitle} from "@/lib/projects"
import {usePanelNavigation} from "./company-navigation"
import type {PanelId} from "./panel-selection"
import {automations, isAutomation} from "./automations"
import styles from "./company-panel.module.css"

type Props = {
  project: PanelId
  chapters: readonly {slug: string; title: string}[]
  active: number
  overview: ReactNode
  target?: string
  children: ReactNode
}

export function CompanyPanel({project, chapters, active, overview, target, children}: Props) {
  const panel = useRef<HTMLElement>(null)
  const navigate = usePanelNavigation()
  const [pending, startTransition] = useTransition()
  const automation = isAutomation(project) ? automations[project] : null
  const title = automation?.title ?? (project === "viewer" ? viewerTitle : worklistTitle)
  const chapter = chapters[active]
  const next = chapters[active + 1]

  function onSelect(slug: string) {
    startTransition(() => navigate({project, slug}))
  }

  function toTop() {
    panel.current?.scrollTo(0, 0)
  }

  useLayoutEffect(toTop, [chapter.slug])

  return (
    <section ref={panel} className={styles.panel} aria-label={title} tabIndex={0}>
      <header className={styles.heading}>
        <div>
          <span className={styles.category}>{automation ? "AI 업무 자동화" : "회사 프로젝트"}</span>
          <h2>{title}</h2>
        </div>
        {overview}
      </header>
      <div className={styles.content}>
        <nav className={styles.topics} aria-label={title + " 글 목록"}>
          {chapters.map(({slug, title}, index) => (
            <button
              type="button"
              key={slug}
              aria-pressed={active === index}
              onClick={() => (active === index ? toTop() : onSelect(slug))}
            >
              <small>{String(index + 1).padStart(2, "0")}</small>
              <span>{title}</span>
              <span aria-hidden>→</span>
            </button>
          ))}
        </nav>
        <article className={styles.detail} aria-labelledby="company-article-title" aria-busy={pending}>
          <div className={styles.tools}>
            <button type="button" onClick={toTop}>
              ↑ 글 목록
            </button>
            {pending ? (
              <span role="status">본문을 불러오는 중…</span>
            ) : (
              target && (
                <button
                  type="button"
                  onClick={() => panel.current?.querySelector(`#${target}`)?.scrollIntoView()}
                >
                  {target === "workflow" ? "작업 흐름" : target === "regression" ? "차단 검증" : "측정 결과"}{" "}
                  ↓
                </button>
              )
            )}
          </div>
          <h3 id="company-article-title" className={styles.title}>
            {chapter.title}
          </h3>
          {children}
          <footer className={styles.foot}>
            {next ? (
              <button type="button" onClick={() => onSelect(next.slug)}>
                <small>다음 글</small>
                <span>
                  {next.title} <span aria-hidden>→</span>
                </span>
              </button>
            ) : (
              <button type="button" onClick={toTop}>
                ↑ 글 목록으로 돌아가기
              </button>
            )}
          </footer>
        </article>
      </div>
    </section>
  )
}
