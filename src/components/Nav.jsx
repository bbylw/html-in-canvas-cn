import { useEffect, useState } from 'react'

const links = [
  { href: '#motivation', label: '动机' },
  { href: '#proposal', label: '五个原语' },
  { href: '#geometry', label: '几何同步' },
  { href: '#pipeline', label: '渲染管线' },
  { href: '#demo', label: '3D 实验' },
  { href: '#nested', label: '嵌套子树' },
  { href: '#demos', label: '在线演示' },
  { href: '#security', label: '安全' },
  { href: '#alt', label: '设计取舍' },
]

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id)
        })
      },
      { rootMargin: '-40% 0px -55% 0px' }
    )
    links.forEach((l) => {
      const el = document.getElementById(l.href.slice(1))
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <nav className={`nav ${scrolled ? 'scrolled' : ''}`} aria-label="主导航">
      <a className="brand" href="#top" onClick={() => setOpen(false)}>
        <span className="logo">&lt;/&gt;</span>
        <span>
          <b>HTML</b>-in-Canvas
        </span>
      </a>
      <div className="links">
        {links.map((l) => (
          <a key={l.href} href={l.href} className={active === l.href.slice(1) ? 'active' : ''}>
            {l.label}
          </a>
        ))}
      </div>
      <div className="nav-right">
        <a className="flag" href="https://github.com/WICG/html-in-canvas" target="_blank" rel="noreferrer">
          GitHub 仓库
        </a>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-label={open ? '关闭菜单' : '打开菜单'}
          onClick={() => setOpen((v) => !v)}
        >
          <span /><span /><span />
        </button>
      </div>
      {open && (
        <div className="mobile-menu">
          {links.map((l) => (
            <a key={l.href} href={l.href} className={active === l.href.slice(1) ? 'active' : ''} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <a href="https://github.com/WICG/html-in-canvas" target="_blank" rel="noreferrer">GitHub 仓库</a>
        </div>
      )}
    </nav>
  )
}
