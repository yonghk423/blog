"use client"

import {useSearchParams} from "next/navigation"
import {StudiesFilters, StudiesLink, StudiesPagination} from "@/components/studies-controls"
import {StudiesList} from "@/components/studies-list"
import {normalizeFields} from "@/lib/fields"
import {studiesByYear, type Study} from "@/lib/site"

const pageSize = 12

function searchKey(value: string) {
  return value.normalize("NFKC").toLowerCase()
}

export function StudiesArchive({studies}: {studies: Study[]}) {
  const params = useSearchParams()
  const fieldsByName = new Map<string, string>()
  for (const field of studies.flatMap((study) => normalizeFields(study.field))) {
    const key = searchKey(field)
    if (!fieldsByName.has(key)) fieldsByName.set(key, field)
  }
  const fields = [...fieldsByName.values()]
    .sort((a, b) => a.localeCompare(b, "ko", { numeric: true }))
  const years = [...new Set(studies.map((study) => study.year))].sort((a, b) => b - a)
  const selectedField = searchKey(params.get("field")?.trim() ?? "")
  const selectedYear = params.get("year")?.trim()
  const filters = {
    q: params.get("q")?.trim().slice(0, 120) ?? "",
    field: fieldsByName.get(selectedField) ?? "",
    year: years.map(String).find((year) => year === selectedYear) ?? "",
  }
  const terms = searchKey(filters.q).split(/\s+/).filter(Boolean)
  const results = studies.filter((study) => {
    const title = searchKey(study.title)
    return (!filters.field || normalizeFields(study.field).some((field) => searchKey(field) === selectedField))
      && (!filters.year || String(study.year) === filters.year)
      && terms.every((term) => title.includes(term))
  })
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const pageParam = params.get("page")?.trim() ?? ""
  const page = /^\d+$/.test(pageParam) ? Math.min(pageCount, Math.max(1, Number(pageParam))) : 1
  const start = (page - 1) * pageSize
  const totals = new Map<number, number>()
  for (const study of results) totals.set(study.year, (totals.get(study.year) ?? 0) + 1)
  const groups = studiesByYear(results.slice(start, start + pageSize))
    .map((group) => ({ ...group, total: totals.get(group.year) ?? group.items.length }))

  return (
    <section id="studies" aria-label="글 목록" className="studies-lists">
      <StudiesFilters filters={filters} fields={fields} years={years} />
      <div className="studies-results">
        <p role="status">
          {results.length === 0 && "조건에 맞는 글이 없습니다."}
          {results.length > 0 && pageCount === 1 && `글 ${results.length}개`}
          {pageCount > 1 && `글 ${results.length}개 · ${start + 1}–${Math.min(start + pageSize, results.length)}번째`}
        </p>
        {Object.values(filters).some(Boolean) && <StudiesLink href="/#studies">초기화</StudiesLink>}
      </div>
      {groups.length > 0 && <StudiesList groups={groups} />}
      <StudiesPagination filters={filters} page={page} pageCount={pageCount} />
    </section>
  )
}
