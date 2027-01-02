import * as T from "three"
import {disposeScene, makeAgent, makeMonitor} from "./atelier-objects"

export function mountAtelier(stage: HTMLElement, signal: AbortSignal, ready: (value: boolean) => void) {
  const canvas = stage.querySelector("canvas")!
  const main = stage.querySelector<HTMLElement>('[data-monitor="main"]')!
  const agent = stage.querySelector<HTMLElement>('[data-monitor="agent"]')!
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
  const context = canvas.getContext("webgl2", {alpha: true, antialias: true, powerPreference: "low-power"})
  const renderer = context ? new T.WebGLRenderer({canvas, context, alpha: true, antialias: true}) : null
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(0, 1, 0, -1, 0.1, 8000)
  camera.position.z = 4000
  const monitor = makeMonitor()
  const {root, head, pivot} = makeAgent()
  const lamp = new T.PointLight(0xffe1ae, 1, 0, 2)
  const key = new T.DirectionalLight(0xfff3e6, 1.76)
  key.position.set(-0.7, 1.4, 2.1)
  const rim = new T.DirectionalLight(0xdceaff, 1.6)
  rim.position.set(-1, 2, -1)
  scene.add(monitor, root, lamp, key, rim, new T.HemisphereLight(0xf2f6ff, 0xc69979, 1.42))

  let frame = 0,
    sleepTimer = 0,
    last = 0,
    start = performance.now()
  let lookX = 0,
    lookY = 0
  let width = 0,
    height = 0
  let painted = false
  const options = {signal, passive: true}

  function wake() {
    clearTimeout(sleepTimer)
    if (!frame && !document.hidden && !signal.aborted) frame = requestAnimationFrame(render)
  }

  function fit(el: HTMLElement, group: T.Group) {
    group.position.set(el.offsetLeft + el.offsetWidth / 2, -el.offsetTop - el.offsetHeight / 2, 0)
    group.scale.set(el.offsetWidth, el.offsetHeight, el.offsetWidth)
  }
  function resize() {
    width = stage.clientWidth
    height = stage.clientHeight
    if (!width || !height) return
    camera.right = width
    camera.bottom = -height
    camera.updateProjectionMatrix()
    renderer?.setPixelRatio(Math.min(devicePixelRatio, 1.75, 2600 / Math.max(width, height)))
    renderer?.setSize(width, height, false)
    fit(main, monitor)
    fit(agent, root)
    const w = root.scale.x
    lamp.position.set(root.position.x + 0.1 * w, root.position.y + 0.72 * root.scale.y, w * 0.38)
    lamp.intensity = w * w * 0.32
    wake()
  }

  function pointer(event: PointerEvent) {
    if (reduced.matches || event.pointerType === "touch" || agent.dataset.mode === "off") return
    const rect = stage.getBoundingClientRect()
    const x = T.MathUtils.clamp((event.clientX - rect.left - root.position.x) / (root.scale.x * 0.88), -1, 1)
    const y = T.MathUtils.clamp(
      (event.clientY - rect.top + root.position.y + 0.18 * root.scale.y) / (root.scale.y * 0.9),
      -1,
      1,
    )
    if (x === lookX && y === lookY) return
    lookX = x
    lookY = y
    agent.style.setProperty("--gaze-x", lookX * 10 + "px")
    agent.style.setProperty("--gaze-y", lookY * 6 + "px")
    wake()
  }
  function resetGaze() {
    lookX = lookY = 0
    agent.style.removeProperty("--gaze-x")
    agent.style.removeProperty("--gaze-y")
    wake()
  }

  function render(now: number) {
    frame = 0
    if (!width || !height || document.hidden || signal.aborted || context?.isContextLost()) return
    const dt = Math.min((now - last) / 1000, 0.055)
    last = now
    const elapsed = (now - start) / 1000
    const mode = agent.dataset.mode
    let pitch = 0,
      yaw = -0.053,
      roll = 0.009
    let animate = false
    if (!reduced.matches) {
      if (mode === "sleep") {
        pitch = 0.09 + 0.055 * Math.sin(elapsed * 1.7)
        roll = -0.041
        animate = true
      } else if (mode === "boot") {
        pitch = Math.sin(elapsed * 6.3) * 0.074
        roll = 0.047 * Math.sin(elapsed * 5)
        animate = true
      } else if (mode === "listen") {
        pitch = 0.04
        roll = -0.043
      } else if (mode === "thinking") {
        pitch = -0.046
        roll = 0.033 * Math.sin(elapsed * 8)
        animate = true
      } else if (mode === "introduce" || mode === "speaking") {
        const stacked = root.position.y < monitor.position.y - monitor.scale.y * 0.5
        yaw = stacked ? -0.08 : -0.23
        pitch = (stacked ? -0.095 : 0) + 0.029 * Math.sin(elapsed * 6)
        roll = 0.011
        animate = true
      } else if (mode !== "off") {
        pitch = 0.022 * lookY
        yaw += lookX * 0.032
      }
    }

    const rotation = pivot.rotation
    const target = [pitch, yaw, roll]
    const current = [rotation.x, rotation.y, rotation.z]
    const next = current.map((v, i) => (reduced.matches ? target[i] : T.MathUtils.damp(v, target[i], 9, dt)))
    rotation.set(next[0], next[1], next[2], "YXZ")
    head.updateWorldMatrix(true, false)
    // An orthographic camera maps the rotating face to an affine transform.
    // Keep live DOM controls perfectly aligned to the mesh, even during a nod.
    const m = head.matrixWorld.elements
    const [w, h] = [root.scale.x, root.scale.y]
    agent.style.transform =
      "matrix(" +
      [m[0] / w, -m[1] / w, -m[4] / h, m[5] / h, m[12] - root.position.x, root.position.y - m[13]].join(",") +
      ")"
    renderer?.render(scene, camera)
    if (renderer && !painted) {
      painted = true
      ready(true)
    }
    // The slow sleep nod only needs a few frames per second. Input wakes it immediately.
    if (animate && mode === "sleep") sleepTimer = window.setTimeout(wake, 65)
    else if (animate || next.some((v, i) => Math.abs(v - target[i]) > 0.00015)) wake()
  }

  const size = new ResizeObserver(resize)
  for (const element of [stage, main, agent]) size.observe(element)
  const mode = new MutationObserver(() => {
    start = performance.now()
    wake()
  })
  mode.observe(agent, {attributes: true, attributeFilter: ["data-mode"]})
  window.addEventListener("pointermove", pointer, options)
  document.addEventListener("pointerleave", resetGaze, options)
  document.addEventListener("visibilitychange", wake, options)
  reduced.addEventListener("change", resetGaze, options)
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      painted = false
      ready(false)
    },
    options,
  )
  canvas.addEventListener("webglcontextrestored", resize, options)
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(frame)
      clearTimeout(sleepTimer)
      size.disconnect()
      mode.disconnect()
      disposeScene(scene)
      renderer?.dispose()
      agent.style.removeProperty("transform")
    },
    {once: true},
  )
  resize()
}
