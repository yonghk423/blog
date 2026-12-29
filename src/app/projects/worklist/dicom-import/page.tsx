import {dicomImportChapter} from "@/lib/projects"
import {pageMetadata} from "@/lib/seo"
import {WorklistArticle} from "../worklist-article"

export const metadata = pageMetadata({
  title: dicomImportChapter.title,
  description: "실제 DICOM 4,743개로 세 버전을 비교했다. 진행 상태를 분리하고 첫 결과를 즉시 반영해 첫 숫자가 바뀌기까지 걸린 시간을 102.7ms에서 10.65ms로 줄인 과정을 소개한다.",
  path: `/projects/worklist/${dicomImportChapter.slug}`,
  type: "article",
})

export default function DicomImport() {
  return <WorklistArticle chapter={dicomImportChapter} />
}
