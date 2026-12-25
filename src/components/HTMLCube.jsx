import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { renderToTexture } from '../lib/htmlToCanvas'
import { createHtmlMaterial } from '../lib/htmlShader'
import { useThree } from '../lib/useThree'
import { CubeFallback } from './WebglFallbacks'
import { RangeField, CheckField } from './Fields'
import { drawCubeFace } from '../lib/render'

const FACES = [
  { tag: 'PRIMITIVE 01', title: 'content="drawable"', desc: '让 canvas 直接子元素参与布局与块化；默认 content="fallback" 保持回退语义。', seed: 0.2 },
  { tag: 'PRIMITIVE 02', title: 'drawable', desc: '声明可绘制子树，隐含 isolation: isolate 与包含块；支持嵌套 drawable。', seed: 1.1 },
  { tag: 'PRIMITIVE 03', title: 'paint 事件', desc: '快照变化时触发并给出 changedElements；requestPaint() 可每帧刷新。', seed: 2.0 },
  { tag: 'PRIMITIVE 04', title: 'drawElementImage', desc: '2D 绘制快照；WebGL 用 texElementSubImage2D，WebGPU 用 drawElementImageToTexture。', seed: 2.9 },
  { tag: 'PRIMITIVE 05', title: 'updateElementGeometry', desc: '用 canvasTransform 与 canvasClip 同步命中测试与可访问性几何。', seed: 3.7 },
  { tag: 'WORKER', title: 'ElementImage', desc: 'captureElementImage 捕获快照，跨线程传输到 Worker 的 OffscreenCanvas 绘制。', seed: 4.6 },
]

const FACE_NORMALS = [
  new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1),
]

function setupCube({ THREE, renderer, scene, camera, el, onFocus }) {
  let disposed = false
  camera.position.z = 5.0
  const geo = new THREE.BoxGeometry(2.5, 2.5, 2.5)
  const mats = FACES.map(() => createHtmlMaterial(null, { glow: 0.55 }))
  const cube = new THREE.Mesh(geo, mats)
  scene.add(cube)

  const edges = new THREE.EdgesGeometry(geo)
  const lineMat = new THREE.LineBasicMaterial({ color: 0xE56A3C, transparent: true, opacity: 0.35 })
  const wireframe = new THREE.LineSegments(edges, lineMat)
  cube.add(wireframe)

  FACES.forEach((f, i) => {
    renderToTexture((ctx, w, h) => drawCubeFace(ctx, w, h, f), { width: 512, height: 512, scale: 1 }, THREE).then((tex) => {
      if (disposed) return
      const old = mats[i].userData.uniforms.uMap.value
      mats[i].userData.uniforms.uMap.value = tex
      old?.dispose()
    })
  })

  const focusedRef = { current: false }
  const targetQuat = { current: null }
  const dragging = { current: false }
  const last = { x: 0, y: 0 }
  const rotVel = { x: 0, y: 0 }
  let moved = 0
  const speed = { value: 0.5 }
  const auto = { value: true }

  const ndc = (e) => {
    const r = el.getBoundingClientRect()
    return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
  }
  const onDown = (e) => { dragging.current = true; focusedRef.current = false; targetQuat.current = null; moved = 0; last.x = e.clientX; last.y = e.clientY; rotVel.x = 0; rotVel.y = 0 }
  const onMove = (e) => {
    if (!dragging.current) return
    const dx = e.clientX - last.x; const dy = e.clientY - last.y
    moved += Math.abs(dx) + Math.abs(dy)
    rotVel.y = dx * 0.006; rotVel.x = dy * 0.006
    cube.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), rotVel.y)
    cube.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), rotVel.x)
    last.x = e.clientX; last.y = e.clientY
  }
  const onUp = (e) => {
    if (disposed || !el) return
    dragging.current = false
    if (moved < 6) {
      const ray = new THREE.Raycaster()
      ray.setFromCamera(ndc(e), camera)
      const hits = ray.intersectObject(cube)
      if (hits.length) {
        const n = hits[0].face.normal.clone()
        let idx = 5
        if (n.x > 0.5) idx = 0; else if (n.x < -0.5) idx = 1; else if (n.y > 0.5) idx = 2; else if (n.y < -0.5) idx = 3; else if (n.z > 0.5) idx = 4
        targetQuat.current = new THREE.Quaternion().setFromUnitVectors(FACE_NORMALS[idx], new THREE.Vector3(0, 0, 1))
        focusedRef.current = true
        onFocus?.(idx)
      }
    }
  }
  renderer.domElement.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)

  return {
    setSpeed: (v) => { speed.value = v },
    setAuto: (v) => { auto.value = v },
    clearFocus: () => { focusedRef.current = false; targetQuat.current = null },
    focusFace: (i) => { targetQuat.current = new THREE.Quaternion().setFromUnitVectors(FACE_NORMALS[i], new THREE.Vector3(0, 0, 1)); focusedRef.current = true },
    update() {
      const now = performance.now() / 1000
      mats.forEach((m) => (m.userData.uniforms.uTime.value = now))
      lineMat.opacity = 0.25 + 0.15 * Math.sin(now * 1.5)
      if (focusedRef.current && targetQuat.current) {
        cube.quaternion.slerp(targetQuat.current, 0.08)
      } else if (auto.value && !dragging.current) {
        cube.rotateY(speed.value * 0.01)
        cube.rotateX(rotVel.x * 0.5); cube.rotateY(rotVel.y * 0.5)
        rotVel.x *= 0.94; rotVel.y *= 0.94
      }
    },
    dispose() {
      disposed = true
      renderer.domElement.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      geo.dispose(); edges.dispose(); lineMat.dispose()
      mats.forEach((m) => { m.userData.uniforms.uMap.value?.dispose(); m.dispose() })
    },
  }
}

