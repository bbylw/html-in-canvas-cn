import { useEffect, useRef, useState } from 'react'

// 交互演示 Primitive 5（updateElementGeometry）与 Accessibility 模型的关系：
//  - 画布中实色卡片 = drawElementImage 的实际绘制位置
//  - 虚线框 = DOM / 可访问性树 / 命中测试看到的几何（canvasTransform）
//  - 开启 preserveElementGeometry 后，绘制位置变化但几何停留在旧位置，命中测试随之错位
export default function GeometrySyncDemo() {
  const canvasRef = useRef(null)
  const [x, setX] = useState(80)
  const [y, setY] = useState(168)
  const [preserve, setPreserve] = useState(false)
  const [useClip, setUseClip] = useState(false)
  const [clipH, setClipH] = useState(60)
  const [ariaHiddenB, setAriaHiddenB] = useState(false)
  const [inertB, setInertB] = useState(false)
  const [hoverInfo, setHoverInfo] = useState('移动鼠标测试命中区域')

  const W = 640
  const H = 360
  const CARD_W = 240
  const CARD_H = 110

  // 元素在 DOM 布局中的原始位置（未应用 canvasTransform 前的流内位置）
  const domHome = { x: 40, y: 36 }
  // 当前生效的几何位置：preserve=true 时停留在初始位置
  const geoX = preserve ? domHome.x : x
  const geoY = preserve ? domHome.y : y

  const clipRect = useClip
    ? { x: geoX, y: geoY, w: CARD_W, h: Math.min(clipH, CARD_H) }
    : { x: geoX, y: geoY, w: CARD_W, h: CARD_H }

  const drawCard = (ctx, cx, cy, title, sub, accent, muted) => {
    ctx.save()
    ctx.fillStyle = muted ? '#D8D1C2' : '#EDE7D9'
    ctx.beginPath()
    ctx.roundRect(cx, cy, CARD_W, CARD_H, 12)
    ctx.fill()
    ctx.strokeStyle = accent
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = accent
    ctx.font = '700 10px "Space Mono", monospace'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(title, cx + 18, cy + 16)

    ctx.fillStyle = '#16110C'
    ctx.font = '700 19px "Noto Sans SC Variable", sans-serif'
    ctx.fillText(sub, cx + 18, cy + 36)

    ctx.fillStyle = '#5C5548'
    ctx.font = '12px "Space Mono", monospace'
    ctx.fillText('drawable · border-box', cx + 18, cy + 72)
    ctx.restore()
  }

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = W * dpr
    cv.height = H * dpr
    const ctx = cv.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)

    // 网格
    ctx.strokeStyle = 'rgba(230,220,200,0.05)'
    ctx.lineWidth = 1
    for (let gx = 0; gx < W; gx += 24) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke() }
    for (let gy = 0; gy < H; gy += 24) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke() }

    // DOM 布局占位框（content="drawable" 下元素静态布局的初始位置）
    ctx.save()
    ctx.strokeStyle = 'rgba(166,158,144,0.28)'
    ctx.setLineDash([3, 4])
    ctx.strokeRect(domHome.x, domHome.y, CARD_W, CARD_H)
    ctx.fillStyle = 'rgba(166,158,144,0.55)'
    ctx.font = '10px "Space Mono", monospace'
    ctx.fillText('DOM 初始流内位置', domHome.x + 6, domHome.y + CARD_H + 6)
    ctx.restore()

    // 绘制 B 卡（位置固定在右侧，用于演示 inert / aria-hidden）
    drawCard(ctx, 368, 168, '#cardB · DRAWABLE', '次级面板 B', inertB || ariaHiddenB ? '#8E8577' : '#38BDF8', inertB || ariaHiddenB)

    // 绘制 A 卡（实际 drawElementImage 位置）
    drawCard(ctx, x, y, preserve ? '#cardA · 已绘到新位置' : '#cardA · DRAWABLE', '主交互卡片 A', preserve ? '#DB6450' : '#E56A3C', false)

    // 几何 / 可访问性 / 命中测试框（canvasTransform 映射后的位置）
    ctx.save()
    ctx.strokeStyle = preserve ? '#DB6450' : '#86B06A'
    ctx.lineWidth = 2
    ctx.setLineDash([6, 4])
    ctx.strokeRect(geoX - 3, geoY - 3, CARD_W + 6, CARD_H + 6)
    ctx.fillStyle = preserve ? 'rgba(219,100,80,0.12)' : 'rgba(134,176,106,0.08)'
    ctx.fillRect(clipRect.x, clipRect.y, clipRect.w, clipRect.h)
    ctx.restore()

    // 标注
    ctx.font = '11px "Space Mono", monospace'
    ctx.fillStyle = '#A69E90'
    ctx.textAlign = 'left'
    ctx.fillText('虚线框 = getElementTransform(#cardA) / 命中测试区域', 16, H - 16)
    if (useClip) {
      ctx.strokeStyle = '#38BDF8'
      ctx.lineWidth = 1.5
      ctx.strokeRect(clipRect.x - 1, clipRect.y - 1, clipRect.w + 2, clipRect.h + 2)
      ctx.fillStyle = '#38BDF8'
      ctx.fillText('canvasClip', clipRect.x + 4, clipRect.y + clipRect.h - 14)
    }
  }, [x, y, preserve, useClip, clipH, ariaHiddenB, inertB, geoX, geoY])

  const onMove = (e) => {
    const cv = canvasRef.current
    const r = cv.getBoundingClientRect()
    const mx = ((e.clientX - r.left) / r.width) * W
    const my = ((e.clientY - r.top) / r.height) * H

    // B 卡在可访问性/命中测试中的规则：inert 不可命中；aria-hidden 视觉可命中但不在无障碍树
    const inB = mx >= 368 && mx <= 368 + CARD_W && my >= 168 && my <= 168 + CARD_H
    const inA =
      mx >= clipRect.x &&
      mx <= clipRect.x + clipRect.w &&
      my >= clipRect.y &&
      my <= clipRect.y + clipRect.h &&
      (!inB || !inertB) // 简化：栈顺序中 A 若 preserveHitTestOrder=false 在最上层

    if (inA) {
      if (preserve) setHoverInfo('命中 #cardA（虚线几何框）——注意：它不在 A 的实际绘制位置！')
      else if (useClip) setHoverInfo('命中 #cardA 的 canvasClip 裁剪区（裁剪外区域不响应）')
      else setHoverInfo('命中 #cardA：绘制位置与几何位置一致')
    } else if (inB) {
      setHoverInfo(inertB ? '指针落在 #cardB 上，但 inert 使其跳过命中测试' : ariaHiddenB ? '命中 #cardB 的 DOM 几何（aria-hidden 只影响可访问性树）' : '命中 #cardB')
    } else {
      // 检查是否点到了 A 绘制出来、但几何不在那里的区域
      if (preserve && mx >= x && mx <= x + CARD_W && my >= y && my <= y + CARD_H) {
        setHoverInfo('点在 A 的可见绘制区域上，但几何未同步到这里 → 未命中！')
      } else {
        setHoverInfo('未命中任何元素（穿透到 canvas）')
      }
    }
  }

  return (
    <div>
      <div className="split split-asym">
        <div className="canvas-host" style={{ minHeight: 360 }}>
          <canvas
            ref={canvasRef}
            onPointerMove={onMove}
            style={{ width: '100%', height: '100%', minHeight: 360, display: 'block', aspectRatio: '640 / 360', cursor: 'crosshair' }}
          />
          <span className="canvas-hint">canvasTransform · canvasClip</span>
        </div>

        <div className="editor" style={{ gap: 12 }}>
          <span className="seg-label">drawElementImage 选项</span>
          <div className="seg">
            <button className={!preserve ? 'on' : ''} onClick={() => setPreserve(false)}>
              默认（自动同步几何）
            </button>
            <button className={preserve ? 'on' : ''} onClick={() => setPreserve(true)}>
              preserveElementGeometry
            </button>
          </div>
          <label>
            绘制目标位置 X（#cardA）
            <input type="range" min="20" max="380" value={x} onChange={(e) => setX(+e.target.value)} />
            <span className="val">{x}px</span>
          </label>
          <label>
            绘制目标位置 Y（#cardA）
            <input type="range" min="20" max="230" value={y} onChange={(e) => setY(+e.target.value)} />
            <span className="val">{y}px</span>
          </label>

          <label className="row">
            <input type="checkbox" checked={useClip} onChange={(e) => setUseClip(e.target.checked)} />
            设置 canvasClip（限制命中区域）
          </label>
          {useClip && (
            <label>
              canvasClip 高度
              <input type="range" min="20" max={CARD_H} value={Math.min(clipH, CARD_H)} onChange={(e) => setClipH(+e.target.value)} />
              <span className="val">{Math.min(clipH, CARD_H)}px</span>
            </label>
          )}

          <div style={{ borderTop: '1px solid var(--hair)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="seg-label">#cardB 无障碍原语</span>
            <label className="row">
              <input type="checkbox" checked={ariaHiddenB} onChange={(e) => setAriaHiddenB(e.target.checked)} />
              aria-hidden="true"（移出无障碍树）
            </label>
            <label className="row">
              <input type="checkbox" checked={inertB} onChange={(e) => setInertB(e.target.checked)} />
              inert（隐藏视图 / 不参与命中）
            </label>
          </div>
        </div>
      </div>

      <div className="a11y-panel">
        <div className="a11y-status" style={{ color: preserve ? '#E58A78' : '#9BC47F' }}>
          {hoverInfo}
        </div>
        <div className="a11y-tree">
          <span className="tree-label">模拟 Accessibility Tree</span>
          <div className="tree-row">
            <code>&lt;canvas content="drawable"&gt;</code>
            <span className="dim">语义容器</span>
          </div>
          <div className="tree-row child">
            <code>#cardA (drawable)</code>
            <span className={`badge ${preserve ? 'no' : 'ok'}`}>
              {preserve ? '有语义 · 缺少同步几何（位置在旧处）' : `有语义 · DOMRect(${geoX}, ${geoY})`}
            </span>
          </div>
          <div className="tree-row child">
            <code>#cardB (drawable)</code>
            {ariaHiddenB ? (
              <span className="badge no">已隐藏（aria-hidden）</span>
            ) : inertB ? (
              <span className="badge no">inert · 不暴露交互</span>
            ) : (
              <span className="badge ok">有语义 · 有几何信息</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
