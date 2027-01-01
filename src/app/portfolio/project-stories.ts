import {automations, type AutomationId} from "./automations"
import {
  villageAiPath,
  villageAiChapter,
  villagePath,
  villageChapter,
  dicomImportChapter,
  worklistChapter,
  aiRegressionTestingChapter,
  viewerFirstChapter,
} from "@/lib/projects"
import type {CoverId} from "./prints"

type Story = {
  title: string
  result: string
  href: string
  chart?: {values: [number, number]; unit: string; labels?: [string, string]; baselineMax?: number}
  flow?: readonly [string, string, string]
  regression?: boolean
  checks?: [string, string][]
}

function automationStories(id: AutomationId): Story[] {
  return automations[id].chapters.map(({slug, ...story}) => ({
    ...story,
    href: `/portfolio?${id}=${slug}`,
  }))
}

export const stories: Record<CoverId, Story[]> = {
  worklist: [
    {
      title: dicomImportChapter.title,
      result: "목록 생성 시간 70.7% 단축",
      chart: {values: [5750.95, 1682.7], unit: "ms"},
      href: "/portfolio?worklist=" + dicomImportChapter.slug,
    },
    {
      title: worklistChapter.title,
      result: "클릭 응답 시간 95.2% 단축",
      chart: {values: [496, 24], unit: "ms"},
      href: "/portfolio?worklist=" + worklistChapter.slug,
    },
    {
      title: aiRegressionTestingChapter.title,
      result: "회귀 테스트 실패 시 자동 차단",
      checks: [
        ["로컬 검사", "push 차단"],
        ["CI 검사", "병합 차단"],
      ],
      href: "/portfolio?worklist=" + aiRegressionTestingChapter.slug,
    },
  ],
  viewer: [
    {
      title: "대용량 이미지 캐싱 및 네트워크 요청 최적화",
      result: "전체 이미지 수신 시간 29.7% 단축",
      chart: {values: [8.27, 5.81], unit: "초", labels: ["캐싱 OFF", "캐싱 ON"]},
      href: "/portfolio?viewer=" + viewerFirstChapter,
    },
    {
      title: "로컬 개발 서버를 Rsbuild로 전환해 HMR 반영 시간 약 77% 단축",
      result: "Webpack 3~4초에서 평균 0.7초로 단축",
      // Webpack was reported as a range, Rsbuild as an average.
      chart: {values: [3, 0.7], unit: "초", labels: ["Webpack", "Rsbuild"], baselineMax: 4},
      href: "/portfolio?viewer=rsbuild-hmr",
    },
  ],
  daylight: [
    {
      title: villageAiChapter.title,
      result: "도서 카드가 포함된 문답 10회의 DB 응답 크기",
      chart: {values: [3871, 754], unit: "B"},
      href: villageAiPath,
    },
    {
      title: villageChapter.title,
      result: "첫 화면 표시 중앙값 341ms 단축",
      chart: {values: [2270.5, 1929.5], unit: "ms"},
      href: villagePath,
    },
  ],
  pokitstory: [
    {
      title: "번역 검사를 통과해도 놓치는 문구들",
      result: "346개 키에서 고유 원문 318개 확인",
      href: "/studies/pokitstory-next-i18n-baseline",
    },
    {
      title: "Next.js App Router에서 next-i18next로 네 언어의 번역을 불러오는 법",
      result: "4개 언어 · 16개 영역 검증",
      href: "/studies/pokitstory-next-server-i18n",
    },
    {
      title: "TypeScript AST로 번역 자동화하기, 어디까지 자동으로 바꿔도 될까?",
      result: "이관 후 정적 사용 키 91개 증가",
      chart: {values: [202, 293], unit: "개", labels: ["이관 전", "이관 후"]},
      href: "/studies/pokitstory-next-ast-automation",
    },
    {
      title: "서재 첫 화면에서 JavaScript 25KB를 덜 보내는 방법",
      result: "초기 JS 전송량 25,076B 절감",
      chart: {values: [204400, 179324], unit: "B"},
      href: "/studies/pokitstory-next-bundle-splitting",
    },
    {
      title: "지연 로딩을 적용했더니 나나의 첫 클릭이 느려졌다",
      result: "운영 환경에서 메뉴 표시 시간 74ms 증가",
      regression: true,
      chart: {values: [14, 88], unit: "ms", labels: ["변경 전", "변경 후"]},
      href: "/studies/pokitstory-next-first-click",
    },
    {
      title: "피드백 입력창이 뜨기까지 332ms, 그중 305ms는 어디서 썼을까?",
      result: "입력창 표시 시간 251ms 단축",
      chart: {values: [332, 81], unit: "ms"},
      href: "/studies/pokitstory-next-feedback-latency",
    },
    {
      title: "책 표지보다 늦게 뜬 종이 한 장, Next.js 서재의 LCP 개선기",
      result: "서재 LCP 736ms 단축",
      chart: {values: [2196, 1460], unit: "ms"},
      href: "/studies/pokitstory-next-fcp-lcp",
    },
  ],
  growth: automationStories("growth"),
  moodframe: automationStories("moodframe"),
  appgist: automationStories("appgist"),
}
