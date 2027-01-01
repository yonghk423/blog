import * as T from "three"
import {TessellateModifier} from "three/addons/modifiers/TessellateModifier.js"
import {height, width, type Print} from "./prints"

// A binder clip with a folded steel jaw and a wire handle. Dimensions, like
// the paper outlines, are in coordinates of the reference photograph.
function binder() {
  const group = new T.Group()
  const black = new T.MeshStandardMaterial({color: 0x211e1d, roughness: 0.55})
  const shape = new T.Shape()
  shape.moveTo(-8, -5)
  shape.lineTo(8, -5)
  shape.lineTo(6, 2)
  shape.lineTo(-6, 2)
  shape.closePath()
  const jaw = new T.ExtrudeGeometry(shape, {depth: 3, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 2})
  group.add(new T.Mesh(jaw, black))
  const wire = new T.CatmullRomCurve3(
    [
      [-5, -4, 4],
      [-2, 1, 5],
      [-3, 8, 5],
      [0, 10, 5],
      [3, 8, 5],
      [2, 1, 5],
      [5, -4, 4],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  )
  group.add(
    new T.Mesh(
      new T.TubeGeometry(wire, 24, 0.72, 6),
      new T.MeshStandardMaterial({color: 0x716b61, metalness: 0.45, roughness: 0.45}),
    ),
  )
  return group
}

// The contact shadow follows the paper outline as its lower edge curls.
function shadowFor({x, y, w, h, outline}: Print) {
  const pad = 35
  const c = document.createElement("canvas")
  c.width = w + 2 * pad
  c.height = h + 2 * pad
  const g = c.getContext("2d")!
  g.shadowColor = "#251609"
  g.shadowBlur = 15
  // Draw the solid silhouette off-canvas so only its soft shadow is sampled.
  g.shadowOffsetX = c.width
  g.translate(-c.width, 0)
  g.beginPath()
  for (const [u, v] of outline) g.lineTo(pad + u - x, pad + v - y)
  g.closePath()
  g.fill()
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({map, transparent: true, depthWrite: false})
  return new T.Mesh(new T.PlaneGeometry(c.width, c.height), material)
}

export function createPrint(scene: T.Scene, atlas: T.Texture, sheet: Print) {
  const {x, y, w, h, outline, clips} = sheet
  const paper = new T.Group()
  const shadow = shadowFor(sheet)
  scene.add(shadow, paper)
  const centerX = x + w / 2,
    centerY = y + h / 2
  const contour = outline.map(([u, v]) => new T.Vector2(u - centerX, centerY - v))
  const shape = new T.ShapeGeometry(new T.Shape(contour))
  const mesh = new TessellateModifier(17, 12).modify(shape)
  shape.dispose()
  const points = mesh.getAttribute("position")
  const rest = points.array.slice()
  const uv = mesh.getAttribute("uv")
  const colors = new T.BufferAttribute(new Float32Array(rest.length), 3)
  mesh.setAttribute("color", colors)
  for (let i = 0; i < points.count; i++) {
    const u = centerX + points.getX(i)
    let v = centerY - points.getY(i)
    // Continue the unprinted top margin underneath each movable metal jaw.
    for (const [cx, cy] of clips) {
      if (Math.abs(u - cx) < 17 && v < cy + 10) v = cy + 10
    }
    if (atlas instanceof T.CanvasTexture) uv.setXY(i, u / w, 1 - v / h)
    else uv.setXY(i, u / width, 1 - v / height)
  }
  const page = new T.Mesh(mesh, new T.MeshBasicMaterial({map: atlas, side: T.DoubleSide, vertexColors: true}))
  page.frustumCulled = false
  paper.add(page)
  const bindings = new T.Group()
  const clip = binder()
  for (const [u, v] of clips) {
    const instance = clip.clone()
    instance.position.set(u - centerX, centerY - v, 1.2)
    bindings.add(instance)
  }
  paper.add(bindings)

  let lastBend = -1
  function bend(amount: number) {
    if (Math.abs(lastBend - amount) < 0.0001) return
    lastBend = amount
    // Integrate an arc down the sheet, preserving its length and keeping the
    // bound edge stationary. A slight twist lets the free corners catch light.
    for (let i = 0; i < points.count; i++) {
      const px = rest[3 * i],
        py = rest[3 * i + 1]
      const edge = (2 * px) / w
      const length = h / 2 - py
      const curvature = (0.001 + amount * (0.51 + 0.13 * edge + 0.07 * edge * edge)) / h
      const angle = curvature * length
      const z = (1 - Math.cos(angle)) / curvature
      points.setXYZ(i, px, h / 2 - Math.sin(angle) / curvature, z)
      const light = 1 + 0.22 * Math.sin(angle * 3.5) - 0.18 * angle * angle
      colors.setXYZ(i, light, light, light)
    }
    points.needsUpdate = true
    colors.needsUpdate = true
  }
  return {paper, bindings, shadow, bend}
}
