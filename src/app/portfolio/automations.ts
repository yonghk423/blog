export const automationIds = ["growth", "moodframe", "appgist"] as const
export type AutomationId = (typeof automationIds)[number]

type Automation = {
  title: string
  description: string
  tech: string[]
  chapters: {
    slug: string
    title: string
    result: string
    flow: [string, string, string]
  }[]
}

export const automations = {
  growth: {
    title: "AI Growth Agent",
    description:
      "앱과 웹의 유입을 분석하고 MCP로 생성형 검색 노출을 점검해요. 분석 결과로 가이드를 보강하고 실제 변경 내용과 검색 성과를 검증해요.",
    tech: [
      "Next.js",
      "TypeScript",
      "GA4",
      "Search Console API",
      "MCP",
      "Codex",
      "OpenAI Responses API",
      "Vercel Cron",
      "Sanity",
    ],
    chapters: [
      {
        slug: "daily-briefing",
        title: "GA4와 Search Console을 연결한 아침 리포트",
        result: "매일 오전 9시, 최근 7일과 직전 7일의 유입 비교",
        flow: ["지표 수집", "기간 비교", "AI 요약"],
      },
      {
        slug: "agent-tools",
        title: "유입 변화에 따라 조사 도구를 선택하는 AI 에이전트",
        result: "분석 도구 8개 중 최대 3개를 골라 원인 추적",
        flow: ["변화 감지", "도구 선택", "추가 조사"],
      },
      {
        slug: "search-analysis",
        title: "MCP를 활용한 SEO·GEO 분석과 콘텐츠 보강",
        result: "검색 질문에 맞춰 4개 언어의 가이드 보강",
        flow: ["검색어 분석", "MCP 점검", "가이드 보강"],
      },
      {
        slug: "search-follow-up",
        title: "가이드 수정 전후 원문 대조와 검색 성과 검증",
        result: "변경이 확인된 페이지의 7일·28일 클릭 수 비교",
        flow: ["원문 대조", "변경 검증", "성과 추적"],
      },
    ],
  },
  moodframe: {
    title: "Moodframe",
    description: "사진 한 장에서 색과 질감을 읽어 Figma UI 키트와 개발용 디자인 토큰을 만들어요.",
    tech: ["TypeScript", "Figma Plugin API", "MLP", "Auto Layout", "Storybook", "CSS"],
    chapters: [
      {
        slug: "on-device",
        title: "기기에서 사진의 시각적 특징을 읽는 신경망",
        result: "이미지 특징 48개로 스타일 속성 5개 추정",
        flow: ["사진 입력", "스타일 추론", "토큰 생성"],
      },
      {
        slug: "design-system",
        title: "같은 디자인 토큰으로 Figma와 Storybook 연결하기",
        result: "사진 50장으로 UI 키트 50세트 생성 테스트",
        flow: ["디자인 토큰", "Figma 적용", "코드 출력"],
      },
      {
        slug: "store-screenshots",
        title: "앱 화면을 App Store 소개 이미지로 일괄 변환하기",
        result: "화면 1~10장에 같은 스타일을 적용해 PNG로 내보내기",
        flow: ["화면 선택", "프레임 생성", "PNG 출력"],
      },
    ],
  },
  appgist: {
    title: "AppGist",
    description: "해외 앱 검색어를 현지 언어로 바꾸고, AI가 요약한 경쟁 앱의 장단점을 실제 리뷰와 연결해요.",
    tech: ["n8n", "Supabase Edge Functions", "OpenAI Responses API", "MCP", "OAuth"],
    chapters: [
      {
        slug: "review-collection",
        title: "n8n에서 Supabase로 옮긴 경쟁 앱 리뷰 수집 자동화",
        result: "다이어리 앱 5개에서 리뷰 100건 수집·분석",
        flow: ["시장 선택", "검색어 번역", "리뷰 수집"],
      },
      {
        slug: "review-evidence",
        title: "AI가 인용한 문장을 실제 리뷰와 대조하기",
        result: "인용문이 일치하는 리뷰만 요약에 연결",
        flow: ["의견 분류", "원문 대조", "근거 연결"],
      },
      {
        slug: "chatgpt-mcp",
        title: "ChatGPT에서 경쟁 앱을 비교하는 MCP 도구",
        result: "앱과 국가 조합을 한 번에 최대 6개까지 비교",
        flow: ["계정 연결", "비교 요청", "결과 반환"],
      },
    ],
  },
} as const satisfies Record<AutomationId, Automation>

export type AutomationSlug = (typeof automations)[AutomationId]["chapters"][number]["slug"]

export function isAutomation(id: string): id is AutomationId {
  return automationIds.some((key) => key === id)
}
