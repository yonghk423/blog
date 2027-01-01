import {readFile} from "node:fs/promises"
import path from "node:path"
import Link from "next/link"
import {marked} from "marked"
import {ProjectSidebar, type ProjectNavItem} from "@/components/project-sidebar"
import {RegressionFlow} from "./ai-regression-testing/regression-flow"
import {WorklistOverview} from "./worklist-overview"
import {
  aiRegressionTestingChapter,
  dicomImportChapter,
  worklistChapter,
  worklistTitle,
  type worklistChapters,
} from "@/lib/projects"
import {sanityFetch} from "@/sanity/lib/live"
import {PROJECTS_NAV_QUERY} from "@/sanity/queries"
import {ImportComparison} from "./dicom-import/import-comparison"
import {MeasurementFigure} from "./measurement-figure"
import {importMetrics, refreshMetrics, type Metric} from "./measurements"
import styles from "./article.module.css"

type WorklistChapter = (typeof worklistChapters)[number]

async function getFigures(chapter: WorklistChapter, source: string): Promise<Record<string, Metric[]>> {
  if (chapter.slug === aiRegressionTestingChapter.slug) return {}
  if (chapter.slug === dicomImportChapter.slug) {
    const m = importMetrics(source)
    return {
      controls: [m.controls, m.progress],
      interval: [m.commits, m.feedback, m.completion],
    }
  }
  const m = await refreshMetrics()
  return {
    transport: [m.main, m.gap],
    slicing: [m.peak, m.elapsed],
    mount: [m.mount, m.open, m.second, m.first],
    selector: [m.selector],
    combined: [m.thumbnails, m.notifications, m.parent],
    click: [m.interaction, m.delay, m.processing],
    firstClick: [m.delay, m.processing, m.interaction].map((metric) => ({
      ...metric,
      name: "1회 " + metric.name,
      values: metric.runs![0],
      runs: undefined,
      note: "첫 번째 녹화 한 쌍에서 측정했어요. 각 지표는 시작점과 종료점이 달라요.",
    })),
  }
}

export async function WorklistBody({chapter}: {chapter: WorklistChapter}) {
  const source = await readFile(path.join(process.cwd(), "docs/worklist", `${chapter.slug}.md`), "utf8")
  // Markers leave static alternatives intact for readers of the Markdown files.
  const parts = source
    .replace(/^# [^\n]+\r?\n/, "")
    .replace(/^\s*- 상태 [\s\S]*?\n---\r?\n/, "")
    .replace(/\]\((images|data)\//g, "](/projects/worklist/$1/")
    .split(/<!-- chart:(\w+) -->[\s\S]*?<!-- \/chart -->/)
  const figures = parts.length > 1 ? await getFigures(chapter, source) : {}
  return (
    <div className={`project-page__body ${styles.body}`}>
      {parts.map((part, i) => {
        if (i % 2 === 0) {
          return <div key={i} dangerouslySetInnerHTML={{__html: marked.parse(part, {async: false})}} />
        }
        if (part === "regression") return <RegressionFlow key={part} />
        if (part === "import" || part === "runs" || part === "resourceGraph") {
          return <ImportComparison key={part} view={part} />
        }
        return <MeasurementFigure key={part} id={part} metrics={figures[part]} />
      })}
    </div>
  )
}

export async function WorklistArticle({chapter}: {chapter: WorklistChapter}) {
  const {data} = await sanityFetch({query: PROJECTS_NAV_QUERY})
  return (
    <main className="about">
      <ProjectSidebar
        projects={(data as ProjectNavItem[] | null) ?? []}
        activeSlug="worklist"
        activeChapter={chapter.slug}
      />
      <div className="about-content">
        <article className={`project-page ${styles.article}`}>
          <p className="project-page__back">
            <Link href="/about">← About</Link> ·{" "}
            <Link href={`/portfolio?worklist=${chapter.slug}`}>{worklistTitle}</Link>
            {chapter.slug === worklistChapter.slug && (
              <>
                {" "}
                · <a href="#click">클릭 응답 측정 결과 ↓</a>
              </>
            )}
            {chapter.slug === aiRegressionTestingChapter.slug && (
              <>
                {" "}
                · <a href="#regression">차단 검증 ↓</a>
              </>
            )}
          </p>
          <aside className={styles.overview} aria-label={worklistTitle}>
            <WorklistOverview />
          </aside>
          <h1 className="project-page__title">{chapter.title}</h1>
          <WorklistBody chapter={chapter} />
        </article>
      </div>
    </main>
  )
}
