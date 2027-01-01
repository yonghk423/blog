import * as T from "three"
import {previews, type CoverId} from "./prints"

export async function loadCoverImages() {
  const loader = new T.ImageLoader()
  const sources = Object.values(previews).flatMap((preview) =>
    "image" in preview ? [preview.image.src] : [],
  )
  return new Map(await Promise.all(sources.map(async (src) => [src, await loader.loadAsync(src)] as const)))
}

export function coverTexture(
  atlas: T.Texture,
  images: ReadonlyMap<string, HTMLImageElement>,
  id: CoverId,
  title: string,
) {
  const preview = previews[id]
  const {paper: cover} = preview
  const canvas = document.createElement("canvas")
  canvas.width = cover.w * 3
  canvas.height = Math.round(cover.h * 3)
  const ctx = canvas.getContext("2d")!
  ctx.scale(3, 3)
  const paper = ctx.createLinearGradient(0, 0, cover.w, cover.h)
  paper.addColorStop(0, "#f7f1e9")
  paper.addColorStop(0.55, "#f1eae1")
  paper.addColorStop(1, "#e9dfd3")
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, cover.w, cover.h)
  ctx.fillStyle = "#201e1b"
  ctx.font = "bold 28px Arial, sans-serif"
  ctx.fillText(title, 14, 37, 372)

  if ("image" in preview) {
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(images.get(preview.image.src)!, 13, 49, 374, cover.h - 62)
  } else {
    const {x, y, w, h, angle} = preview
    ctx.beginPath()
    ctx.rect(13, 49, 374, 144)
    ctx.clip()
    ctx.translate(cover.w / 2, 121)
    ctx.rotate(-T.MathUtils.degToRad(angle))
    const scale = (374 / w) * (angle ? 1.14 : 1)
    ctx.scale(scale, scale)
    ctx.drawImage(atlas.image, -x - w / 2, -y - h / 2)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = atlas.anisotropy
  return map
}
