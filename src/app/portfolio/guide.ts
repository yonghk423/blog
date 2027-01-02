import {stories} from "./project-stories"
import {formatValue, monitorRows} from "./project-cover"
import {automations, isAutomation} from "./automations"
import type {CoverId} from "./prints"
import type {Project} from "./catalog"

export type Answer = {id?: CoverId; chapter?: number; text: string}

// Keep navigation constrained to the published catalogue. Synonyms disambiguate
// short Korean queries where the actual title uses an English technical term.
const topics: Record<CoverId, {names: string[]; terms: string[][]}> = {
  worklist: {
    names: ["워크리스트", "worklist", "의료영상포털"],
    terms: [
      ["파일", "가져오기", "파싱", "업로드", "dicom", "헤더", "렌더링", "대량파일", "목록생성"],
      [
        "입력지연",
        "이벤트",
        "클릭",
        "지연",
        "속도",
        "응답속도",
        "클릭응답",
        "메인스레드",
        "갱신",
        "worker",
        "썸네일",
        "성능개선",
        "inp",
        "대량데이터",
        "응답시간",
      ],
      ["회귀", "테스트", "jest", "규칙", "push", "병합", "회귀테스트"],
    ],
  },
  viewer: {
    names: ["뷰어", "viewer", "엑스레이"],
    terms: [
      ["네트워크", "캐시", "캐싱", "반복조회", "이미지로딩", "의료영상", "영상로딩", "cornerstone"],
      ["번들러", "hmr", "빌드", "rsbuild", "webpack", "개발서버", "웹팩"],
    ],
  },
  daylight: {
    names: [
      "데이라이트",
      "daylight",
      "village",
      "일기",
      "사진앱",
      "다이어리",
      "reactnative",
      "리액트네이티브",
    ],
    terms: [
      ["도서", "llm", "호출비용", "db", "응답크기", "비용절감"],
      ["웹뷰", "webview", "첫화면", "네이티브", "모바일"],
    ],
  },
  pokitstory: {
    names: ["포킷스토리", "포켓스토리", "pokitstory", "서재", "다국어"],
    terms: [
      ["번역검사", "번역키"],
      ["i18n", "번역", "nextjs", "다국어"],
      ["ast", "마이그레이션"],
      ["번들크기", "자바스크립트", "분할", "번들링"],
      ["첫클릭", "지연로딩", "느려진"],
      ["피드백", "입력창"],
      ["lcp", "fcp", "책표지"],
    ],
  },
  growth: {
    names: ["growth", "그로스", "구글애널리틱스", "analytics"],
    terms: [
      ["ga4", "아침", "브리핑", "리포트", "대시보드", "서치콘솔", "통계"],
      ["도구선택", "유입", "에이전트", "aiagent"],
      ["mcp", "검색어", "seo", "geo", "콘텐츠", "검색최적화"],
      ["원문대조", "검색성과", "수정전후", "실험"],
    ],
  },
  moodframe: {
    names: ["moodframe", "무드프레임", "피그마", "figma", "디자인"],
    terms: [
      ["신경망", "mlp", "기기", "특징", "질감"],
      ["storybook", "디자인토큰", "스토리북", "ui키트", "피그마", "figma"],
      ["스토어", "스크린샷", "png"],
    ],
  },
  appgist: {
    names: ["앱기스트", "앱지스트", "appgist", "경쟁사", "경쟁앱", "리뷰"],
    terms: [
      ["리뷰수집", "n8n", "supabase", "자동수집"],
      ["인용", "실제리뷰", "리뷰검증"],
      ["chatgpt", "앱비교", "국가", "mcp"],
    ],
  },
}

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9가-힣]/g, "")

