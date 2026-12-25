import { useState } from 'react'
import CodeBlock from './CodeBlock'

export default function CodeTabs({ tabs }) {
  const [active, setActive] = useState(0)
  const tab = tabs[active] || tabs[0]
  return (
    <div className="code-tabs-wrap">
      <div className="seg code-tabs" role="tablist" aria-label="代码示例切换">
        {tabs.map((t, i) => (
          <button
            key={t.name}
            role="tab"
            aria-selected={active === i}
            className={active === i ? 'on' : ''}
            onClick={() => setActive(i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <CodeBlock code={tab.code} lang={tab.lang || 'html'} name={tab.name} />
    </div>
  )
}