export default function HTMLCube() {
  const onFocusRef = useRef(() => {})
  const [speed, setSpeed] = useState(0.5)
  const [auto, setAuto] = useState(true)
  const [focus, setFocus] = useState(null)
  onFocusRef.current = (idx) => setFocus(idx)
  const { ref, apiRef } = useThree((ctx) => setupCube({ ...ctx, onFocus: onFocusRef.current }), [])
  useEffect(() => { apiRef.current?.setSpeed(speed) }, [speed, apiRef])
  useEffect(() => { apiRef.current?.setAuto(auto) }, [auto, apiRef])
  const reset = () => { apiRef.current?.clearFocus(); setFocus(null) }
  const pickFace = (i) => { apiRef.current?.focusFace(i); setFocus(i) }

  return (
    <div>
      <div className="canvas-host" ref={ref} style={{ height: 440, cursor: 'grab' }}>
        <span className="canvas-hint">拖动旋转 · 点击聚焦</span>
        <CubeFallback faces={FACES} speed={speed} auto={auto} focus={focus} />
        {focus !== null && (
          <div className="caption show">
            <div className="t">{FACES[focus].title}</div>
            <div className="d">{FACES[focus].desc}</div>
            <button type="button" className="back" onClick={reset}>返回自动旋转</button>
          </div>
        )}
      </div>
      <div className="face-picker" role="group" aria-label="选择立方体面">
        {FACES.map((f, i) => (
          <button type="button" key={f.tag} className={focus === i ? 'on' : ''} onClick={() => (focus === i ? reset() : pickFace(i))}>
            <span className="fp-idx">0{i + 1}</span>
            <span>{['content', 'drawable', 'paint', 'drawImage', 'geometry', 'Worker'][i]}</span>
          </button>
        ))}
      </div>
      <div className="controls controls-bar">
        <RangeField label="旋转速度" min={0} max={2} step={0.05} value={speed} display={`${speed.toFixed(2)}×`} onChange={setSpeed} />
        <CheckField checked={auto} onChange={setAuto}>自动旋转</CheckField>
      </div>
</div>
  )
}
