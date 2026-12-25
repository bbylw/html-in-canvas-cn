import { useState, useRef } from 'react'
import CodeBlock from './CodeBlock'

export default function CodeTabs({ tabs }) {
  const [active, setActive] = useState(0)
  const refs = useRef([])
  const tab = tabs[active] || tabs[0]

  const onKeyDown = (e) => {
    let next = null
    if (e.key === 'ArrowRight') next = (active + 1) % tabs.length
    else if (e.key === 'ArrowLeft') next = (active - 1 + tabs.length) % tabs.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = tabs.length - 1
    if (next !== null) {
      e.preventDefault()
      setActive(next)
      refs.current[next]?.focus()
    }
  }

  return (
    <div className="code-tabs-wrap">
      <div className="code-tabs" role="tablist" aria-label="代码示例切换" onKeyDown={onKeyDown}>
        {tabs.map((t, i) => (
          <button
            key={t.name}
            ref={(el) => (refs.current[i] = el)}
            role="tab"
            id={`ctab-${i}`}
            aria-selected={active === i}
            aria-controls={`cpanel-${i}`}
            tabIndex={active === i ? 0 : -1}
            className={active === i ? 'on' : ''}
            onClick={() => setActive(i)}
            type="button"
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`cpanel-${active}`} aria-labelledby={`ctab-${active}`}>
        <CodeBlock code={tab.code} lang={tab.lang || 'html'} name={tab.name} />
      </div>
    </div>
  )
}
