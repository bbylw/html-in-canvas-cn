import { useEffect, useRef, useState } from 'react'
import { renderToCanvas } from '../lib/htmlToCanvas'
import { drawDemoCard } from '../lib/render'

// 2D 上下文模拟：左侧编辑富 HTML 内容，右侧实时栅格化并用 drawElementImage 绘制。
// 新版 API 中 drawElementImage 返回 void，并默认自动调用 updateElementGeometry，
// 使元素的 canvasTransform（DOMMatrix）映射边框盒到绘制位置；preserveElementGeometry:true 可关闭。

const RAD = Math.PI / 180

function composeMatrix(rot, scale, skew, cx, cy, cw, ch) {
  // local -> canvas: T(cx, cy) * R(rot) * SkewX(skew) * S(scale)
  const a0 = 1, b0 = 0, c0 = Math.tan(skew * RAD), d0 = 1
  const a1 = a0 * scale, b1 = 0, c1 = c0 * scale, d1 = d0 * scale
  const cos = Math.cos(rot * RAD), sin = Math.sin(rot * RAD)
  const a = cos * a1 - sin * b1
  const b = sin * a1 + cos * b1
  const c = cos * c1 - sin * d1
  const d = sin * c1 + cos * d1
  // 将本地边框盒左上角 (-cw/2, -ch/2) 映射为 (e, f)
  const e = cx + a * (-cw / 2) + c * (-ch / 2)
  const f = cy + b * (-cw / 2) + d * (-ch / 2)
  return { a, b, c, d, e, f }
}

export default function CanvasDrawDemo() {
  const canvasRef = useRef(null)
  const cardRef = useRef(null)
  const [heading, setHeading] = useState('Hello · 画布')
  const [sub, setSub] = useState('带 drawElementImage 绘制的富内容子树，文字、表单与样式原样保留。')
  const [accent, setAccent] = useState('#E56A3C')
  const [rot, setRot] = useState(-12)
  const [scale, setScale] = useState(1)
  const [skew, setSkew] = useState(0)
  const [preserveGeo, setPreserveGeo] = useState(false)
  const [showGrid, setShowGrid] = useState(true)

  const draw = () => {
    const cv = canvasRef.current
    if (!cv) return
    const W = cv.clientWidth || 560
    const H = 380
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = W * dpr
    cv.height = H * dpr
    const ctx = cv.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)

    if (showGrid) {
      ctx.strokeStyle = 'rgba(229,106,60,0.05)'
      ctx.lineWidth = 1
      for (let x = 0; x <= W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() }
      for (let y = 0; y <= H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }
    }

    const card = cardRef.current
    if (!card) return

    if (preserveGeo) {
      // 对照：未更新几何时，原 DOM 位置处的轮廓
      ctx.save()
      ctx.strokeStyle = 'rgba(219,100,80,0.7)'
      ctx.setLineDash([5, 4])
      ctx.strokeRect(W / 2 - card.width / 2, H / 2 - card.height / 2, card.width, card.height)
      ctx.fillStyle = '#E58A78'
      ctx.font = '10px "Space Mono", monospace'
      ctx.fillText('旧 DOM 几何位置（未同步）', W / 2 - card.width / 2, H / 2 - card.height / 2 - 16)
      ctx.restore()
    }

    // 模拟 drawElementImage 内部对 canvas 当前变换矩阵的应用
    ctx.save()
    ctx.translate(W / 2, H / 2)
    ctx.rotate(rot * RAD)
    ctx.transform(1, 0, Math.tan(skew * RAD), 1, 0, 0)
    ctx.scale(scale, scale)
    ctx.shadowColor = 'rgba(229,106,60,0.35)'
    ctx.shadowBlur = 28
    ctx.drawImage(card, -card.width / 2, -card.height / 2)
    ctx.restore()

    ctx.fillStyle = '#A69E90'
    ctx.font = '11px "Space Mono", monospace'
    ctx.fillText(
      preserveGeo ? 'drawElementImage(el, …, { preserveElementGeometry: true })' : 'drawElementImage(el, dx, dy) · 自动 updateElementGeometry',
      14,
      22,
    )
  }

  useEffect(() => {
    const id = setTimeout(() => {
      renderToCanvas(
        (ctx, w, h) => drawDemoCard(ctx, w, h, { heading, sub, accent }),
        { width: 320, height: 190, scale: 1 }
      ).then((c) => { cardRef.current = c; draw() })
    }, 120)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heading, sub, accent])

  useEffect(() => { draw() }, [rot, scale, skew, preserveGeo, showGrid])

  const m = composeMatrix(rot, scale, skew, 0, 0, 320, 190)
  const fmt = (n) => Number(n.toFixed(3))

  return (
    <div>
      <div className="split" style={{ alignItems: 'stretch' }}>
        <div className="editor">
          <label>标题
            <input type="text" value={heading} maxLength={18} onChange={(e) => setHeading(e.target.value)} />
          </label>
          <label>说明
            <textarea rows={3} value={sub} maxLength={70} onChange={(e) => setSub(e.target.value)} />
          </label>
          <label className="row">强调色
            <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
          </label>
          <label className="row">
            <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} />
            显示网格
          </label>
          <label className="row">
            <input type="checkbox" checked={preserveGeo} onChange={(e) => setPreserveGeo(e.target.checked)} />
            preserveElementGeometry: true
          </label>
          <div style={{ marginTop: 'auto', fontSize: 11, color: 'var(--text-faint)', fontFamily: 'var(--mono)', lineHeight: 1.65 }}>
            getElementTransform(el)：<br />
            <span style={{ color: preserveGeo ? '#E58A78' : '#9BC47F' }}>
              {preserveGeo
                ? 'matrix(1, 0, 0, 1, 0, 0) // 保留旧几何'
                : `matrix(${fmt(m.a)}, ${fmt(m.b)}, ${fmt(m.c)}, ${fmt(m.d)}, ${fmt(m.e)}, ${fmt(m.f)})`}
            </span>
          </div>
        </div>
        <div className="canvas-host" style={{ height: 380, border: 'none' }}>
          <canvas ref={canvasRef} style={{ width: '100%', height: 380, display: 'block' }} />
          <span className="canvas-hint">drawElementImage()</span>
        </div>
      </div>
      <div className="controls">
        <label>旋转
          <input type="range" min="-180" max="180" step="1" value={rot} onChange={(e) => setRot(+e.target.value)} />
          <span className="val">{rot}°</span>
        </label>
        <label>缩放
          <input type="range" min="0.5" max="1.5" step="0.01" value={scale} onChange={(e) => setScale(+e.target.value)} />
          <span className="val">{scale.toFixed(2)}×</span>
        </label>
        <label>倾斜
          <input type="range" min="-30" max="30" step="1" value={skew} onChange={(e) => setSkew(+e.target.value)} />
          <span className="val">{skew}°</span>
        </label>
      </div>
    </div>
  )
}
