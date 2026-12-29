import {dicomImportChapter} from "@/lib/projects"
import {pageMetadata} from "@/lib/seo"
import {WorklistArticle} from "../worklist-article"

export const metadata = pageMetadata({
  title: dicomImportChapter.title,
  description: "DICOM 파일 4,743개를 가져올 때 목록 생성 시간을 5.751초에서 1.683초로, React 전체 커밋을 4,858회에서 46.5회로 줄였다. Zustand 구독 분리와 진행 표시 개선 결과를 비교한다.",
  path: `/projects/worklist/${dicomImportChapter.slug}`,
  type: "article",
})

export default function DicomImport() {
  return <WorklistArticle chapter={dicomImportChapter} />
}
