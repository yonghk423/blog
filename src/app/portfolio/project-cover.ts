import {stories} from "./project-stories"
import type {CoverId} from "./prints"

// Indexes into the complete, ordered chapter list. The same metrics drive
// the charts and the agent, including the range in the Rsbuild comparison.
type Highlight = [chapter: number, label: string, headline?: string]
const highlights: Record<CoverId, [Highlight, Highlight]> = {
  worklist: [
    [0, "목록 생성 시간", "70.7% 단축"],
    [1, "클릭 응답 시간", "95.2% 단축"],
  ],
  viewer: [
    [0, "이미지 수신 시간", "29.7% 단축"],
    [1, "HMR 반영 시간", "약 77% 단축"],
  ],
  daylight: [
    [0, "DB 응답 크기", "80.5% 감소"],
    [1, "첫 화면 표시", "341ms 단축"],
  ],
  pokitstory: [
    [3, "초기 JavaScript", "25,076B 감소"],
    [6, "서재 LCP", "736ms 단축"],
  ],
  growth: [
    [0, "매일 오전 9시"],
    [2, "SEO · GEO"],
  ],
  moodframe: [
    [0, "스타일 분석"],
    [1, "디자인 토큰"],
  ],
  appgist: [
    [0, "리뷰 수집"],
    [2, "MCP 연동"],
  ],
}

export function monitorRows(id: CoverId) {
  return highlights[id].map(([index, label, headline]) => ({
    index,
    label,
    headline,
    story: stories[id][index],
  }))
}

export const formatValue = (n: number, unit: string) => n.toLocaleString("en-US") + unit
