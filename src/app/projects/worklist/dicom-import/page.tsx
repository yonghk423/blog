import {dicomImportChapter} from "@/lib/projects"
import {pageMetadata} from "@/lib/seo"
import {WorklistArticle} from "../worklist-article"

export const metadata = pageMetadata({
  title: dicomImportChapter.title,
  description: "실제 DICOM 4,743개로 세 버전을 비교했다. 진행 상태를 분리하고 첫 결과를 즉시 반영해 첫 숫자가 바뀌기까지 걸린 시간을 101.85ms에서 9.55ms로 줄인 과정과 목록 생성 시간, CPU와 메모리 사용량을 비교했다.",
  path: `/projects/worklist/${dicomImportChapter.slug}`,
  type: "article",
})

export default function DicomImport() {
  return <WorklistArticle chapter={dicomImportChapter} />
}
