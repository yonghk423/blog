import {readFile} from "node:fs/promises"
import path from "node:path"
import Link from "next/link"
import {marked} from "marked"
import {ProjectSidebar, type ProjectNavItem} from "@/components/project-sidebar"
import {worklistChapter} from "@/lib/projects"
import {pageMetadata} from "@/lib/seo"
import {sanityFetch} from "@/sanity/lib/live"
import {PROJECTS_NAV_QUERY} from "@/sanity/queries"
import styles from "./article.module.css"

export const metadata = pageMetadata({
  title: worklistChapter.title,
  description: "시리즈 31,850건을 누적하며 WorkList의 입력 지연과 React 렌더링 비용을 추적한 과정입니다.",
  path: `/projects/worklist/${worklistChapter.slug}`,
  type: "article",
})

export default async function WorklistPerformance() {
  const [source, {data}] = await Promise.all([
    readFile(path.join(process.cwd(), "docs/worklist/automatic-refresh-inp.md"), "utf8"),
    sanityFetch({query: PROJECTS_NAV_QUERY}),
  ])
  // Only the repository-owned article is rendered here. Strip its editorial header.
  const markdown = source.replace(/^[\s\S]*?\n---\r?\n/, "")
    .replace(/\]\((images|data)\//g, "](/projects/worklist/$1/")
  const html = await marked.parse(markdown)
  return (
    <main className="about">
      <ProjectSidebar projects={(data as ProjectNavItem[] | null) ?? []}
        activeSlug="worklist" activeChapter={worklistChapter.slug} />
      <div className="about-content">
        <article className="project-page">
          <p className="project-page__back"><Link href="/about">← About</Link></p>
          <h1 className="project-page__title">{worklistChapter.title}</h1>
          <div className={`project-page__body ${styles.body}`} dangerouslySetInnerHTML={{__html: html}} />
        </article>
      </div>
    </main>
  )
}
