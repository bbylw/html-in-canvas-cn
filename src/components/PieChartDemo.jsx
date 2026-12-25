import { useEffect, useRef, useState } from 'react'

// 镜像 README 的 pie-chart 演示：多行标签圆环图。
// 左右固定标签槽位避免文字裁切与相互重叠；hover 高亮不重置入场动画。
const DATA = [
  { label: '图表组件', sub: '图例 / 坐标轴', value: 32, color: '#E56A3C' },
  { label: '创意工具', sub: '富内容框', value: 24, color: '#F2A65A' },
  { label: '游戏内菜单', sub: 'HUD', value: 20, color: '#C2551F' },
  { label: '3D 表面', sub: 'HTML 纹理', value: 15, color: '#F2C078' },
  { label: '媒体导出', sub: '图片 / 视频', value: 9, color: '#86B06A' },
]

export default function PieChartDemo() {
  const ref = useRef(null)
  const [hovered, setHovered] = useState(-1)
  const hoverRef = useRef(-1)
  hoverRef.current = hovered

  useEffect(() => {
    const cv = ref.current
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const W = 640
    const H = 340
    cv.width = W * dpr
    cv.height = H * dpr
    const ctx = cv.getContext('2d')

    const cx = W / 2
    const cy = H / 2
    const R = 90
    const R_IN = 48
    const total = DATA.reduce((a, d) => a + d.value, 0)
    const t0 = performance.now()
    const lifts = DATA.map(() => 0)
    let raf

    let startA = -Math.PI / 2
    const slices = DATA.map((d, i) => {
      const ang = (d.value / total) * Math.PI * 2
      const s = { ...d, idx: i, start: startA, end: startA + ang, mid: startA + ang / 2 }
      startA += ang
      return s
    })
    const leftList = slices.filter((s) => Math.cos(s.mid) < 0).sort((a, b) => Math.sin(a.mid) - Math.sin(b.mid))
    const rightList = slices.filter((s) => Math.cos(s.mid) >= 0).sort((a, b) => Math.sin(a.mid) - Math.sin(b.mid))
    const slotY = (i, len) => (len === 1 ? [170] : len === 2 ? [88, 252] : len === 3 ? [66, 170, 274] : [48, 120, 220, 292])[i]
    const labelPos = {}
    leftList.forEach((s, i) => { labelPos[s.idx] = { side: 'left', y: slotY(i, leftList.length) } })
    rightList.forEach((s, i) => { labelPos[s.idx] = { side: 'right', y: slotY(i, rightList.length) } })

    const render = (now) => {
      const progress = Math.min(1, (now - t0) / 1100)
      const ease = 1 - Math.pow(1 - progress, 3)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      slices.forEach((s, i) => {
        const target = hoverRef.current === i ? 1 : 0
        lifts[i] += (target - lifts[i]) * 0.22
        const lift = lifts[i]
        const a0 = -Math.PI / 2 + (s.start + Math.PI / 2) * ease
        const a1 = -Math.PI / 2 + (s.end + Math.PI / 2) * ease
        const rad = R + lift * 7
        const ox = Math.cos(s.mid) * lift * 5
        const oy = Math.sin(s.mid) * lift * 5

        ctx.beginPath()
        ctx.arc(cx + ox, cy + oy, rad, a0, a1)
        ctx.arc(cx + ox, cy + oy, R_IN, a1, a0, true)
        ctx.closePath()
        ctx.fillStyle = s.color
        ctx.globalAlpha = 0.95 - (hoverRef.current !== -1 && !target ? 0.3 : 0)
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.strokeStyle = '#0B0907'
        ctx.lineWidth = 3
        ctx.stroke()

        if (progress >= 1) {
          const lp = labelPos[i]
          const rightSide = lp.side === 'right'
          const lx0 = cx + Math.cos(s.mid) * (R + 4)
          const ly0 = cy + Math.sin(s.mid) * (R + 4)
          const lx1 = cx + Math.cos(s.mid) * (R + 26)
          const ly1 = cy + Math.sin(s.mid) * (R + 26)
          const lx2 = rightSide ? cx + 146 : cx - 146
          const ly2 = lp.y

          ctx.beginPath()
          ctx.moveTo(lx0, ly0)
          ctx.lineTo(lx1, ly1)
          ctx.lineTo(lx2, ly2)
          ctx.strokeStyle = target || lift > 0.1 ? s.color : 'rgba(166,158,144,0.38)'
          ctx.lineWidth = 1 + lift * 1.2
          ctx.stroke()

          ctx.beginPath()
          ctx.arc(lx0, ly0, 2.5, 0, Math.PI * 2)
          ctx.fillStyle = s.color
          ctx.fill()

          const tx = rightSide ? lx2 + 10 : lx2 - 10
          ctx.textAlign = rightSide ? 'left' : 'right'
          ctx.textBaseline = 'middle'
          ctx.fillStyle = hoverRef.current === i ? '#F5F1E8' : '#DDD6C8'
          ctx.font = `${hoverRef.current === i ? 700 : 600} 15px "Noto Sans SC Variable", "Space Grotesk", sans-serif`
          ctx.fillText(s.label, tx, ly2 - 10)
          ctx.fillStyle = hoverRef.current === i ? '#F2A65A' : '#8E8577'
          ctx.font = '11.5px "Space Mono", monospace'
          ctx.fillText(`${s.sub} · ${s.value}%`, tx, ly2 + 12)
        }
      })

      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#8E8577'
      ctx.font = '10px "Space Mono", monospace'
      ctx.fillText('USE CASES', cx, cy - 11)
      ctx.fillStyle = '#F5F1E8'
      ctx.font = '700 22px "Space Grotesk", sans-serif'
      ctx.fillText(hoverRef.current >= 0 ? `${DATA[hoverRef.current].value}%` : '100%', cx, cy + 11)

      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)

    const pickAt = (e) => {
      const r = cv.getBoundingClientRect()
      const mx = ((e.clientX - r.left) / r.width) * W
      const my = ((e.clientY - r.top) / r.height) * H
      const dx = mx - cx
      const dy = my - cy
      const dist = Math.hypot(dx, dy)
      if (dist > R + 12 || dist < R_IN - 6) return -1
      let ang = Math.atan2(dy, dx)
      while (ang < -Math.PI / 2) ang += Math.PI * 2
      for (let i = 0; i < slices.length; i++) {
        if (ang >= slices[i].start && ang < slices[i].end) return i
      }
      return -1
    }

    const onMove = (e) => setHovered(pickAt(e))
    const onLeave = () => setHovered(-1)
    cv.addEventListener('pointermove', onMove)
    cv.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      cv.removeEventListener('pointermove', onMove)
      cv.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <div className="pie-wrap">
      <div className="canvas-host pie-canvas-host">
        <canvas ref={ref} style={{ width: '100%', height: 'auto', aspectRatio: '640 / 340', display: 'block', cursor: 'pointer' }} />
        <span className="canvas-hint">hover 扇区高亮</span>
      </div>
      <div className="pie-legend" role="group" aria-label="饼图图例">
        {DATA.map((d, i) => (
          <button
            type="button"
            key={d.label}
            className={`pie-legend-item ${hovered === i ? 'on' : ''}`}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(-1)}
            onFocus={() => setHovered(i)}
            onBlur={() => setHovered(-1)}
            onClick={() => setHovered(hovered === i ? -1 : i)}
          >
            <span className="pl-dot" style={{ background: d.color }} />
            <span className="pl-name">{d.label}</span>
            <span className="pl-val">{d.value}%</span>
          </button>
        ))}
      </div>
    </div>
  )
}
