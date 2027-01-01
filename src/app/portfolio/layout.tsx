import {automationIds, automations} from "./automations"
import {Studio, type Project} from "./studio"
import {viewerTitle, worklistTitle} from "@/lib/projects"
import type {ReactNode} from "react"
import {pageMetadata} from "@/lib/seo"
import {studyCollectionHref} from "@/lib/study-collections"

export const metadata = pageMetadata({
  title: "Portfolio",
  description: `김용희의 포트폴리오. ClariPlatform WorkList, Viewer, Daylight, PokitStory와 AI 업무 자동화 프로젝트 ${automationIds.map((id) => automations[id].title).join(", ")}를 한눈에 살펴보세요.`,
  path: "/portfolio",
})

const projects: Project[] = [
  {
    id: "worklist",
    title: worklistTitle,
    description: "대량 파일 가져오기와 자동 갱신 성능을 개선하고 AI 처리 규칙의 회귀 테스트를 자동화했어요.",
  },
  {
    id: "viewer",
    title: viewerTitle,
    description: "원본 이미지와 AI 분석 결과를 비교하고, 반복 조회하는 이미지를 캐싱했어요.",
  },
  {
    id: "daylight",
    title: "Daylight",
    href: "/projects/daylight",
    description: "사진 다이어리의 이미지 캐시와 기록 복구, 구독 기능을 구현했어요.",
  },
  {
    id: "pokitstory",
    title: "PokitStory",
    href: studyCollectionHref("pokitstory"),
    description: "네 언어를 지원하는 서재의 번역 관리와 첫 화면 로딩을 개선했어요.",
  },
  ...automationIds.map((id) => ({
    id,
    title: automations[id].title,
    description: automations[id].description,
  })),
]

export default function PortfolioLayout({children}: {children: ReactNode}) {
  return <Studio projects={projects}>{children}</Studio>
}
