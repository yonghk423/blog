import type {Metadata} from "next"
import Link from "next/link"
import {notFound} from "next/navigation"
import {JsonLd} from "@/components/json-ld"
import {PortableBody} from "@/components/portable-body"
import {getT} from "@/i18n/server"
import {absoluteUrl, pageMetadata} from "@/lib/seo"
import {getEnglishPost} from "@/sanity/lib/post-translations"

type Props = PageProps<"/en/studies/[slug]">

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug} = await params
  const post = await getEnglishPost(slug)
  if (!post) notFound()
  const path = `/en/studies/${slug}`
  const metadata = pageMetadata({
    title: post.title, description: post.description, path, type: "article",
    publishedTime: post.publishedAt, noIndex: post.noIndex,
  })
  return {
    ...metadata,
    alternates: {canonical: path, languages: {ko: `/studies/${slug}`, en: path}},
    openGraph: {...metadata.openGraph, locale: "en_US"},
  }
}

export default async function EnglishStudy({params}: Props) {
  const {slug} = await params
  const [post, {t}] = await Promise.all([getEnglishPost(slug), getT("common", {lng: "en"})])
  if (!post) notFound()

  return (
    <main className="about">
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "BlogPosting",
        headline: post.title, description: post.description, datePublished: post.publishedAt,
        inLanguage: "en", mainEntityOfPage: absoluteUrl(`/en/studies/${slug}`),
      }} />
      <aside className="about-sidebar" />
      <div className="about-content">
        <article className="project-page">
          <p className="project-page__back"><Link href="/en">← {t("post.back")}</Link></p>
          <h1 className="project-page__title">{post.title}</h1>
          <p><Link href={`/studies/${slug}`} hrefLang="ko">{t("post.korean")}</Link></p>
          <div className="project-page__body"><PortableBody value={post.body} /></div>
        </article>
      </div>
    </main>
  )
}
