import {dicomImportChapter} from "@/lib/projects"
import {pageMetadata} from "@/lib/seo"
import {WorklistArticle} from "../worklist-article"

export const metadata = pageMetadata({
  title: dicomImportChapter.title,
  description: "DICOM 4,743개를 가져올 때 발생한 Header 렌더링을 React Profiler로 추적하고, Zustand 구독 분리와 100ms 진행률 갱신으로 목록 생성 시간을 5.71초에서 1.75초로 줄인 과정입니다.",
  path: `/projects/worklist/${dicomImportChapter.slug}`,
  type: "article",
})

export default function DicomImport() {
  return <WorklistArticle chapter={dicomImportChapter} />
}
