import {automationIds, automations} from "./automations"
import {Studio} from "./studio"
import {projects} from "./catalog"
import type {ReactNode} from "react"
import {pageMetadata} from "@/lib/seo"

export const metadata = pageMetadata({
  title: "Portfolio",
  description: `김용희의 포트폴리오. ClariPlatform WorkList, Viewer, Daylight, PokitStory와 AI 업무 자동화 프로젝트 ${automationIds.map((id) => automations[id].title).join(", ")}를 한눈에 살펴보세요.`,
  path: "/portfolio",
})

export default function PortfolioLayout({children}: {children: ReactNode}) {
  return (
    <Studio projects={projects} astraEnabled={Boolean(process.env.OPENAI_API_KEY?.trim())}>
      {children}
    </Studio>
  )
}
