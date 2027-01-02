import growth from "@/assets/portfolio/ai-growth-agent.png"
import appgist from "@/assets/portfolio/appgist.png"
import daylight from "@/assets/portfolio/daylight.png"
import moodframe from "@/assets/portfolio/moodframe.png"
import pokitstory from "@/assets/portfolio/pokitstory.png"
import worklist from "@/assets/portfolio/worklist.png"
import {automationIds} from "./automations"

export const covers = {worklist, viewer: null, daylight, pokitstory, growth, moodframe, appgist}
export type CoverId = keyof typeof covers

export const sections = [
  {title: "회사 프로젝트", ids: ["worklist", "viewer"]},
  {title: "사이드 프로젝트", ids: ["daylight", "pokitstory"]},
  {title: "AI 업무 자동화", ids: automationIds},
] as const
