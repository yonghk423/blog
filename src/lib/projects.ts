export const worklistChapter = {
  _key: "automatic-refresh-inp",
  slug: "automatic-refresh-inp",
  title: "대량 파일 가져오기 성능 최적화 및 렌더링 비용 개선",
  externalUrl: null,
}

export const dicomImportChapter = {
  _key: "dicom-import",
  slug: "dicom-import",
  title: "대량 파일 가져오기 성능 최적화 및 렌더링 비용 개선",
  externalUrl: null,
}

export const aiRegressionTestingChapter = {
  _key: "ai-regression-testing",
  slug: "ai-regression-testing",
  title: "핵심 AI 처리 규칙의 회귀 테스트 자동화",
  externalUrl: null,
}

export const worklistChapters = [
  dicomImportChapter,
  {...worklistChapter, title: "검사 목록 자동 갱신과 클릭 지연 개선"},
  aiRegressionTestingChapter,
]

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

export const villageChapter = {
  _key: "village-webview",
  slug: "village-webview",
  title: "React Native WebView에서 첫 화면 렌더링 시간을 15% 줄인 방법",
  externalUrl: null,
}
export const villagePath = `/projects/daylight/${villageChapter.slug}`

export function isDaylightProject(slug: string | null | undefined) {
  return slug === "pokit" || slug === "daylight"
}
