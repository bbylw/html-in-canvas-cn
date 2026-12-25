import { useEffect, useRef } from 'react'
import { drawCubeFace, drawTextCanvas } from '../lib/render'

/* ---------- 1. HTMLCube：CSS 3D 六面立方体兜底（支持拖拽与聚焦） ---------- */
const CUBE_SIZE = 236
const HALF = CUBE_SIZE / 2
const FACE_TF = [
  `rotateY(0deg) translateZ(${HALF}px)`,
  `rotateY(90deg) translateZ(${HALF}px)`,
  `rotateY(180deg) translateZ(${HALF}px)`,
  `rotateY(-90deg) translateZ(${HALF}px)`,
  `rotateX(90deg) translateZ(${HALF}px)`,
  `rotateX(-90deg) translateZ(${HALF}px)`,
]
const FOCUS_ROT = [
  { x: 0, y: 0 },
  { x: 0, y: -90 },
  { x: 0, y: -180 },
  { x: 0, y: 90 },
  { x: -90, y: 0 },
  { x: 90, y: 0 },
]

export function CubeFallback({ faces, speed, auto, focus }) {
  const boxRef = useRef(null)
  const faceRefs = useRef([])
  const stateRef = useRef({ rx: -18, ry: 28, speed, auto, focus })
  stateRef.current.speed = speed
  stateRef.current.auto = auto
  stateRef.current.focus = focus

  useEffect(() => {
    faceRefs.current.forEach((cv, i) => {
      if (!cv) return
      const ctx = cv.getContext('2d')
      ctx.textBaseline = 'top'
      drawCubeFace(ctx, cv.width, cv.height, faces[i])
    })
  }, [faces])

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    let raf = 0
    const st = { rx: -18, ry: 28, vx: 0, vy: 0, drag: false, lx: 0, ly: 0 }
    let lastT = performance.now()

    const onDown = (e) => {
      st.drag = true
      st.lx = e.clientX
      st.ly = e.clientY
      box.setPointerCapture?.(e.pointerId)
    }
    const onMove = (e) => {
      if (!st.drag) return
      const dx = e.clientX - st.lx
      const dy = e.clientY - st.ly
      st.ry += dx * 0.5
      st.rx -= dy * 0.5
      st.vy = dx * 0.2
      st.vx = -dy * 0.2
      st.lx = e.clientX
      st.ly = e.clientY
    }
    const onUp = () => { st.drag = false }
    box.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)

    const loop = (now) => {
      const dt = Math.min((now - lastT) / 16.67, 3)
      lastT = now
      const s = stateRef.current
      if (s.focus !== null && s.focus !== undefined) {
        const t = FOCUS_ROT[s.focus]
        st.rx += (t.x - st.rx) * 0.12
        const dy = ((t.y - st.ry + 540) % 360) - 180
        st.ry += dy * 0.12
      } else if (!st.drag) {
        if (s.auto) st.ry += (0.35 + s.speed * 0.7) * dt
        st.rx += (Math.sin(now * 0.0006) * -14 - st.rx) * 0.015 + st.vx * 0.5
        st.ry += st.vy * 0.5
        st.vx *= 0.92
        st.vy *= 0.92
      }
      box.style.transform = `translateZ(-${HALF}px) rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg)`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      box.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  return (
    <div className="cube-fb-stage">
      <div className="cube-fb-scene">
        <div className="cube-fb-box" ref={boxRef}>
          {faces.map((f, i) => (
            <div key={f.tag} className="cube-fb-face" style={{ transform: FACE_TF[i], width: CUBE_SIZE, height: CUBE_SIZE }}>
              <canvas ref={(el) => (faceRefs.current[i] = el)} width={512} height={512} />
            </div>
          ))}
        </div>
      </div>
      <span className="fb-note">CSS 3D 预览 · 拖拽旋转 / 点下方聚焦</span>
    </div>
  )
}

/* ---------- 2. HTMLTextureStudio：源纹理高清预览 + 目标几何线框 ---------- */
const GEOM_SHAPES = {
  plane: <rect x="22" y="16" width="56" height="36" rx="3" />,
  cylinder: <><ellipse cx="50" cy="18" rx="26" ry="8" /><path d="M24 18v32c0 4.4 11.6 8 26 8s26-3.6 26-8V18" /><ellipse cx="50" cy="50" rx="26" ry="8" strokeDasharray="3 3" /></>,
  sphere: <><circle cx="50" cy="34" r="25" /><ellipse cx="50" cy="34" rx="11" ry="25" /><ellipse cx="50" cy="34" rx="25" ry="9" /></>,
  torus: <><ellipse cx="50" cy="34" rx="32" ry="19" /><ellipse cx="50" cy="34" rx="14" ry="7" /></>,
  torusKnot: <path d="M32 40c-12-12 4-30 18-18s-4 30 18 18-4-30-18-18 4 30-18 18Z" />,
  cone: <><path d="M50 8 24 54h52Z" /><ellipse cx="50" cy="54" rx="26" ry="7" strokeDasharray="3 3" /></>,
}

