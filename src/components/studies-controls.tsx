import Link from "next/link"

type Filters = {q: string; field: string; year: string}

export function StudiesFilters({filters, fields, years}: {filters: Filters; fields: string[]; years: number[]}) {
  return (
    <form action="/#studies" method="get" role="search" aria-label="글 검색 및 필터" className="studies-filters">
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
      {page > 1 && <Link href={pageHref(page - 1)} prefetch={false} rel="prev"><span aria-hidden="true">←</span> 이전</Link>}
      {pages.map((number, index) => (
        <span className="studies-pagination__item" key={number}>
          {index > 0 && number - pages[index - 1] > 1 && <span aria-hidden="true">…</span>}
          {number === page ? (
            <span className="studies-pagination__current" aria-current="page" aria-label={`${number} 페이지`}>{number}</span>
          ) : (
            <Link href={pageHref(number)} prefetch={false} aria-label={`${number} 페이지`}>{number}</Link>
          )}
        </span>
      ))}
      {page < pageCount && <Link href={pageHref(page + 1)} prefetch={false} rel="next">다음 <span aria-hidden="true">→</span></Link>}
    </nav>
  )
}
