import * as T from "three"
import {createPrint} from "./atelier-objects"
import {hasPanel} from "./panel-selection"
import {artwork, previews, type PrintId} from "./prints"
import {coverTexture, loadCoverImages} from "./project-cover"

export interface AtelierState {
  selected: PrintId | null
  hovered: PrintId | null
}

export async function mountAtelier(
  canvas: HTMLCanvasElement,
  board: HTMLElement,
  state: AtelierState,
  signal: AbortSignal,
) {
  const [atlas, images] = await Promise.all([new T.TextureLoader().loadAsync(artwork), loadCoverImages()])
  if (signal.aborted) {
    atlas.dispose()
    return
  }
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: "low-power"})
  renderer.outputColorSpace = T.SRGBColorSpace
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  const sun = new T.DirectionalLight(0xfff7ee, 2.8)
  sun.position.set(1, 2, 1)
  scene.add(sun, new T.AmbientLight(0xfffbf9, 1.7))
  const shade = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      color: 0x141312,
      transparent: true,
      depthWrite: false,
    }),
  )
  shade.renderOrder = 2
  scene.add(shade)

  const buttons = Array.from(board.querySelectorAll<HTMLElement>("[data-print]"))
  const pages = buttons.map((button) => {
    const id = button.dataset.print as PrintId
    const sheet = previews[id].paper
    const map = coverTexture(atlas, images, id, button.dataset.title!)
    const objects = createPrint(scene, map, sheet)
    return {
      id,
      sheet,
      button,
      ...objects,
      lift: 0,
      zoom: 0,
    }
  })

  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  let width = 0,
    height = 0,
    distance = 0
  let frame = 0,
    previous = 0
  const mix = T.MathUtils.lerp

  function draw(now: number) {
    frame = 0
    if (!width || !height || signal.aborted || document.hidden) return
    const dt = Math.min((now - previous) / 1000, 0.045)
    previous = now
    const still = reduced.matches
    let moving = false,
      strongest = 0

    for (const item of pages) {
      const {id, sheet, paper, shadow, bindings} = item
      const bounds = item.button.getBoundingClientRect()
      const selected = state.selected === id
      const hover = !still && !state.selected && state.hovered === id ? 1 : 0
      item.lift = mix(item.lift, hover, 1 - Math.exp(-dt * 14))
      if (still || Math.abs(item.lift - hover) < 0.001) item.lift = hover
      item.zoom = still
        ? Number(selected)
        : T.MathUtils.clamp(item.zoom + dt * (selected ? 1.85 : -2.5), 0, 1)
      const zoom = item.zoom ** 2 * (3 - 2 * item.zoom)
      const pull = Math.sin(Math.PI * zoom)
      const lift = item.lift * (1 - zoom)
      strongest = Math.max(strongest, zoom)
      moving ||= item.lift !== hover || item.zoom !== Number(selected)

      // The photographed board is z=0. The camera has one world unit per CSS
      // pixel there. Projecting the target size back along the ray keeps the
      // chosen print inside the viewport even while rotating the device.
      const startX = bounds.left + bounds.width / 2 - width / 2
      const startY = height / 2 - bounds.top - bounds.height / 2
      const scaleX = bounds.width / sheet.w
      const scaleY = bounds.height / sheet.h
      const availableHeight = Math.min(height * 0.76, height - 130)
      const scale = Math.min(
        (width * 0.88) / sheet.w,
        Math.max(1, availableHeight) / sheet.h,
        Math.max(2.45, 1.65 * scaleX),
      )
      const z = 2 + distance * (0.56 * zoom + 0.06 * pull)
      const depth = 1 - z / distance
      paper.position.set(startX * (1 - zoom) * depth, (mix(startY, 14, zoom) + 18 * pull) * depth, z)
      paper.scale.set(
        mix(scaleX, scale, zoom) * depth,
        mix(scaleY, scale, zoom) * depth,
        mix(scaleX, scale, zoom) * depth,
      )
      paper.rotation.set(pull * 0.14, ((pull * startX) / width) * 0.55, ((-pull * startX) / width) * 0.15)
      item.bend(lift + 0.68 * pull)
      bindings.visible = zoom < 0.11
      if (bindings.visible) {
        for (const clip of bindings.children) clip.scale.setScalar(1 - zoom * 9)
      }

      shadow.position.set(startX - (4 + lift * 10) * scaleX, startY - (8 + lift * 9) * scaleY, 0)
      shadow.scale.set(scaleX * (1 + lift * 0.023), scaleY, 1)
      shadow.material.opacity = (0.46 - 0.15 * lift) * (1 - zoom)
      // The interactive report takes the place of the print once it unfolds.
      paper.visible = zoom < 1 || !hasPanel(id)
    }
    // The scrim sits physically behind the lifted page, above the other six.
    shade.visible = strongest > 0
    shade.material.opacity = 0.71 * T.MathUtils.smoothstep(strongest, 0.12, 1)
    renderer.render(scene, camera)
    if (moving) wake()
  }

  function wake() {
    if (!frame && !signal.aborted && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    distance = Math.max(width, height) * 1.2
    camera.position.z = distance
    camera.fov = (2 * Math.atan(height / (2 * distance)) * 180) / Math.PI
    camera.aspect = width / height
    camera.near = 1
    camera.far = distance * 2
    camera.updateProjectionMatrix()
    shade.position.z = distance * 0.075
    shade.scale.set(width, height, 1)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(4_000_000 / (width * height))))
    renderer.setSize(width, height, false)
    wake()
  }
  // Font loading can move a poster without changing the viewport or the poster itself.
  const observer = new ResizeObserver((entries) => {
    if (entries.some(({target}) => target === canvas)) resize()
    else wake()
  })
  observer.observe(canvas)
  observer.observe(board)
  for (const button of buttons) observer.observe(button)
  window.addEventListener("scroll", wake, {passive: true, signal})
  document.addEventListener("visibilitychange", wake, {signal})
  reduced.addEventListener("change", wake, {signal})
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      const textures = new Set<T.Texture>([atlas])
      const materials = new Set<T.Material>()
      const geometries = new Set<T.BufferGeometry>()
      scene.traverse((obj) => {
        if (!(obj instanceof T.Mesh)) return
        geometries.add(obj.geometry)
        for (const material of Array.isArray(obj.material) ? obj.material : [obj.material]) {
          if (material.map) textures.add(material.map)
          materials.add(material)
        }
      })
      textures.forEach((t) => t.dispose())
      materials.forEach((m) => m.dispose())
      geometries.forEach((g) => g.dispose())
      renderer.dispose()
    },
    {once: true},
  )
  resize()
  cancelAnimationFrame(frame)
  draw(performance.now())
  return wake
}
