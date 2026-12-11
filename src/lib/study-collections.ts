import {normalizeFields} from "./fields"
import type {Study} from "./site"

export const studyCollections = [
  {id: "daylight", title: "Daylight"},
  {id: "pokitstory", title: "PokitStory"},
] as const

export function studyCollectionHref(id: string) {
  return id ? `/?project=${encodeURIComponent(id)}#studies` : "/#studies"
}

export function matchesStudyCollection(study: Study, id: string) {
  const fields = normalizeFields(study.field).map((field) => field.toLowerCase())
  const title = study.title.normalize("NFKC").toLowerCase()
  if (fields.includes("report") || /geo\s*일일\s*리포트/.test(title)) return false

  return fields.includes(id) || title.split(/[^a-z0-9]+/).includes(id)
}
