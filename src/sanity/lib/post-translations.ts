import {defineQuery, type PortableTextBlock} from "next-sanity"
import {client} from "./client"
import {sanityFetch} from "./live"

const publishedClient = client.withConfig({perspective: "published", useCdn: false})

const translationsQuery = defineQuery(`*[
  _type == "postTranslation" && language == "en" && defined(source->slug.current)
  && !defined(source->externalUrl)
] | order(source->publishedAt desc, source->slug.current asc) {
  title, description, "slug": source->slug.current, "field": source->field,
  "publishedAt": source->publishedAt, "noIndex": source->seo.noIndex == true,
  "sourceTitle": source->title, "updatedAt": _updatedAt
}`)

const translationQuery = defineQuery(`*[
  _type == "postTranslation" && language == "en" && source->slug.current == $slug
  && !defined(source->externalUrl)
][0]{
  title, "description": coalesce(description, pt::text(body)), body,
  "slug": source->slug.current, "field": source->field,
  "publishedAt": source->publishedAt, "noIndex": source->seo.noIndex == true,
  "sourceTitle": source->title, "updatedAt": _updatedAt
}`)

export type EnglishPost = {
  title: string
  description?: string
  slug: string
  field: string | string[] | null
  publishedAt?: string
  noIndex: boolean
  sourceTitle: string
  updatedAt: string
}

export async function listEnglishPosts() {
  const data = await publishedClient.fetch<EnglishPost[]>(translationsQuery, {}, {cache: "no-store"})
  return (data ?? []) as EnglishPost[]
}

export async function getEnglishPost(slug: string) {
  const {data} = await sanityFetch({query: translationQuery, params: {slug}, perspective: "published", stega: false})
  return data as (EnglishPost & {body: PortableTextBlock[]}) | null
}
