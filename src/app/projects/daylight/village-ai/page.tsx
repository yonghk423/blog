import {readFile} from "node:fs/promises"
import path from "node:path"
import Link from "next/link"
import {marked} from "marked"
import {ProjectSidebar, type ProjectNavItem} from "@/components/project-sidebar"
import {villageAiChapter, villageAiPath, villageChapter, villagePath} from "@/lib/projects"
import {pageMetadata} from "@/lib/seo"
import {sanityFetch} from "@/sanity/lib/live"
import {PROJECTS_NAV_QUERY} from "@/sanity/queries"
import styles from "../village-webview/article.module.css"
import layout from "./comparison.module.css"
import {ModelComparison} from "./model-comparison"

export const metadata = pageMetadata({
  title: villageAiChapter.title,
  description: "Daylight Village의 Supabase 대화 조회와 번역 캐시를 개선하고, 대화 이력이 없는 첫 인사에만 경량 모델을 적용했다. OpenAI API 32건과 로컬 DB 조회 9만 건을 비교했다.",
  path: villageAiPath,
  type: "article",
})

// Only render Markdown maintained in this repository.
function ArticleText({source}: {source: string}) {
  const html = marked.parse(source, {async: false})
    .replace(/<h2>(\d+)\. /g, '<h2 id="section-$1">$1. ')
    .replace('<h3>측정 자료</h3>', '<h3 id="data">측정 자료</h3>')
    .replaceAll('<a href="data/', '<a download href="' + villageAiPath + '/data/')
    .replaceAll('<table>', '<div class="' + styles.scroll + '" tabindex="0" role="region" aria-label="비교표"><table>')
    .replaceAll('</table>', '</table></div>')
  return <div dangerouslySetInnerHTML={{__html: html}} />
}

export default async function VillageAiArticle() {
  const [source, {data}] = await Promise.all([
    readFile(path.join(process.cwd(), "docs/daylight/village-ai/article.md"), "utf8"),
    sanityFetch({query: PROJECTS_NAV_QUERY}),
  ])
  const [intro, body] = source.replace(/^# .*\n/, "").split("<!-- comparison -->")
  const [project, cost, size] = villageAiChapter.title.split(/ \| | · /)
  const sections = Array.from(body.matchAll(/^## (\d+)\. (.+)$/gm))
  return (
    <main className="about" id="top">
      <ProjectSidebar projects={(data as ProjectNavItem[] | null) ?? []} activeSlug="daylight" activeChapter={villageAiChapter.slug} />
      <div className="about-content">
        <article className={`project-page ${styles.article}`}>
          <p className="project-page__back"><Link href="/about">← About</Link>　/　Daylight</p>
          <h1 className={`project-page__title ${layout.title}`}>
            <span>{project}</span> <span>|</span> <span>{cost}</span> <span>·</span> <span>{size}</span>
          </h1>
          <div className={`project-page__body ${styles.body} ${layout.text}`}>
            <ArticleText source={intro} />
            <ModelComparison />
            <nav className={styles.contents} aria-label="글 목차">
              {sections.map(([, number, title]) => (
                <a key={number} href={`#section-${number}`}>{number}. {title}</a>
              ))}
              <a href="#data">측정 자료 ↓</a>
            </nav>
            <ArticleText source={body} />
            <nav className={styles.contents} aria-label="관련 글">
              <Link href={villagePath}>함께 읽기 · {villageChapter.title}</Link>
              <a href="#top">글 처음으로 ↑</a>
            </nav>
          </div>
        </article>
      </div>
    </main>
  )
}
