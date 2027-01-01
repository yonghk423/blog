import {worklistChapter} from "@/lib/projects"
import {pageMetadata} from "@/lib/seo"
import {WorklistArticle} from "../worklist-article"

export const metadata = pageMetadata({
  title: worklistChapter.title,
  description: "시리즈 31,850건을 누적하며 ClariPlatform WorkList의 입력 지연과 React 렌더링 비용을 추적한 과정입니다.",
  path: `/projects/worklist/${worklistChapter.slug}`,
  type: "article",
})

export default function WorklistPerformance() {
  return <WorklistArticle chapter={worklistChapter} />
}
