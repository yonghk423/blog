import { DaylightBanner } from "@/components/daylight-banner"
import type {Metadata} from "next"
import Link from "next/link"
import {StudiesHero} from "@/components/studies-hero"
import {StudiesList} from "@/components/studies-list"
import {getT} from "@/i18n/server"
import {normalizeFields} from "@/lib/fields"
import {pageMetadata} from "@/lib/seo"
import {studiesByYear, studyYear} from "@/lib/site"
import {matchesStudyCollection, studyCollections} from "@/lib/study-collections"
import {listEnglishPosts} from "@/sanity/lib/post-translations"

export async function generateMetadata(): Promise<Metadata> {
  const {t} = await getT("common", {lng: "en"})
  const metadata = pageMetadata({title: t("home.title"), description: t("home.description"), path: "/en"})

  return {
    ...metadata,
    alternates: {canonical: "/en", languages: {ko: "/", en: "/en"}},
    openGraph: {...metadata.openGraph, locale: "en_US"},
  }
}

export default async function EnglishHome({searchParams}: PageProps<"/en">) {
  const [{t}, posts, params] = await Promise.all([
    getT("common", {lng: "en"}),
    listEnglishPosts(),
    searchParams,
  ])
  const collection = studyCollections.find(({id}) => id === params.project)
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 120) : ""
  const pageSize = 12
  const studies = posts.flatMap((post) => {
    if (!post.publishedAt || !post.title) return []
    const year = studyYear(post.publishedAt)
    if (!Number.isFinite(year)) return []
    const field = normalizeFields(post.field)
    if (collection && !matchesStudyCollection({title: post.sourceTitle, field, year, publishedAt: post.publishedAt}, collection.id)) return []
    if (search && !post.title.toLowerCase().includes(search.toLowerCase())) return []
    return [{title: post.title, href: `/en/studies/${post.slug}`, field, year, publishedAt: post.publishedAt}]
  })
  const pages = Math.max(1, Math.ceil(studies.length / pageSize))
  const requestedPage = typeof params.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : 1
  const page = Math.max(1, Math.min(requestedPage, pages))
  const groups = studiesByYear(studies.slice((page - 1) * pageSize, page * pageSize))
    .map((group) => ({...group, total: studies.filter((study) => study.year === group.year).length}))
  const pageHref = (number: number) => {
    const query = new URLSearchParams()
    if (collection) query.set("project", collection.id)
    if (search) query.set("q", search)
    if (number > 1) query.set("page", String(number))
    return `/en${query.size ? `?${query}` : ""}#studies`
  }

  return (
    <main>
      <StudiesHero />
      <DaylightBanner locale="en" />
      <section id="studies" aria-label={t("home.title")} className="studies-lists">
        <div className="studies-collection">
          <h1>{collection?.id === "daylight-geo-reports" ? t("nav.reports") : collection?.title ?? t("home.title")}</h1>
          {collection && <Link href="/en">{t("home.all")}</Link>}
        </div>
        <form className="studies-filters english-studies__search" action="/en#studies" role="search">
          {collection && <input name="project" type="hidden" value={collection.id} />}
          <input aria-label={t("home.search")} name="q" type="search" placeholder={t("home.search")} defaultValue={search} maxLength={120} />
          <button type="submit">{t("home.submit")}</button>
        </form>
        {groups.length ? <StudiesList groups={groups} /> : <p>{t("home.empty")}</p>}
        {pages > 1 && <nav className="studies-pagination" aria-label="Pages">
          {page > 1 && <Link href={pageHref(page - 1)} rel="prev">{t("home.previous")}</Link>}
          <span>{page} / {pages}</span>
          {page < pages && <Link href={pageHref(page + 1)} rel="next">{t("home.next")}</Link>}
        </nav>}
      </section>
    </main>
  )
}
