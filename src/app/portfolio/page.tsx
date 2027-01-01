import {AutomationPanel} from "./automation-panel"
import {selectedPanel} from "./panel-selection"
import {Suspense} from "react"
import {aiRegressionTestingChapter, dicomImportChapter, worklistChapters} from "@/lib/projects"
import {WorklistBody} from "../projects/worklist/worklist-article"
import {WorklistOverview} from "../projects/worklist/worklist-overview"
import {CompanyPanel} from "./company-panel"
import {ViewerPanel} from "./viewer-panel"
import styles from "./studio.module.css"

export default async function PortfolioPage({searchParams}: PageProps<"/portfolio">) {
  const params = await searchParams
  const panel = selectedPanel((key) => {
    const value = params[key]
    return Array.isArray(value) ? value[0] : value
  })
  if (!panel) return null
  if (panel.project === "viewer") {
    return (
      <Suspense
        fallback={
          <p className={styles.loading} role="status">
            본문을 불러오는 중…
          </p>
        }
      >
        <ViewerPanel slug={panel.slug} />
      </Suspense>
    )
  }

  const {project, active} = panel
  if (project !== "worklist") return <AutomationPanel project={project} active={active} />

  const chapter = worklistChapters[active]
  const target =
    chapter === dicomImportChapter
      ? "import"
      : chapter === aiRegressionTestingChapter
        ? "regression"
        : "click"
  return (
    <CompanyPanel
      project="worklist"
      chapters={worklistChapters}
      active={active}
      overview={<WorklistOverview />}
      target={target}
    >
      <Suspense key={chapter.slug} fallback={<p role="status">본문을 불러오는 중…</p>}>
        <WorklistBody chapter={chapter} />
      </Suspense>
    </CompanyPanel>
  )
}