export function answerQuestion(
  raw: string,
  current: Project,
  projects: Project[],
  previous?: Answer,
): Answer {
  const query = normalize(raw)
  if (/^(안녕|안녕하세요|hi|hello|도움말|누구야|너누구야|이름이뭐야|네이름이뭐야|뭘할수있어)$/.test(query))
    return {text: "안녕하세요! 포트폴리오 안내원 Sheep이에요. ‘MCP 활용 사례 보여줘’처럼 물어보세요."}
  const cycle = /다음프로젝트|이전프로젝트|^다음$|^이전$/.test(query)
  if (cycle) {
    const i = projects.findIndex((p) => p.id === current.id)
    const next = projects[(i + (query.includes("이전") ? -1 : 1) + projects.length) % projects.length]
    return {id: next.id, text: next.description}
  }
  if (/ai(업무)?자동화|자동화프로젝트/.test(query) && !/리뷰|테스트|피그마|mcp/.test(query))
    return {
      id: "growth",
      chapter: 0,
      text: "AI Growth Agent는 유입 분석, Moodframe은 디자인, AppGist는 경쟁 앱 리뷰 분석을 자동화해요.",
    }
  if (/사이드프로젝트|개인프로젝트/.test(query))
    return {id: "daylight", text: "사진 일기 앱 Daylight와 다국어 웹 서비스 PokitStory를 만들었어요."}
  if (/회사프로젝트|회사에서/.test(query) && !/성능|클릭/.test(query))
    return {
      id: "worklist",
      text: "WorkList에서 의료 영상 분석을 요청하고 Viewer에서 원본과 결과를 비교할 수 있어요.",
    }
  if (/성능|최적화/.test(query) && /비교|모두|가장|제일|전체/.test(query))
    return {
      id: "worklist",
      chapter: 1,
      text: "WorkList의 클릭 응답 시간은 95.2%, 목록 생성 시간은 70.7%, Viewer의 이미지 수신 시간은 29.7% 줄었어요.",
    }

  const named =
    projects.find((p) => query.includes(p.id)) ??
    projects.find((p) => topics[p.id].names.some((term) => query.includes(term)))
  if (/스택|기술|라이브러리|프레임워크/.test(query)) {
    const target = named?.id ?? current.id
    if (isAutomation(target)) return {id: target, text: automations[target].tech.join(" · ")}
    if (target === "worklist")
      return {
        id: target,
        text: "React와 TypeScript로 구현하고, Zustand와 React Query로 상태를 관리해요. 테스트는 Jest와 React Testing Library를 써요.",
      }
    if (target === "viewer")
      return {id: target, text: "Cache Storage로 영상 요청을 줄이고, 로컬 개발 서버는 Rsbuild로 전환했어요."}
    if (target === "daylight")
      return {
        id: target,
        chapter: 1,
        text: "React Native 앱에서 WebView로 Village를 열어요. 첫 화면 표시 시간이 341ms 줄었어요.",
      }
    return {id: target, chapter: 1, text: "Next.js App Router와 next-i18next로 4개 언어의 번역을 관리해요."}
  }
  const tokens = raw
    .toLowerCase()
    .split(/\s+/)
    .map(normalize)
    // The project name already narrows the search. Only score the remaining words.
    .filter((token) => token.length >= 2 && !named?.title.toLowerCase().includes(token))
  const matches = (named ? [named] : projects)
    .flatMap((project) =>
      stories[project.id].map((story, chapter) => {
        const content = normalize(story.title + story.result)
        const score =
          topics[project.id].terms[chapter].reduce(
            (n, word) => n + (query.includes(word) ? word.length * 2 : 0),
            0,
          ) + tokens.reduce((n, token) => n + (content.includes(token) ? token.length : 0), 0)
        return {id: project.id, chapter, score}
      }),
    )
    .sort((a, b) => b.score - a.score)
  let {id, chapter} = matches[0]
  if (!matches[0].score) {
    if (named && !/얼마|속도|어떻게|성과|기술|스택|성능|최적화|개선/.test(query))
      return {id: named.id, text: named.description}
    if (
      !named &&
      !/이거|지금|현재|이프로젝트|얼마|어떻게|기술|스택|성능|최적화|성과|설명|자세히|어떤방법|왜|리액트|react/.test(
        query,
      )
    )
      return {text: "관련 글을 찾지 못했어요. ‘클릭 지연’, ‘피그마’ 또는 ‘리뷰 분석’을 물어보세요."}
    id = named?.id ?? current.id
    chapter =
      previous?.id === id && previous.chapter !== undefined ? previous.chapter : monitorRows(id)[0].index
  }
  const story = stories[id][chapter]
  let text = story.result
  if (story.chart) {
    const {values, unit, baselineMax} = story.chart
    const from = baselineMax ? values[0] + "~" + formatValue(baselineMax, unit) : formatValue(values[0], unit)
    text += " · " + from + " → " + formatValue(values[1], unit)
  }
  if (story.flow) text = story.flow.join(" → ") + ". " + story.result
  if (id === "growth" && chapter === 2)
    text = "MCP로 검색 질문과 공개 가이드를 대조하고, 4개 언어로 사용 방법을 보강했어요."
  if (id === "appgist" && chapter === 2)
    text = "MCP로 ChatGPT에서 앱과 국가 조합을 한 번에 최대 6개까지 비교해요."
  if (id === "worklist" && chapter === 1)
    text = "데이터 갱신 중 클릭 응답 시간의 중앙값이 496ms에서 24ms로 95.2% 줄었어요."
  if (/어떻게|방법|원인|왜|기술|스택|원리/.test(query)) {
    if (id === "worklist")
      text = [
        "진행률을 별도 상태로 분리하고, 갱신을 100ms 단위로 모아 불필요한 렌더링을 줄였어요.",
        "데이터 변환을 Worker로 옮기고, 선택한 썸네일만 다시 그리도록 바꿨어요.",
        "로컬 테스트가 실패하면 push를, CI가 실패하면 병합을 차단해요.",
      ][chapter]
    if (id === "viewer")
      text =
        chapter === 0
          ? "메모리와 응답 캐시를 분리해 같은 영상을 다시 열 때 네트워크 요청을 줄였어요."
          : "배포 빌드는 유지하고 로컬 개발 서버만 Rsbuild로 전환했어요."
  }
  return {id, chapter, text}
}
