import {getImageProps} from "next/image"
import growth from "@/assets/portfolio/ai-growth-agent.png"
import appgist from "@/assets/portfolio/appgist.png"
import daylight from "@/assets/portfolio/daylight.png"
import moodframe from "@/assets/portfolio/moodframe.png"
import pokitstory from "@/assets/portfolio/pokitstory.png"
import worklist from "@/assets/portfolio/worklist.png"
import {automationIds} from "./automations"

// The approved front view is also the texture atlas. Use the very same
// silhouettes for the HTML first paint, hit areas and WebGL meshes.
export const artwork = "/portfolio/prints.webp"
export const width = 1672
export const height = 941

type Point = [number, number]

function print(outline: Point[], clips: Point[]) {
  const xs = outline.map(([x]) => x)
  const ys = outline.map(([, y]) => y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  const w = Math.max(...xs) - x
  const h = Math.max(...ys) - y
  return {
    x,
    y,
    w,
    h,
    outline,
    clips,
    position: {aspectRatio: `${w} / ${h}`},
  }
}

export type Print = ReturnType<typeof print>

// Keep the same title band and paper margins, even for a full screenshot.
function makeCover(imageHeight: number) {
  const h = 49 + imageHeight + 13
  return print(
    [
      [0, 0],
      [400, 0],
      [400, h],
      [0, h],
    ],
    [
      [58, 0],
      [342, 0],
    ],
  )
}

const cover = makeCover(144)

// Full screenshots keep their original aspect ratio inside the paper margins.
export const prints = {
  worklist: makeCover((374 * worklist.height) / worklist.width),
  viewer: print(
    [
      [195, 446],
      [204, 445],
      [205, 440],
      [321, 436],
      [454, 437],
      [541, 431],
      [555, 638],
      [215, 661],
    ],
    [
      [252, 438],
      [456, 437],
    ],
  ),
  daylight: makeCover((374 * daylight.height) / daylight.width),
  pokitstory: makeCover((374 * pokitstory.height) / pokitstory.width),
  growth: makeCover((374 * growth.height) / growth.width),
  moodframe: makeCover((374 * moodframe.height) / moodframe.width),
  appgist: makeCover((374 * appgist.height) / appgist.width),
}

export type PrintId = keyof typeof prints

export const sections = [
  {title: "회사 프로젝트", ids: ["worklist", "viewer"]},
  {title: "사이드 프로젝트", ids: ["daylight", "pokitstory"]},
  {title: "AI 업무 자동화", ids: automationIds},
] as const

// Share a 1200px source between CSS and the 1122px canvas for large dashboards.
const {props: pokitCover} = getImageProps({src: pokitstory, width: 600, alt: ""})
const {props: growthCover} = getImageProps({src: growth, width: 600, alt: ""})

export const previews = {
  worklist: {paper: prints.worklist, image: worklist},
  viewer: {paper: cover, x: 223, y: 489, w: 309, h: 126, angle: -3},
  daylight: {paper: prints.daylight, image: daylight},
  pokitstory: {paper: prints.pokitstory, image: pokitCover},
  growth: {paper: prints.growth, image: growthCover},
  moodframe: {paper: prints.moodframe, image: moodframe},
  appgist: {paper: prints.appgist, image: appgist},
}
export type CoverId = keyof typeof previews
