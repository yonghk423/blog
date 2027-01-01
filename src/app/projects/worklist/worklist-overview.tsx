import {ProjectOverview} from "@/components/project-overview"

export function WorklistOverview() {
  return (
    <ProjectOverview
      summary="의료 영상에 대한 AI 분석 요청·결과 확인·파일 업로드를 한 흐름으로 다루는 의료 영상 작업 포털을 개발했습니다."
      tech={[
        "React",
        "TypeScript",
        "Zustand",
        "React Query",
        "styled-components",
        "Vite",
        "Jest",
        "React Testing Library",
      ]}
    />
  )
}
