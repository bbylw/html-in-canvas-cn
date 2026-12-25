import { useMemo, useState } from 'react'

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const JS_KW =
  'const|let|var|function|return|if|else|for|of|in|while|do|break|continue|new|await|async|import|from|export|default|class|extends|void|delete|typeof|instanceof|try|catch|finally|throw|switch|case|true|false|null|this|self|super|undefined|yield|static|get|set'
const IDL_KW =
  'partial|interface|attribute|dictionary|readonly|optional|required|boolean|double|float|long|unsigned|void|any|Promise|includes|mixin|typedef|enum|unrestricted|sequence|record|constructor|static|DOMString'

function highlightJsLike(text, kwPattern) {
  const re = new RegExp(
    `(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|\\b(${kwPattern})\\b|\\b([A-Z][A-Za-z0-9_]*)\\b|\\b(\\d+(?:\\.\\d+)?)\\b|([a-zA-Z_$][\\w$]*)(?=\\s*\\()`,
    'g'
  )
  let out = ''
  let last = 0
  let m
  while ((m = re.exec(text))) {
    out += esc(text.slice(last, m.index))
    if (m[1]) out += `<span class="tk-com">${esc(m[1])}</span>`
    else if (m[2]) out += `<span class="tk-str">${esc(m[2])}</span>`
    else if (m[3]) out += `<span class="tk-kw">${esc(m[3])}</span>`
    else if (m[4]) out += `<span class="tk-type">${esc(m[4])}</span>`
    else if (m[5]) out += `<span class="tk-num">${esc(m[5])}</span>`
    else if (m[6]) out += `<span class="tk-fn">${esc(m[6])}</span>`
    last = re.lastIndex
  }
  out += esc(text.slice(last))
  return out
}

function highlightTag(tagText) {
  if (tagText.startsWith('<!--')) return `<span class="tk-com">${esc(tagText)}</span>`
  if (/^<!DOCTYPE/i.test(tagText)) return `<span class="tk-kw">${esc(tagText)}</span>`
  const m = tagText.match(/^(<\/?)([a-zA-Z0-9:-]+)([\s\S]*?)(\/?>)$/)
  if (!m) return `<span class="tk-tag">${esc(tagText)}</span>`
  const [, open, name, rest, close] = m
  const restHtml = rest.replace(
    /([a-zA-Z_:][-a-zA-Z0-9:.]*)(\s*=\s*)?("[^"]*"|'[^']*'|[^\s>]+)?/g,
    (full, a1, eq, val) => {
      const v = val ? `<span class="tk-str">${esc(val)}</span>` : ''
      return `<span class="tk-attr">${esc(a1)}</span><span class="tk-punc">${esc(eq || '')}</span>${v}`
    }
  )
  return `<span class="tk-punc">${esc(open)}</span><span class="tk-tag">${esc(name)}</span>${restHtml}<span class="tk-punc">${esc(close)}</span>`
}

function highlightInlineHtml(text) {
  if (!text) return ''
  return highlightJsLike(text, 'const|let|var|function|return|if|else|new|await|async')
}

