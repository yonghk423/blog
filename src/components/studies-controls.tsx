"use client"

import Link from "next/link"
import {useEffect, useRef, type ComponentProps, type FormEvent} from "react"

type Filters = {q: string; field: string; year: string}

function updateLocation(href: string) {
  if (new URL(href, window.location.href).href !== window.location.href) {
    window.history.pushState(null, "", href)
  }
}

export function StudiesLink({href, ...props}: Omit<ComponentProps<typeof Link>, "href"> & {href: string}) {
  return <Link {...props} href={href} prefetch={false} onNavigate={(event) => {
    event.preventDefault()
    updateLocation(href)
  }} />
}

export function StudiesFilters({filters, fields, years}: {filters: Filters; fields: string[]; years: number[]}) {
  const formRef = useRef<HTMLFormElement>(null)
  const {q, field, year} = filters

  useEffect(() => {
    // Restore the visible filters when navigating browser history without remounting the form.
    for (const [name, value] of Object.entries({q, field, year})) {
      const control = formRef.current?.elements.namedItem(name)
      if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) control.value = value
    }
  }, [q, field, year])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value.trim()) params.set(key, value.trim())
    }
    updateLocation(params.size ? `/?${params}#studies` : "/#studies")
  }

  return (
    <form ref={formRef} onSubmit={submit} action="/#studies" method="get" role="search" aria-label="글 검색 및 필터" className="studies-filters">
      <div className="studies-filters__query">
        <label htmlFor="studies-query" className="sr-only">제목 검색</label>
        <span className="studies-filters__search-icon" aria-hidden="true" />
        <input id="studies-query" type="search" name="q" placeholder="제목 검색" maxLength={120} defaultValue={filters.q} />
        <button type="submit">검색 <span aria-hidden="true">↗</span></button>
      </div>
      <label className="studies-filters__select">
        <span className="sr-only">분야</span>
        <select name="field" defaultValue={filters.field}>
          <option value="">전체 분야</option>
          {fields.map((field) => <option key={field}>{field}</option>)}
        </select>
      </label>
      <label className="studies-filters__select">
        <span className="sr-only">연도</span>
        <select name="year" defaultValue={filters.year}>
          <option value="">전체 연도</option>
          {years.map((year) => <option key={year}>{year}</option>)}
        </select>
      </label>
    </form>
  )
}

export function StudiesPagination({filters, page, pageCount}: {filters: Filters; page: number; pageCount: number}) {
  if (pageCount <= 1) return null

  const pages = pageCount <= 7
    ? Array.from({length: pageCount}, (_, index) => index + 1)
    : [...new Set([1, page - 1, page, page + 1, pageCount])]
      .filter((number) => number >= 1 && number <= pageCount)
      .sort((a, b) => a - b)

  function pageHref(number: number) {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value)
    }
    if (number > 1) params.set("page", String(number))
    const query = params.toString()
    return query ? `/?${query}#studies` : "/#studies"
  }

  return (
    <nav className="studies-pagination" aria-label="글 목록 페이지">
      {page > 1 && <StudiesLink href={pageHref(page - 1)} rel="prev"><span aria-hidden="true">←</span> 이전</StudiesLink>}
      {pages.map((number, index) => (
        <span className="studies-pagination__item" key={number}>
          {index > 0 && number - pages[index - 1] > 1 && <span aria-hidden="true">…</span>}
          {number === page ? (
            <span className="studies-pagination__current" aria-current="page" aria-label={`${number} 페이지`}>{number}</span>
          ) : (
            <StudiesLink href={pageHref(number)} aria-label={`${number} 페이지`}>{number}</StudiesLink>
          )}
        </span>
      ))}
      {page < pageCount && <StudiesLink href={pageHref(page + 1)} rel="next">다음 <span aria-hidden="true">→</span></StudiesLink>}
    </nav>
  )
}
