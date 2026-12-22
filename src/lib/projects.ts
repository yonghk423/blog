export const worklistChapter = {
  _key: "automatic-refresh-inp",
  slug: "automatic-refresh-inp",
  title: "대량 파일 가져오기 성능 최적화 및 렌더링 비용 개선",
  externalUrl: null,
}

/** Projects whose title is a label only; chapters are the entry points. */
const PROJECTS_WITHOUT_INDEX = new Set([
  "worklist",
  "viewer",
  "pokit",
  "pokitstory",
])

export function projectHasIndexPage(slug: string | null | undefined) {
  if (!slug) return false
  return !PROJECTS_WITHOUT_INDEX.has(slug)
}
