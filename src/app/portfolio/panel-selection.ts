import {viewerFirstChapter, worklistChapters} from "@/lib/projects"
import {automationIds, automations, type AutomationId} from "./automations"

export const panelIds = ["worklist", "viewer", ...automationIds] as const
export type PanelId = (typeof panelIds)[number]

export function hasPanel(id: string): id is PanelId {
  return panelIds.some((key) => key === id)
}

export function firstChapter(id: PanelId) {
  if (id === "viewer") return viewerFirstChapter
  if (id === "worklist") return worklistChapters[0].slug
  return automations[id].chapters[0].slug
}

type Selection =
  | {project: "worklist"; active: number}
  | {project: "viewer"; slug: string}
  | {project: AutomationId; active: number}

// Keep the dialog and the server-rendered article in sync on direct visits, too.
export function selectedPanel(get: (key: PanelId) => string | null | undefined): Selection | null {
  const worklist = get("worklist")
  const active = worklistChapters.findIndex((chapter) => chapter.slug === worklist)
  if (active >= 0) return {project: "worklist", active}
  const viewer = get("viewer")
  if (viewer) return {project: "viewer", slug: viewer}
  for (const project of automationIds) {
    const slug = get(project)
    const active = automations[project].chapters.findIndex((chapter) => chapter.slug === slug)
    if (active >= 0) return {project, active}
  }
  return null
}
