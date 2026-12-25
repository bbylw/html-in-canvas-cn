import { useEffect, useState } from 'react'

// 左侧章节索引标尺
const items = [
  { href: 'status', n: '00' },
  { href: 'motivation', n: '01' },
  { href: 'proposal', n: '02' },
  { href: 'geometry', n: '03' },
  { href: 'pipeline', n: '04' },
  { href: 'demo', n: '05' },
  { href: 'nested', n: '06' },
  { href: 'demos', n: '07' },
  { href: 'security', n: '08' },
  { href: 'alt', n: '09' },
  { href: 'authors', n: '10' },
]

export default function Rail() {
  const [active, setActive] = useState('')

  useEffect(() => {
    const onScroll = () => { if (window.scrollY < 260) setActive('') }
    window.addEventListener('scroll', onScroll, { passive: true })
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id)
        })
      },
      { rootMargin: '-40% 0px -55% 0px' }
    )
    items.forEach((l) => {
      const el = document.getElementById(l.href)
      if (el) obs.observe(el)
    })
    return () => { obs.disconnect(); window.removeEventListener('scroll', onScroll) }
  }, [])

  return (
    <nav className="rail" aria-label="章节索引">
      {items.map((l) => (
        <a key={l.href} href={`#${l.href}`} className={active === l.href ? 'active' : ''}>
          <span className="tick" />
          <span className="num">{l.n}</span>
        </a>
      ))}
    </nav>
  )
}
