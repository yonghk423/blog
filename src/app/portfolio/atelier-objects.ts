import * as T from "three"
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js"

// One unit is the width / height of the front panel. Its centre is (0,0,0).
function material(color: number, metalness = 0, roughness = 0.55) {
  return new T.MeshStandardMaterial({color, metalness, roughness})
}

function box(
  parent: T.Group,
  mat: T.Material,
  w: number,
  h: number,
  d: number,
  r: number,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function disc(parent: T.Group, mat: T.Material, r: number, h: number, x: number, y: number, z: number) {
  const mesh = new T.Mesh(new T.CylinderGeometry(r, r, h, 56), mat)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

// Continuous rounded contours give the CRT a recessed, sloping reveal around the tube.
type Profile = [width: number, height: number, radius: number, y: number, z: number]
function bezel(profiles: Profile[]) {
  const vertices: number[] = []
  const indices: number[] = []
  const segments = 10
  const count = 4 * (segments + 1)
  profiles.forEach(([w, h, r, y, z], level) => {
    for (let i = 0; i < 4; i++) {
      const cx = (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r)
      const cy = y + (i < 2 ? 1 : -1) * (h / 2 - r)
      for (let j = 0; j <= segments; j++) {
        const theta = ((i + j / segments) * Math.PI) / 2
        const p = vertices.length / 3
        vertices.push(cx + r * Math.cos(theta), cy + r * Math.sin(theta), z)
        if (!level) continue
        const q = p - level * count === count - 1 ? p - count + 1 : p + 1
        indices.push(p - count, q - count, p, q - count, q, p)
      }
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// A satin reflection running along the brushed aluminium stem and foot.
function aluminium() {
  const canvas = document.createElement("canvas")
  canvas.width = 256
  canvas.height = 2
  const ctx = canvas.getContext("2d")!
  const gradient = ctx.createLinearGradient(0, 0, 256, 0)
  const colors = ["#362d28", "#857871", "#b7afa7", "#f4efe8", "#c3b9b1", "#817467", "#55423a", "#e0c6a6"]
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 256, 2)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({map, roughness: 0.34, metalness: 0.12})
}

export function makeMonitor() {
  const root = new T.Group()
  const metal = aluminium()
  const ink = material(0x100f10, 0.1)
  const stem = box(root, metal, 0.205, 0.29, 0.045, 0.012, 0, -0.474, -0.14)
  stem.rotation.x = -0.28
  box(root, ink, 0.354, 0.012, 0.23, 0.006, 0, -0.632, -0.047).rotation.x = 0.17
  box(root, metal, 0.36, 0.02, 0.236, 0.009, 0, -0.623, -0.047).rotation.x = 0.17
  box(root, metal, 1, 1, 0.048, 0.018, 0, 0, -0.027)
  box(root, ink, 0.995, 0.995, 0.036, 0.015, 0, 0, -0.014)
  return root
}

export function makeAgent() {
  const root = new T.Group()
  const head = new T.Group()
  const pivot = new T.Group()
  const shell = material(0xf2ce9f, 0.02, 0.56)
  const side = material(0x3e3835)
  const seam = material(0x211914)
  const shadow = material(0x957756)
  const gold = material(0xc6a273, 0.24, 0.38)
  root.add(pivot)
  pivot.position.set(0, -0.51, -0.185)
  head.position.set(0, 0.51, 0.185)
  pivot.add(head)

  // Low swivel foot, separate from the tilting monitor housing.
  const base = new T.Group()
  base.position.set(0, -0.655, -0.12)
  base.rotation.x = 0.115
  root.add(base)
  box(base, seam, 0.77, 0.035, 0.54, 0.016, 0, -0.031, 0)
  box(base, shell, 0.795, 0.079, 0.563, 0.022, 0, 0.01, 0)
  disc(base, shadow, 0.302, 0.064, 0, 0.077, -0.24)
  disc(base, seam, 0.287, 0.012, 0, 0.11, -0.24)
  disc(base, gold, 0.305, 0.025, 0, 0.128, -0.24)
  // Recess the lower controls behind the chin rather than in front of it.
  box(head, shadow, 0.91, 0.095, 0.42, 0.015, 0, -0.518, -0.252)
  box(head, shell, 0.901, 0.071, 0.417, 0.012, 0, -0.537, -0.248)
  box(head, side, 0.985, 0.982, 0.264, 0.04, 0, 0, -0.215)
  box(head, side, 0.902, 0.861, 0.35, 0.065, 0, 0.002, -0.454)
  for (let i = 0; i < 17; i++) {
    box(head, seam, 0.91, 0.011, 0.191, 0.005, 0, -0.284 + i * 0.035, -0.476)
  }

  const frame = bezel([
    [1, 1, 0.046, 0, -0.135],
    [1, 1, 0.046, 0, -0.025],
    [0.997, 0.997, 0.045, 0, -0.014],
    [0.989, 0.989, 0.043, 0, -0.005],
    [0.972, 0.972, 0.042, 0, 0],
    [0.955, 0.955, 0.039, 0, 0],
    [0.864, 0.794, 0.072, 0.047, 0],
    [0.853, 0.783, 0.07, 0.047, -0.004],
    [0.841, 0.771, 0.069, 0.047, -0.013],
    [0.821, 0.751, 0.072, 0.047, -0.048],
    [0.813, 0.743, 0.073, 0.047, -0.065],
  ])
  head.add(new T.Mesh(frame, shell))
  box(head, seam, 0.842, 0.774, 0.05, 0.024, 0, 0.047, -0.086)
  for (const x of [-0.275, -0.148]) {
    disc(head, seam, 0.033, 0.012, x, -0.516, -0.036).rotation.x = Math.PI / 2
    disc(head, gold, 0.028, 0.025, x, -0.517, -0.026).rotation.x = Math.PI / 2
    box(head, seam, 0.003, 0.014, 0.002, 0.001, x, -0.507, -0.013)
  }
  return {root, head, pivot}
}

export function disposeScene(scene: T.Scene) {
  const materials = new Set<T.Material>()
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    obj.geometry.dispose()
    materials.add(obj.material)
  })
  materials.forEach((mat) => {
    if (mat instanceof T.MeshStandardMaterial) mat.map?.dispose()
    mat.dispose()
  })
}