export function StudioFallback({ draw, geom, geomLabel, uvRot, sourceLabel }) {
  const cvRef = useRef(null)
  useEffect(() => {
    const cv = cvRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    ctx.textBaseline = 'top'
    draw(ctx, 560, 360)
  }, [draw])

  const deg = Math.round((uvRot * 180) / Math.PI)
  return (
    <div className="studio-fb">
      <div className="studio-fb-frame" style={{ transform: `perspective(900px) rotateX(${uvRot ? Math.sin(uvRot) * 8 : 0}deg) rotateY(${geom === 'plane' ? -6 : 0}deg)` }}>
        <canvas ref={cvRef} width={560} height={360} />
        {geom !== 'plane' && <div className={`geom-sheen sheen-${geom}`} />}
      </div>
      <div className="studio-fb-meta">
        <div className="studio-fb-info">
          <span className="fb-chip">2D 源纹理预览（WebGL 不可用）</span>
          <span className="studio-fb-sub">{sourceLabel} · 560×360 快照</span>
        </div>
        <div className="studio-fb-geom">
          <svg viewBox="0 0 100 68" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            {GEOM_SHAPES[geom] || GEOM_SHAPES.plane}
          </svg>
          <div>
            <b>目标几何体：{geomLabel}</b>
            <span>UV 旋转 {deg}°</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- 3. HTMLPointCloud：2D 粒子字形点云（无需 WebGL） ---------- */
function samplePoints(text, fontSize, color, letterSpacing, w, h) {
  const cv = drawTextCanvas(text, w, h, { fontSize, color, letterSpacing })
  const data = cv.getContext('2d').getImageData(0, 0, w, h).data
  const pts = []
  for (let y = 0; y < h; y += 4) {
    for (let x = 0; x < w; x += 4) {
      const i = (y * w + x) * 4
      if (data[i + 3] > 120) {
        const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255
        const lum = 0.299 * r + 0.587 * g + 0.114 * b
        pts.push({ x: (x / w - 0.5) * 5.4, y: -(y / h - 0.5) * (5.4 * h / w), lum })
      }
    }
  }
  return pts
}

export function PointCloudFallback({ preset }) {
  const wrapRef = useRef(null)
  const cvRef = useRef(null)
  const presetRef = useRef(preset)
  presetRef.current = preset

  useEffect(() => {
    const cv = cvRef.current
    const wrap = wrapRef.current
    const ctx = cv.getContext('2d')
    const W = 640, H = 360
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = W * dpr
    cv.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let pts = samplePoints(presetRef.current.text, presetRef.current.fontSize, presetRef.current.color, presetRef.current.letterSpacing, presetRef.current.w, presetRef.current.h)
    let curKey = presetRef.current.key
    const mouse = { x: 0, y: 0, active: false }
    const onMove = (e) => {
      const r = wrap.getBoundingClientRect()
      mouse.x = ((e.clientX - r.left) / r.width - 0.5) * 2
      mouse.y = ((e.clientY - r.top) / r.height - 0.5) * 2
      mouse.active = true
    }
    const onLeave = () => { mouse.active = false }
    wrap.addEventListener('pointermove', onMove)
    wrap.addEventListener('pointerleave', onLeave)

    let raf = 0
    const loop = (now) => {
      const t = now / 1000
      if (presetRef.current.key !== curKey) {
        curKey = presetRef.current.key
        pts = samplePoints(presetRef.current.text, presetRef.current.fontSize, presetRef.current.color, presetRef.current.letterSpacing, presetRef.current.w, presetRef.current.h)
      }
      const rect = cv.getBoundingClientRect()
      if (rect.bottom < -40 || rect.top > window.innerHeight + 40) {
        raf = requestAnimationFrame(loop)
        return
      }
      ctx.clearRect(0, 0, W, H)
      // 网格
      ctx.strokeStyle = 'rgba(230,220,200,0.04)'
      ctx.lineWidth = 1
      for (let gx = 0; gx <= W; gx += 32) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke() }
      for (let gy = 0; gy <= H; gy += 32) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke() }

      const yaw = Math.sin(t * 0.45) * 0.55 + (mouse.active ? mouse.x * 0.35 : 0)
      const pitch = (mouse.active ? mouse.y * 0.25 : 0) + Math.sin(t * 0.3) * 0.08
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
      const fov = 5.2
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        const z = Math.sin(p.x * 1.4 + t * 1.8) * 0.14 + Math.cos(p.y * 1.6 + t * 1.3) * 0.1
        const x1 = p.x * cy + z * sy
        const z1 = -p.x * sy + z * cy
        const y1 = p.y * cp - z1 * sp
        const z2 = p.y * sp + z1 * cp
        const s = fov / (fov + z2)
        const sx = W / 2 + x1 * 86 * s
        const sy2 = H / 2 - y1 * 86 * s
        const rad = (p.lum < 0.55 ? 1.55 : 1.0) * s
        ctx.fillStyle = p.lum < 0.55
          ? `rgba(${Math.round(229 + (242 - 229) * s % 1)}, 138, 76, ${0.45 + 0.5 * s})`
          : `rgba(242, 166, 90, ${0.25 + 0.35 * s})`
        ctx.beginPath()
        ctx.arc(sx, sy2, Math.max(0.6, rad), 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      wrap.removeEventListener('pointermove', onMove)
      wrap.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <div className="pc-fb" ref={wrapRef}>
      <canvas ref={cvRef} />
      <span className="fb-note">2D 粒子采样预览（WebGL 不可用）· 移动鼠标倾斜视角</span>
    </div>
  )
}

/* ---------- 4. HTMLRelief：CPU Hillshade 光照浮雕模拟 ---------- */
export function ReliefFallback({ draw, metalness, roughness, displacement }) {
  const cvRef = useRef(null)
  const mouseRef = useRef({ x: 0.5, y: -0.4 })
  const paramsRef = useRef({ metalness, roughness, displacement })
  paramsRef.current = { metalness, roughness, displacement }

  useEffect(() => {
    const cv = cvRef.current
    if (!cv) return
    const MW = 280, MH = 180
    const off = document.createElement('canvas')
    off.width = MW
    off.height = MH
    const octx = off.getContext('2d')
    draw(octx, MW, MH)
    const src = octx.getImageData(0, 0, MW, MH).data
    const height = new Float32Array(MW * MH)
    for (let i = 0; i < MW * MH; i++) {
      const lum = 0.299 * src[i * 4] + 0.587 * src[i * 4 + 1] + 0.114 * src[i * 4 + 2]
      height[i] = (255 - lum) / 255
    }
    const ctx = cv.getContext('2d')
    const img = ctx.createImageData(MW, MH)
    cv.width = MW
    cv.height = MH

    const render = (t) => {
      const { metalness: met, roughness: rough, displacement: disp } = paramsRef.current
      const lx = mouseRef.current.x * 1.8 + Math.sin(t * 0.4) * 0.35
      const ly = mouseRef.current.y * 1.8 + Math.cos(t * 0.3) * 0.25
      let llen = Math.hypot(lx, ly, 1.5)
      const Lx = lx / llen, Ly = ly / llen, Lz = 1.5 / llen
      const strength = 3.2 * (disp / 0.55)
      const shininess = Math.max(4, 42 * (1 - rough) + 4)
      for (let y = 0; y < MH; y++) {
        const ym = Math.max(0, y - 1) * MW
        const yp = Math.min(MH - 1, y + 1) * MW
        const yc = y * MW
        for (let x = 0; x < MW; x++) {
          const xl = Math.max(0, x - 1)
          const xr = Math.min(MW - 1, x + 1)
          // note: gradient sign chosen for raised dark glyph
          const gx = (height[yc + xr] - height[yc + xl]) * strength * 0.5
          const gy = (height[yp + x] - height[ym + x]) * strength * 0.5
          const nlen = Math.hypot(gx, gy, 1)
          const Nx = -gx / nlen, Ny = -gy / nlen, Nz = 1 / nlen
          const diff = Math.max(0, Nx * Lx + Ny * Ly + Nz * Lz)
          // half vector with view (0,0,1)
          let hx = Lx, hy = Ly, hz = Lz + 1
          const hlen = Math.hypot(hx, hy, hz)
          hx /= hlen; hy /= hlen; hz /= hlen
          const spec = Math.pow(Math.max(0, Nx * hx + Ny * hy + Nz * hz), shininess) * (0.18 + met * 0.65)
          const base = 0.16 + diff * 0.76
          const h = height[yc + x]
          const idx = (yc + x) * 4
          img.data[idx] = Math.min(255, base * (232 + met * 18) + spec * 255)
          img.data[idx + 1] = Math.min(255, base * (220 + met * 4) + spec * 236)
          img.data[idx + 2] = Math.min(255, base * (198 - met * 18) + spec * 205 - h * met * 10)
          img.data[idx + 3] = 255
        }
      }
      ctx.putImageData(img, 0, 0)
    }

    let raf = 0
    let last = 0
    const loop = (now) => {
      if (now - last > 40) {
        const rect = cv.getBoundingClientRect()
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          render(now / 1000)
          last = now
        }
      }
      raf = requestAnimationFrame(loop)
    }
    render(0)
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [draw])

  return (
    <div
      className="relief-fb"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        mouseRef.current = { x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height * 2 - 1) }
      }}
    >
      <canvas ref={cvRef} />
      <span className="fb-note">CPU 光照浮雕模拟（WebGL 不可用）· 移动鼠标改变光源方向</span>
    </div>
  )
}
