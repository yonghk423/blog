import {renderCloudBuildQuotaChart} from "./cloud-build-quota-chart"
import {renderBuildUsageChart} from "./build-usage-chart"
import {CloudRunCostChart} from "./cloud-run-cost-chart"
import type {Metadata} from "next"
import Link from "next/link"
import {notFound} from "next/navigation"
import type {PortableTextBlock} from "next-sanity"
import {JsonLd} from "@/components/json-ld"
import {PortableBody} from "@/components/portable-body"
import {
  StudySidebar,
  type StudySeriesItem,
} from "@/components/study-sidebar"
import {formatFields, primaryField} from "@/lib/fields"
import {absoluteUrl, pageMetadata, truncateDescription} from "@/lib/seo"
import {seoImageUrl} from "@/lib/seo-image"
import {site} from "@/lib/site"
import {resolveStudySeries} from "@/lib/study-series"
import {sanityFetch} from "@/sanity/lib/live"
import {getEnglishPost} from "@/sanity/lib/post-translations"
import {POST_QUERY, STUDY_SERIES_QUERY} from "@/sanity/queries"

type StudySeo = {
  title: string
  description: string
  noIndex: boolean
  image: Parameters<typeof seoImageUrl>[0] | null
}

type StudyPost = {
  title: string | null
  field: string | string[] | null
  publishedAt: string | null
  body: PortableTextBlock[] | null
  plainText: string | null
  slug: string | null
  seo: StudySeo | null
}

type Props = {
  params: Promise<{slug: string}>
}

function studyDescription(post: StudyPost | null) {
  if (!post) return undefined
  const labels = formatFields(post.field)
  return (
    truncateDescription(post.seo?.description) ||
    truncateDescription(post.plainText) ||
    (post.title ? `${post.title}${labels ? ` · ${labels}` : ""}` : undefined)
  )
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug} = await params
  const [{data}, english] = await Promise.all([
    sanityFetch({query: POST_QUERY, params: {slug}, stega: false}),
    getEnglishPost(slug),
  ])
  const post = data as StudyPost | null

  const metadata = pageMetadata({
    title: post?.seo?.title || post?.title || "Study",
    description: studyDescription(post),
    path: `/studies/${slug}`,
    type: "article",
    publishedTime: post?.publishedAt,
    imageUrl: seoImageUrl(post?.seo?.image),
    noIndex: post?.seo?.noIndex === true,
  })
  if (english && !english.noIndex && post?.seo?.noIndex !== true) {
    metadata.alternates = {canonical: `/studies/${slug}`, languages: {ko: `/studies/${slug}`, en: `/en/studies/${slug}`}}
  }
  return metadata
}

export default async function StudyPage({params}: Props) {
  const {slug} = await params
  const [{data}, english] = await Promise.all([
    sanityFetch({query: POST_QUERY, params: {slug}}),
    getEnglishPost(slug),
  ])
  const post = data as StudyPost | null

  if (!post?.title) notFound()

  const seriesField = primaryField(post.field)
  const seriesResult = seriesField
    ? await sanityFetch({
        query: STUDY_SERIES_QUERY,
        params: {field: seriesField},
      })
    : {data: null}

  const fallbackItem: StudySeriesItem = {
    title: post.title,
    slug: post.slug || slug,
    publishedAt: post.publishedAt,
  }
  const series = resolveStudySeries(
    seriesField,
    (seriesResult.data as StudySeriesItem[] | null) ?? [],
    fallbackItem,
  )
  const isCloudRunCostStudy = slug === "vercel-vs-cloud-run-cost"
  const browserSeriesSlug = "what-happens-when-you-type-a-url"
  const bodyClassName = slug === browserSeriesSlug || series.seriesRootSlug === browserSeriesSlug
    ? "project-page__body project-page__body--large"
    : "project-page__body"

  const description = studyDescription(post) || site.description
  const image = seoImageUrl(post.seo?.image)
  const labels = formatFields(post.field)
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.seo?.title || post.title,
    description,
    datePublished: post.publishedAt || undefined,
    inLanguage: "ko-KR",
    mainEntityOfPage: absoluteUrl(`/studies/${slug}`),
    ...(image ? {image} : {}),
    author: {
      "@type": "Person",
      name: site.name,
      url: absoluteUrl("/about"),
    },
    publisher: {
      "@type": "Person",
      name: site.name,
      url: site.siteUrl,
    },
    about: labels || undefined,
  }

  return (
    <main className="about">
      <JsonLd data={articleJsonLd} />
      <StudySidebar
        seriesTitle={series.seriesTitle}
        seriesHref={series.seriesHref}
        seriesRootSlug={series.seriesRootSlug}
        items={series.items}
        activeSlug={slug}
        activePublishedAt={post.publishedAt}
      />

      <div className="about-content">
        <article className="project-page">
          <p className="project-page__back">
            <Link href="/">← Studies</Link>
          </p>
          <h1 className="project-page__title">{post.title}</h1>
          {isCloudRunCostStudy ? <CloudRunCostChart /> : null}
          {english ? <p><a href={`/en/studies/${slug}`} hrefLang="en">Read in English</a></p> : null}
          {post.body?.length ? (
            <div className={bodyClassName}>
              <PortableBody value={post.body} afterTable={isCloudRunCostStudy ? (table) => renderBuildUsageChart(table) ?? renderCloudBuildQuotaChart(table) : undefined} />
            </div>
          ) : null}
        </article>
      </div>
    </main>
  )
}
