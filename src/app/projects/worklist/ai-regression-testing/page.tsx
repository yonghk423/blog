import {aiRegressionTestingChapter} from "@/lib/projects"
import {pageMetadata} from "@/lib/seo"
import {WorklistArticle} from "../worklist-article"

export const metadata = pageMetadata({
  title: aiRegressionTestingChapter.title,
  description:
    "AI 설정의 저장과 취소, 요청 옵션과 처리 순서를 Jest와 React Testing Library로 검증하고, 실패한 변경이 push와 PR 병합 단계에서 차단되는지 확인한 과정입니다.",
  path: `/projects/worklist/${aiRegressionTestingChapter.slug}`,
  type: "article",
})

export default function AIRegressionTesting() {
  return <WorklistArticle chapter={aiRegressionTestingChapter} />
}
