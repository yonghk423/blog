import {normalizeFields} from "./fields"
import type {Study} from "./site"

export const studyCollections = [
  {id: "daylight", title: "Daylight"},
  {id: "pokitstory", title: "PokitStory"},
  {id: "daylight-geo-reports", title: "Daylight GEO 일일 리포트"},
] as const

export function studyCollectionHref(id: string) {
  return id ? `/?project=${encodeURIComponent(id)}#studies` : "/#studies"
}

export function matchesStudyCollection(study: Study, id: string) {
  const fields = normalizeFields(study.field).map((field) => field.toLowerCase())
  const title = study.title.normalize("NFKC").toLowerCase()
  const mentionsProject = (project: string) =>
    fields.includes(project) || title.split(/[^a-z0-9]+/).includes(project)
  const isDailyGeoReport = /geo\s*일일\s*리포트/.test(title)

  if (id === "daylight-geo-reports") return isDailyGeoReport && mentionsProject("daylight")
  if (fields.includes("report") || isDailyGeoReport) return false

  return mentionsProject(id)
}
