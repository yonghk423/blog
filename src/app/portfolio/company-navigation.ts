import {useRouter} from "next/navigation"
import {panelIds, type PanelId} from "./panel-selection"

export function usePanelNavigation() {
  const router = useRouter()
  return (selection?: {project: PanelId; slug: string}) => {
    const url = new URL(window.location.href)
    for (const id of panelIds) {
      if (url.searchParams.has(id)) url.searchParams.set("project", id)
      url.searchParams.delete(id)
    }
    if (selection) url.searchParams.set(selection.project, selection.slug)
    router.replace(url.pathname + url.search, {scroll: false})
  }
}
