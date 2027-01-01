import {defineQuery} from "next-sanity"

export const SITEMAP_QUERY = defineQuery(`{
  "posts": *[
    _type == "post" &&
    defined(slug.current) &&
    !defined(externalUrl) &&
    seo.noIndex != true
  ]{
    "slug": slug.current,
    _updatedAt
  },
  "projects": *[
    _type == "project" &&
    defined(slug.current) &&
    seo.noIndex != true
  ]{
    "slug": slug.current,
    _updatedAt,
    chapters[seo.noIndex != true]{
      "slug": slug.current,
      externalUrl
    }
  }
}`)

export const STUDIES_QUERY = defineQuery(`{
  "posts": *[_type == "post" && defined(slug.current)] | order(publishedAt desc) {
    title,
    field,
    publishedAt,
    "href": select(
      defined(externalUrl) => externalUrl,
      defined(slug.current) => "/studies/" + slug.current,
      null
    ),
    "slug": slug.current
  },
  "projects": *[_type == "project" && defined(slug.current)] | order(order asc) {
    "projectSlug": slug.current,
    "projectTitle": title,
    chapters[]{
      title,
      field,
      publishedAt,
      externalUrl,
      "chapterSlug": slug.current
    }
  }
}`)

export const PROJECTS_NAV_QUERY = defineQuery(`*[_type == "project" && defined(slug.current)] | order(order asc) {
  _id,
  title,
  "slug": slug.current,
  chapters[]{
    _key,
    title,
    "slug": slug.current,
    externalUrl
  }
}`)

export const POST_QUERY = defineQuery(`*[_type == "post" && slug.current == $slug][0]{
  title,
  field,
  publishedAt,
  body,
  "plainText": pt::text(body),
  "slug": slug.current,
  "seo": {
    "title": coalesce(seo.title, title, ""),
    "description": coalesce(seo.description, pt::text(body), ""),
    "noIndex": seo.noIndex == true,
    "image": seo.image{
      ...,
      asset->{_id, url, metadata{lqip, dimensions}}
    }
  }
}`)

export const STUDY_SERIES_QUERY = defineQuery(`*[
  _type == "post" &&
  defined(slug.current) &&
  defined(field) &&
  (
    field == $field ||
    $field in field
  )
] | order(publishedAt asc) {
  title,
  publishedAt,
  "slug": slug.current
}`)

export const PROJECT_QUERY = defineQuery(`*[_type == "project" && slug.current == $slug][0]{
  _id,
  title,
  summary,
  tech,
  body,
  "slug": slug.current,
  chapters[]{
    _key,
    title,
    "slug": slug.current,
    externalUrl
  },
  "seo": {
    "title": coalesce(seo.title, title, ""),
    "description": coalesce(seo.description, summary, ""),
    "noIndex": seo.noIndex == true,
    "image": seo.image{
      ...,
      asset->{_id, url, metadata{lqip, dimensions}}
    }
  }
}`)

export const PROJECT_CHAPTER_QUERY = defineQuery(`*[_type == "project" && slug.current == $slug][0]{
  _id,
  title,
  "slug": slug.current,
  "chapter": chapters[slug.current == $chapter][0]{
    _key,
    title,
    "slug": slug.current,
    externalUrl,
    body,
    "plainText": pt::text(body),
    "seo": {
      "title": coalesce(seo.title, title, ""),
      "description": coalesce(seo.description, pt::text(body), ""),
      "noIndex": seo.noIndex == true,
      "image": seo.image{
        ...,
        asset->{_id, url, metadata{lqip, dimensions}}
      }
    }
  }
}`)

export const PORTFOLIO_VIEWER_QUERY = defineQuery(`{
  "project": *[_type == "project" && slug.current == "viewer"][0]{
    tech,
    "chapters": chapters[defined(slug.current) && defined(title) && count(body) > 0]{
      title, "slug": slug.current
    },
    $includeBody => {"body": chapters[slug.current == $chapter][0].body}
  },
  "about": *[_id == "about"][0].workProjects[title == $title][0]{
    tech
  }
}`)

export const ABOUT_QUERY = defineQuery(`*[_type == "about" && _id == "about"][0]{
  name,
  role,
  bio,
  education,
  phone,
  email,
  github,
  profileImage{
    _type,
    alt,
    hotspot,
    crop,
    asset->{
      _id,
      _type,
      url,
      metadata{
        lqip,
        dimensions
      }
    }
  },
  careers[]{
    _key,
    company,
    role,
    period,
    summary
  },
  workProjects[]{
    _key,
    title,
    summary,
    tech,
    highlights[]{
      _key,
      title,
      items
    }
  },
  "seo": {
    "title": coalesce(seo.title, name, ""),
    "description": coalesce(seo.description, bio, ""),
    "noIndex": seo.noIndex == true,
    "image": seo.image{
      ...,
      asset->{_id, url, metadata{lqip, dimensions}}
    }
  }
}`)
