import { useEffect, useRef, useState } from 'react'

// 本地复刻官方 Examples/nested-sparkles.html：
// 外层 #poem 是 drawable，内层 #sparkle 也是 drawable 时，drawElementImage(poem)
// 只绘制 poem 自身的 drawable 子树（不含 #sparkle），随后再单独定位绘制 #sparkle 并叠加星光。
export default function NestedSparklesDemo() {
  const canvasRef = useRef(null)
  const [nestedDrawable, setNestedDrawable] = useState(true)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [loop, setLoop] = useState(true)
  const [tick, setTick] = useState(0)
  const [sparkleCount, setSparkleCount] = useState(18)
  const stateRef = useRef({ nestedDrawable, offset, sparkleCount })
  stateRef.current = { nestedDrawable, offset, sparkleCount }

  // 几何位置（逻辑坐标 640×330）：第三行文本中 "And so are " 末尾后紧跟 "you"
  const getSparkleRect = (ox, oy) => ({
    x: ox + 176,
    y: oy + 166,
    width: 44,
    height: 34,
  })

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const W = 640
    const H = 330
    cv.width = W * dpr
    cv.height = H * dpr
    const ctx = cv.getContext('2d')

    const drawPoemLines = (originX, originY, excludeSparkle) => {
      const lines = [
        { t: 'Roses are red', bg: '#b3e5fc', align: 'left', w: 236 },
        { t: 'Violets are blue,', bg: '#f8bbd0', align: 'right', w: 268 },
        { t: 'Sugar is sweet', bg: '#b3e5fc', align: 'left', w: 230 },
      ]
      ctx.font = '700 22px "Noto Sans SC Variable", system-ui, sans-serif'
      lines.forEach((l, i) => {
        const x = originX + (l.align === 'right' ? 34 : 0)
        const y = originY + i * 54
        ctx.fillStyle = l.bg
        ctx.beginPath()
        ctx.roundRect(x, y, l.w, 42, 14)
        ctx.fill()
        ctx.fillStyle = '#0F171C'
        ctx.textAlign = l.align === 'left' ? 'left' : 'right'
        ctx.textBaseline = 'middle'
        ctx.fillText(l.t, l.align === 'left' ? x + 18 : x + l.w - 18, y + 22)
      })

      // 第 4 行：And so are [you]. —— 若 sparkle 是独立 drawable，则 poem 快照中留出空白
      const y4 = originY + 3 * 54
      ctx.fillStyle = '#f8bbd0'
      ctx.beginPath()
      ctx.roundRect(originX + 34, y4, 248, 42, 14)
      ctx.fill()
      ctx.fillStyle = '#0F171C'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.font = '600 22px "Noto Sans SC Variable", system-ui, sans-serif'
      ctx.fillText('And so are', originX + 52, y4 + 22)
      if (!excludeSparkle) {
        ctx.font = '800 23px "Noto Sans SC Variable", system-ui, sans-serif'
        ctx.fillText('you.', originX + 175, y4 + 22)
      } else {
        ctx.font = '800 23px "Noto Sans SC Variable", system-ui, sans-serif'
        ctx.fillText('.', originX + 222, y4 + 22)
      }
    }

    let raf = 0
    let lastPaint = 0
    const render = (now) => {
      const { nestedDrawable: nd, offset: off, sparkleCount: sc } = stateRef.current
      const ox = 120
      const oy = 56
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      // 背景网格
      ctx.strokeStyle = 'rgba(230,220,200,0.05)'
      ctx.lineWidth = 1
      for (let x = 0; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() }
      for (let y = 0; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }

      // 1) drawElementImage(poem, ox, oy) —— 只包含 poem 自身的 drawable 子树
      ctx.save()
      ctx.translate(0, 0)
      drawPoemLines(ox, oy, nd)
      ctx.restore()

      // 2) 星光粒子 + 单独绘制 #sparkle
      const rect = getSparkleRect(ox, oy)
      const rx = nd ? rect.x + off.x : rect.x
      const ry = nd ? rect.y + off.y : rect.y
      const t = now / 1000

      // 星光绘制在目标词周围（先粒子后文字，模拟 README 顺序）
      for (let i = 0; i < sc; i++) {
        const seed = i * 12.9898 + Math.floor(t * 14) * 78.233
        const rnd = (n) => { const s = Math.sin(seed + n * 37.7) * 43758.5453; return s - Math.floor(s) }
        const sx = rx - 8 + rnd(1) * (rect.width + 28)
        const sy = ry - 10 + rnd(2) * (rect.height + 20)
        const r = 1.2 + rnd(3) * 2.6
        ctx.fillStyle = nd ? 'rgba(255,255,255,0.95)' : 'rgba(229,106,60,0.55)'
        ctx.beginPath()
        ctx.arc(sx, sy, r, 0, Math.PI * 2)
        ctx.fill()
      }

      if (nd) {
        // 单独 drawElementImage(sparkle, rx - rect.x + ..., ...) —— 绘制内层子树
        ctx.save()
        ctx.font = '800 23px "Noto Sans SC Variable", system-ui, sans-serif'
        ctx.fillStyle = '#16110C'
        ctx.shadowColor = 'rgba(242,166,90,0.95)'
        ctx.shadowBlur = 8 + Math.sin(t * 6) * 3
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.fillText('you', rx, ry + rect.height / 2)
        ctx.restore()

        // 高亮嵌套 drawable 边界框
        ctx.save()
        ctx.strokeStyle = 'rgba(242,166,90,0.85)'
        ctx.setLineDash([4, 3])
        ctx.lineWidth = 1.5
        ctx.strokeRect(rect.x + off.x - 5, rect.y + off.y, rect.width + 8, rect.height)
        ctx.restore()
      }

      // 底部标注
      ctx.font = '11px "Space Mono", monospace'
      ctx.fillStyle = '#A69E90'
      ctx.textAlign = 'left'
      ctx.fillText(
        nd
          ? 'drawElementImage(poem) → 排除嵌套子树；再单独绘制 sparkle'
          : 'sparkle 无 drawable：已并入 poem 子树一起绘制',
        16,
        H - 16,
      )
      if (nd) {
        ctx.fillStyle = '#F2A65A'
        ctx.textAlign = 'right'
        ctx.fillText('changedElements: [#sparkle]', W - 16, H - 16)
      }

      if (loop || now - lastPaint < 120) {
        lastPaint = now
        raf = requestAnimationFrame(render)
      }
    }
    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [nestedDrawable, offset, sparkleCount, loop, tick])

  return (
    <div>
      <div className="split split-asym">
        <div className="canvas-host" style={{ minHeight: 330 }}>
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%', minHeight: 330, display: 'block', aspectRatio: '640 / 330' }} />
          <span className="canvas-hint">paint 事件 · 嵌套 drawable</span>
        </div>
        <div className="editor" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="seg-label">DOM 结构开关</span>
            <div className="seg">
              <button className={nestedDrawable ? 'on' : ''} onClick={() => setNestedDrawable(true)}>
                sparkle 带 drawable
              </button>
              <button className={!nestedDrawable ? 'on' : ''} onClick={() => setNestedDrawable(false)}>
                不带 drawable
              </button>
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--text-dim)', lineHeight: 1.7, fontFamily: 'var(--font)', textTransform: 'none', letterSpacing: 0 }}>
              {nestedDrawable ? (
                <>内层 <code className="inline-code">span</code> 也是 drawable：外层快照不含它，移动它的偏移只会单独重绘这块区域，周围星光来自第二次绘制。</>
              ) : (
                <>去掉 <code className="inline-code">drawable</code> 后，<code className="inline-code">you</code> 归入 poem 的 drawable 子树随之一并绘制；若再对 sparkle 单独调用 drawElementImage 将抛出异常。</>
              )}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label>
              内层偏移 X
              <input type="range" min="-90" max="120" disabled={!nestedDrawable} value={offset.x} onChange={(e) => setOffset({ ...offset, x: +e.target.value })} />
              <span className="val">{offset.x}px</span>
            </label>
            <label>
              内层偏移 Y
              <input type="range" min="-120" max="50" disabled={!nestedDrawable} value={offset.y} onChange={(e) => setOffset({ ...offset, y: +e.target.value })} />
              <span className="val">{offset.y}px</span>
            </label>
            <label>
              星光密度
              <input type="range" min="0" max="40" value={sparkleCount} onChange={(e) => setSparkleCount(+e.target.value)} />
              <span className="val">{sparkleCount}</span>
            </label>
          </div>
          <div className="seg">
            <button className={loop ? 'on' : ''} onClick={() => setLoop(true)}>requestPaint 循环</button>
            <button className={!loop ? 'on' : ''} onClick={() => setLoop(false)}>按需绘制</button>
          </div>
          {!loop && (
            <button className="btn ghost" style={{ padding: '8px 12px', fontSize: 12 }} onClick={() => setTick((v) => v + 1)}>
              canvas.requestPaint() 单帧
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
