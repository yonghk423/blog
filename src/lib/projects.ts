export const worklistTitle = "ClariPlatform WorkList"
export const viewerTitle = "ClariPlatform Viewer"
export const viewerFirstChapter = "dicom-image-caching"

export const worklistChapter = {
  _key: "automatic-refresh-inp",
  slug: "automatic-refresh-inp",
  title: "주기적인 대량 데이터 유입으로 인한 웹 UI 응답 지연 개선",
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
  worklistChapter,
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
  title: "React Native WebView 첫 화면 렌더링 시간 15% 단축",
  externalUrl: null,
}
export const villagePath = `/projects/daylight/${villageChapter.slug}`

export const villageAiChapter = {
  _key: "village-ai",
  slug: "village-ai",
  title: "Daylight Village | LLM 호출 비용 62.8% 절감 · DB 응답 크기 최대 80.5% 감소",
  externalUrl: null,
}
export const villageAiPath = `/projects/daylight/${villageAiChapter.slug}`
export const daylightChapters = [villageAiChapter, villageChapter]

export function isDaylightProject(slug: string | null | undefined) {
  return slug === "pokit" || slug === "daylight"
}
