import {createOgImage, ogContentType, ogSize} from "@/lib/og"

export const alt = "Daylight — 서비스와 기술 이야기"
export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return createOgImage({
    eyebrow: "PROJECT / DAYLIGHT",
    title: "Daylight",
    description: "사진과 글로 꾸미는 포토 다이어리. 이미지 처리, 렌더링 최적화, 백업과 복구 이야기.",
  })
}