function highlightLines(code, lang) {
  const rawLines = code.replace(/\n$/, '').split('\n')
  const lines = []
  let inBlock = null

  for (const line of rawLines) {
    if (inBlock === 'html') {
      const end = line.indexOf('-->')
      if (end === -1) {
        lines.push(`<span class="tk-com">${esc(line)}</span>`)
        continue
      }
      lines.push(
        `<span class="tk-com">${esc(line.slice(0, end + 3))}</span>` + highlightInlineHtml(line.slice(end + 3))
      )
      inBlock = null
      continue
    }
    if (inBlock === 'js') {
      const end = line.indexOf('*/')
      if (end === -1) {
        lines.push(`<span class="tk-com">${esc(line)}</span>`)
        continue
      }
      lines.push(
        `<span class="tk-com">${esc(line.slice(0, end + 2))}</span>` +
          highlightJsLike(line.slice(end + 2), JS_KW)
      )
      inBlock = null
      continue
    }

    if (lang === 'html') {
      const re = /(<!--|<!DOCTYPE[^>]*>|<\/?[a-zA-Z][^>]*>)/g
      let out = ''
      let last = 0
      let m
      let openComment = false
      while ((m = re.exec(line))) {
        out += highlightInlineHtml(line.slice(last, m.index))
        const tok = m[0]
        if (tok === '<!--') {
          out += `<span class="tk-com">&lt;!--`
          const closeIdx = line.indexOf('-->', m.index + 4)
          if (closeIdx !== -1) {
            out += `${esc(line.slice(m.index + 4, closeIdx + 3))}</span>`
            re.lastIndex = closeIdx + 3
            last = closeIdx + 3
          } else {
            out += `${esc(line.slice(m.index + 4))}</span>`
            last = line.length
            openComment = true
            break
          }
        } else {
          out += highlightTag(tok)
          last = re.lastIndex
        }
      }
      if (!openComment) {
        const tail = line.slice(last)
        out += highlightInlineHtml(tail)
        if (inBlock !== 'html') lines.push(out || '')
      } else {
        lines.push(out || '')
        inBlock = 'html'
      }
    } else {
      const kw = lang === 'idl' ? IDL_KW : JS_KW
      if (line.includes('/*') && line.indexOf('*/', line.indexOf('/*') + 2) === -1) {
        const idx = line.indexOf('/*')
        lines.push(highlightJsLike(line.slice(0, idx), kw) + `<span class="tk-com">${esc(line.slice(idx))}</span>`)
        inBlock = 'js'
      } else {
        lines.push(highlightJsLike(line, kw) || '')
      }
    }
  }
  return lines
}

function legacyCopy(text) {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch { ok = false }
  document.body.removeChild(ta)
  return ok
}

const LANG_LABEL = { html: 'HTML', js: 'JS', idl: 'IDL' }

export default function CodeBlock({ code, lang = 'js', name = 'code.js', maxHeight }) {
  const [status, setStatus] = useState('idle')
  const [expanded, setExpanded] = useState(false)
  const lines = useMemo(() => highlightLines(code, lang), [code, lang])
  const collapsible = typeof maxHeight === 'number' && lines.length * 21 > maxHeight

  const copy = async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(code)
      ok = true
    } catch {
      ok = legacyCopy(code)
    }
    setStatus(ok ? 'ok' : 'fail')
    setTimeout(() => setStatus('idle'), 1800)
  }

  const style = maxHeight && !(collapsible && expanded) ? { maxHeight } : undefined

  return (
    <div className={`codeblock ${collapsible && !expanded ? 'clipped' : ''}`}>
      <div className="bar">
        <span className={`lang-badge lang-${lang}`}>{LANG_LABEL[lang] || lang.toUpperCase()}</span>
        <span className="name">{name}</span>
        <span className="line-count">{lines.length} 行</span>
        <button className={`copy ${status === 'ok' ? 'copied' : ''}`} onClick={copy} type="button" aria-live="polite">
          {status === 'ok' ? '已复制 ✓' : status === 'fail' ? '复制失败' : '复制'}
        </button>
      </div>
      <div className="code-scroll" style={style}>
        <pre aria-label={name}>
          <code>
            {lines.map((html, i) => (
              <span className="code-line" key={i}>
                <span className="ln" aria-hidden="true">{i + 1}</span>
                <span className="lc" dangerouslySetInnerHTML={{ __html: html || ' ' }} />
              </span>
            ))}
          </code>
        </pre>
      </div>
      {collapsible && (
        <button type="button" className="code-more" onClick={() => setExpanded((v) => !v)}>
          {expanded ? '收起代码' : `展开完整代码（共 ${lines.length} 行）`}
        </button>
      )}
    </div>
  )
}
