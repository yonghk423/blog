import {readFile} from "node:fs/promises"
import path from "node:path"
import Link from "next/link"
import {marked} from "marked"
import {ProjectSidebar, type ProjectNavItem} from "@/components/project-sidebar"
import type {worklistChapters} from "@/lib/projects"
import {sanityFetch} from "@/sanity/lib/live"
import {PROJECTS_NAV_QUERY} from "@/sanity/queries"
import {ImportComparison} from "./dicom-import/import-comparison"
import styles from "./article.module.css"

type WorklistChapter = (typeof worklistChapters)[number]

export async function WorklistArticle({chapter}: {chapter: WorklistChapter}) {
  const [source, {data}] = await Promise.all([
    readFile(path.join(process.cwd(), "docs/worklist", `${chapter.slug}.md`), "utf8"),
    sanityFetch({query: PROJECTS_NAV_QUERY}),
  ])
  // Only repository-owned articles are rendered. The page supplies the heading.
  const markdown = source
    .replace(/^# [^\n]+\r?\n/, "")
    .replace(/^\s*- 상태 [\s\S]*?\n---\r?\n/, "")
    .replace(/\]\((images|data)\//g, "](/projects/worklist/$1/")
  const [intro, body] = markdown.split(/<!-- chart:import -->\s*<!-- \/chart -->/)
  return (
    <main className="about">
      <ProjectSidebar projects={(data as ProjectNavItem[] | null) ?? []}
        activeSlug="worklist" activeChapter={chapter.slug} />
      <div className="about-content">
        <article className={`project-page ${styles.article}`}>
          <p className="project-page__back"><Link href="/about">← About</Link></p>
          <h1 className="project-page__title">{chapter.title}</h1>
          <div className={`project-page__body ${styles.body}`}>
            <div dangerouslySetInnerHTML={{__html: await marked.parse(intro)}} />
            {body && (
              <>
                <ImportComparison />
                <div dangerouslySetInnerHTML={{__html: await marked.parse(body)}} />
              </>
            )}
          </div>
        </article>
      </div>
    </main>
  )
}
