import type {Metadata} from "next"
import Link from "next/link"
import {notFound, redirect} from "next/navigation"
import {aiRegressionTestingChapter, worklistChapter, projectHasIndexPage} from "@/lib/projects"
import {pageMetadata, truncateDescription} from "@/lib/seo"
import {seoImageUrl} from "@/lib/seo-image"
import {stegaClean, type PortableTextBlock} from "next-sanity"
import {PortableBody} from "@/components/portable-body"
import {
  ProjectSidebar,
  type ProjectNavItem,
} from "@/components/project-sidebar"
import {sanityFetch} from "@/sanity/lib/live"
import {PROJECT_CHAPTER_QUERY, PROJECTS_NAV_QUERY} from "@/sanity/queries"

type ChapterSeo = {
  title: string
  description: string
  noIndex: boolean
  image: Parameters<typeof seoImageUrl>[0] | null
}

type ChapterData = {
  _id: string
  title: string | null
  slug: string | null
  chapter: {
    _key: string
    title: string | null
    slug: string | null
    externalUrl?: string | null
    body: PortableTextBlock[] | null
    plainText: string | null
    seo: ChapterSeo | null
  } | null
}

type Props = {
  params: Promise<{slug: string; chapter: string}>
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug, chapter: chapterSlug} = await params
  if (slug === "worklist" && chapterSlug !== aiRegressionTestingChapter.slug) {
    redirect(`/projects/worklist/${worklistChapter.slug}`)
  }
  const {data} = await sanityFetch({
    query: PROJECT_CHAPTER_QUERY,
    params: {slug, chapter: chapterSlug},
    stega: false,
  })
  const project = data as ChapterData | null
  const chapter = project?.chapter
  const description =
    truncateDescription(chapter?.seo?.description) ||
    truncateDescription(chapter?.plainText) ||
    (chapter?.title
      ? `${chapter.title}${project?.title ? ` · ${project.title}` : ""}`
      : undefined)

  return pageMetadata({
    title: chapter?.seo?.title || chapter?.title || project?.title || "Project",
    description,
    path: `/projects/${slug}/${chapterSlug}`,
    type: "article",
    imageUrl: seoImageUrl(chapter?.seo?.image),
    noIndex: chapter?.seo?.noIndex === true,
  })
}

export default async function ProjectChapterPage({params}: Props) {
  const {slug, chapter: chapterSlug} = await params
  if (slug === "worklist" && chapterSlug !== aiRegressionTestingChapter.slug) {
    redirect(`/projects/worklist/${worklistChapter.slug}`)
  }
  const [{data}, {data: nav}] = await Promise.all([
    sanityFetch({
      query: PROJECT_CHAPTER_QUERY,
      params: {slug, chapter: chapterSlug},
    }),
    sanityFetch({query: PROJECTS_NAV_QUERY}),
  ])
  const project = data as ChapterData | null
  const chapter = project?.chapter
  const projects =
    (nav as ProjectNavItem[] | null)?.filter((item) => item.slug && item.title) ?? []

  if (!project?.title || !chapter?.title) notFound()

  const externalUrl = stegaClean(chapter.externalUrl)
  if (externalUrl) {
    redirect(externalUrl)
  }

  return (
    <main className="about">
      <ProjectSidebar
        projects={projects}
        activeSlug={slug}
        activeChapter={chapter.slug || chapterSlug}
      />

      <div className="about-content">
        <article className="project-page">
          <p className="project-page__back">
            {projectHasIndexPage(slug) ? (
              <Link href={`/projects/${slug}`}>← {project.title}</Link>
            ) : (
              <Link href="/about">← About</Link>
            )}
          </p>
          <h1 className="project-page__title">{chapter.title}</h1>
          {chapter.body?.length ? (
            <div className="project-page__body">
              <PortableBody value={chapter.body} />
            </div>
          ) : null}
        </article>
      </div>
    </main>
  )
}
