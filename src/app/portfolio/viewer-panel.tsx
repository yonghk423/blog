import type {PortableTextBlock} from "next-sanity"
import {redirect} from "next/navigation"
import {PortableBody} from "@/components/portable-body"
import {ProjectOverview} from "@/components/project-overview"
import {viewerFirstChapter, viewerTitle} from "@/lib/projects"
import {sanityFetch} from "@/sanity/lib/live"
import {PORTFOLIO_VIEWER_QUERY} from "@/sanity/queries"
import {CompanyPanel} from "./company-panel"
import {ViewerArticle} from "./viewer-article"
import styles from "./studio.module.css"

type Overview = {tech: string[] | null}
type Viewer = {
  project:
    | (Overview & {
        chapters: {slug: string; title: string}[] | null
        body?: PortableTextBlock[] | null
      })
    | null
  about: Overview | null
}

export async function ViewerPanel({slug}: {slug: string}) {
  if (slug === "overview") redirect(`/portfolio?viewer=${viewerFirstChapter}`)
  const file = slug === viewerFirstChapter ? "image-caching" : slug === "rsbuild-hmr" ? slug : null
  const {data} = await sanityFetch({
    query: PORTFOLIO_VIEWER_QUERY,
    params: {chapter: slug, title: viewerTitle, includeBody: !file},
    stega: false,
  })
  const {project, about} = data as Viewer
  const chapters = (project?.chapters ?? []).map((chapter) =>
    chapter.slug === viewerFirstChapter
      ? {...chapter, title: "대용량 이미지 캐싱 및 네트워크 요청 최적화"}
      : chapter,
  )
  const tech = (about?.tech ?? project?.tech)?.filter((item) => !/^service\s*worker$/i.test(item.trim()))
  const active = chapters.findIndex((chapter) => chapter.slug === slug)
  const body = project?.body ?? []
  if (active < 0 || (!file && !body.length)) {
    return (
      <p role="alert" className={styles.loading}>
        Viewer 글을 찾을 수 없어요.
      </p>
    )
  }
  return (
    <CompanyPanel
      project="viewer"
      active={active}
      chapters={chapters}
      overview={
        <ProjectOverview
          summary="원본 이미지와 AI 분석 결과를 한 화면에서 비교할 수 있는 웹 뷰어를 개발했습니다."
          tech={tech}
        />
      }
      target={file ? "viewer-results" : undefined}
    >
      {file ? (
        <ViewerArticle key={slug} file={file} />
      ) : (
        <div className="project-page__body" key={slug}>
          <PortableBody value={body} />
        </div>
      )}
    </CompanyPanel>
  )
}
