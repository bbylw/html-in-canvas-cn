import { useEffect, useRef } from 'react'
import Nav from './components/Nav'
import Rail from './components/Rail'
import HeroCanvas from './components/HeroCanvas'
import SectionHeader from './components/SectionHeader'
import HTMLTextureStudio from './components/HTMLTextureStudio'
import HTMLCube from './components/HTMLCube'
import CanvasDrawDemo from './components/CanvasDrawDemo'
import HTMLPointCloud from './components/HTMLPointCloud'
import HTMLRelief from './components/HTMLRelief'
import RotatedTextDemo from './components/RotatedTextDemo'
import PieChartDemo from './components/PieChartDemo'
import NestedSparklesDemo from './components/NestedSparklesDemo'
import GeometrySyncDemo from './components/GeometrySyncDemo'
import CodeBlock from './components/CodeBlock'
import CodeTabs from './components/CodeTabs'
import { Reveal } from './lib/useReveal'
import * as D from './data/content'

function Hero() {
  return (
    <header className="hero wrap" id="top">
      <div className="hero-grid">
        <div className="hero-text">
          <div className="hero-badge">
            <span className="dot" />
            WICG 提案 · Living Explainer · 最新 API 模型
          </div>
          <h1>
            用 <span className="g">Canvas</span> 重新
            <br />
            定义 <span className="g">HTML</span> 的渲染
          </h1>
          <p className="sub">
            通过 <code className="inline-code">content="drawable"</code>、<code className="inline-code">drawable</code>、
            <code className="inline-code">paint</code>、<code className="inline-code">drawElementImage</code> 与{' '}
            <code className="inline-code">updateElementGeometry</code> 五个原语，把带样式的真实排版渲染进 2D、WebGL 与 WebGPU 画布，同时保留 DOM 语义与交互。
          </p>
          <div className="hero-actions">
            <a className="btn primary" href="#proposal">查看五个原语</a>
            <a className="btn ghost" href="#geometry">几何同步演示</a>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <div className="n accent">5</div>
              <div className="l">核心原语</div>
            </div>
            <div className="stat">
              <div className="n">3</div>
              <div className="l">2D · WebGL · WebGPU</div>
            </div>
            <div className="stat">
              <div className="n">DOM</div>
              <div className="l">几何 · 命中 · 无障碍</div>
            </div>
          </div>
        </div>
        <div className="hero-stage">
          <HeroCanvas />
          <div className="reticle">
            <span className="label">VIEWPORT · drawElementImage</span>
          </div>
        </div>
      </div>
      <div className="scroll-hint" aria-hidden="true">
        <span>SCROLL</span>
        <span className="line" />
      </div>
    </header>
  )
}

function DemoArt({ kind }) {
  return (
    <div className={`demo-art art-${kind}`} aria-hidden="true">
      {kind === 'text' && (
        <svg viewBox="0 0 240 64" fill="none">
          <path d="M0 16h240M0 32h240M0 48h240" stroke="rgba(230,220,200,0.06)" />
          <g transform="rotate(-8 120 32)">
            <rect x="52" y="14" width="136" height="7" rx="3.5" fill="#E56A3C" />
            <rect x="66" y="26" width="108" height="6" rx="3" fill="#F2A65A" opacity="0.85" />
            <rect x="82" y="37" width="76" height="5" rx="2.5" fill="#F8C489" opacity="0.65" />
          </g>
        </svg>
      )}
      {kind === 'pie' && (
        <svg viewBox="0 0 240 64" fill="none">
          <circle cx="120" cy="32" r="22" stroke="#E56A3C" strokeWidth="12" strokeDasharray="82 56" transform="rotate(-90 120 32)" />
          <circle cx="120" cy="32" r="22" stroke="#F2A65A" strokeWidth="12" strokeDasharray="54 84" strokeDashoffset="-83" transform="rotate(-90 120 32)" />
          <circle cx="120" cy="32" r="22" stroke="#86B06A" strokeWidth="12" strokeDasharray="40 98" strokeDashoffset="-138" transform="rotate(-90 120 32)" />
          <path d="M142 22h32M142 32h42M98 46H64" stroke="rgba(230,220,200,0.28)" />
        </svg>
      )}
      {kind === 'jelly' && (
        <svg viewBox="0 0 240 64" fill="none">
          {Array.from({ length: 8 }).map((_, i) => (
            <rect key={i} x={46 + i * 19} y={24 + (i % 3 === 1 ? -8 : i % 3 === 2 ? 5 : 0)} width="14" height="14" rx="3" fill={i === 2 ? '#E56A3C' : i === 5 ? '#F2A65A' : 'rgba(230,220,200,0.16)'} />
          ))}
        </svg>
      )}
      {kind === 'flip' && (
        <svg viewBox="0 0 240 64" fill="none">
          <path d="M98 14l28 6v34l-28-6z" fill="rgba(229,106,60,0.25)" stroke="#E56A3C" />
          <path d="M134 20l24-5v30l-24 5z" fill="rgba(242,166,90,0.16)" stroke="#F2A65A" strokeDasharray="3 2" />
          <path d="M106 25l12 2M106 32l12 2" stroke="#F8C489" />
        </svg>
      )}
      {kind === 'sparkles' && (
        <svg viewBox="0 0 240 64" fill="none">
          <rect x="72" y="12" width="96" height="40" rx="5" stroke="rgba(230,220,200,0.28)" strokeDasharray="4 3" />
          <rect x="104" y="22" width="34" height="20" rx="3" fill="rgba(229,106,60,0.18)" stroke="#E56A3C" />
          <circle cx="98" cy="20" r="2" fill="#F2A65A" /><circle cx="146" cy="28" r="2.5" fill="#F8C489" /><circle cx="134" cy="48" r="1.8" fill="#F2A65A" /><circle cx="88" cy="44" r="1.6" fill="#E56A3C" />
        </svg>
      )}
      {kind === 'three' && (
        <svg viewBox="0 0 240 64" fill="none" stroke="#E56A3C" strokeWidth="1.3">
          <path d="M120 10l26 14v22l-26 12-26-12V24z" fill="rgba(229,106,60,0.08)" />
          <path d="M94 24l26 12 26-12M120 36v22" stroke="#F2A65A" />
        </svg>
      )}
    </div>
  )
}

// 将文本中的 <tag> / CSS 属性名安全渲染为行内 code（不使用 innerHTML）
function withInlineCode(str) {
  const parts = str.split(/(<[a-zA-Z][^>]*>|background-image|clip-path|forced-colors|url)/g)
  return parts.map((p, i) =>
    /^<[^>]+>$/.test(p) || ['background-image', 'clip-path', 'forced-colors', 'url'].includes(p)
      ? <code key={i} className="inline-code">{p}</code>
      : p
  )
}

export default function App() {
  const progressRef = useRef(null)
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      const p = max > 0 ? (h.scrollTop / max) * 100 : 0
      if (progressRef.current) progressRef.current.style.width = p + '%'
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const codeTabs = [
    { label: '基础示例', name: 'basic-example.html', lang: 'html', code: D.basicExample },
    { label: '嵌套 drawable', name: 'nested-sparkles.html', lang: 'html', code: D.nestedSparklesHtml },
    { label: 'OffscreenCanvas + Worker', name: 'offscreen-example.html', lang: 'html', code: D.offscreenExample },
    { label: 'WebGL 几何同步', name: 'webGL-updateElementGeometry.js', lang: 'js', code: D.webglGeometrySnippet },
    { label: 'WebGL 纹理上传', name: 'webGL-texElementSubImage2D.js', lang: 'js', code: D.webglTextureSnippet },
  ]
  const artKinds = ['text', 'pie', 'jelly', 'flip', 'sparkles']

  return (
    <>
      <div className="ambient" />
      <div className="ambient-grid" />
      <div className="grain" />
      <div className="scroll-progress" ref={progressRef} />
      <Nav />
      <Rail />
      <Hero />

      {/* 状态与 API 演进 */}
      <Reveal as="section" className="wrap section-compact" id="status">
        <div className="card status-card" style={{ borderColor: 'var(--border-strong)' }}>
          <div className="status-top">
            <span className="eyebrow" style={{ marginBottom: 0 }}>状态与演进</span>
            <span className="mono-tag">W3C WICG · Living Explainer</span>
          </div>
          <p className="status-text">{D.meta.status}</p>
          <div className="migration">
            <div className="migration-title">规范演进速查：从早期 layoutsubtree 到当前五个原语</div>
            <div className="migration-head">
              <span>早期写法</span>
              <span>当前写法</span>
              <span>变更说明</span>
            </div>
            {D.apiMigration.map((m) => (
              <div className="migration-row" key={m.before}>
                <code className="m-old">{m.before}</code>
                <code className="m-new">{m.after}</code>
                <span className="m-note">{m.note}</span>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* 动机 */}
      <section className="wrap" id="motivation">
        <SectionHeader
          index="01"
          eyebrow="动机"
          title="为什么需要它？"
          lead={D.motivationIntro}
        />
        <div className="usecase-grid" style={{ marginTop: 28 }}>
          {D.useCases.map((u) => (
            <div className="card use-case" key={u.h}>
              <div className="ic">{u.ic}</div>
              <div>
                <h4>{u.h}</h4>
                <p>{u.p}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 提案方案：五个原语 */}
      <section className="wrap" id="proposal">
        <SectionHeader
          index="02"
          eyebrow="提案方案"
          title="五个核心原语"
          lead="方案围绕 canvas 布局、绘制能力、DOM 到 canvas 的同步渲染事件，以及 canvas 到 DOM 的几何更新能力引入五个原语。"
        />
        <div className="card prim-card" style={{ marginTop: 24 }}>
          {D.primitives.map((p) => (
            <div className="primitive" key={p.idx}>
              <div className="idx">0{p.idx}</div>
              <div className="prim-body">
                <div className="prim-head">
                  <h3 dangerouslySetInnerHTML={{ __html: p.title }} />
                  <code className="prim-sig">{p.code}</code>
                </div>
                <p dangerouslySetInnerHTML={{ __html: p.body }} />
                {p.list && (
                  <ul>
                    {p.list.map((li, i) => (
                      <li key={i} dangerouslySetInnerHTML={{ __html: li }} />
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 几何同步与可访问性 */}
      <section className="wrap" id="geometry">
        <SectionHeader
          index="03"
          eyebrow="几何同步与可访问性"
          title="画到哪里，语义和点击就在哪里"
          lead="绘制只决定像素，canvasTransform 与 canvasClip 决定 DOM 位置、命中测试与可访问性几何。2D 的 drawElementImage 默认自动同步；3D 上下文必须显式调用 updateElementGeometry。下方可亲手制造“画位置与几何位置错位”，观察命中测试和 Accessibility Tree 的变化。"
        />
        <div className="demo">
          <div className="head">
            <span className="tag">Primitive 05 · updateElementGeometry</span>
            <h4>几何、命中测试与可访问性同步模拟</h4>
            <p>DOMRect · DOMMatrix · inert · aria-hidden</p>
          </div>
          <div className="body">
            <GeometrySyncDemo />
          </div>
        </div>
        <div className="callout">
          <span className="ic">A11Y</span>
          <p>
            <b>可访问性规则：</b><code className="inline-code">content="drawable"</code> 下的内容像普通 DOM 一样暴露给无障碍树（除非使用{' '}
            <code className="inline-code">aria-hidden="true"</code>、<code className="inline-code">inert</code>）。若某个 drawable 元素未更新几何，它和它的子树仍保留语义，但会被报告为“没有几何信息”，辅助技术可据此过滤。焦点框与插入符等可访问性指示器会随 <code className="inline-code">drawElementImage</code> 一并绘制。隐藏视图或未再绘制的内容应及时从 DOM 移除或加上无障碍隐藏原语。
          </p>
        </div>

        <h3 className="sub-title">保留 figure / image / caption 语义的绘制</h3>
        <p className="lead sub-lead">
          将 <code className="inline-code">img</code> 与 <code className="inline-code">figcaption</code> 分别标为 drawable 并分开绘制，<code className="inline-code">figure</code> 的语义依然完整保留；默认参数下两次绘制都会自动同步各自的几何信息。
        </p>
        <CodeBlock code={D.a11yExample} lang="html" name="accessibility-figure.html" maxHeight={360} />
      </section>

      {/* 实时渲染管线 */}
      <section className="wrap" id="pipeline">
        <SectionHeader
          index="04"
          eyebrow="核心演示"
          title="实时 HTML → WebGL 渲染管线"
          lead="WebGL 对应的原语是 texElementSubImage2D：先用 getElementImageDefaultSize 预分配纹理尺寸，再把 drawable 子树快照上传到纹理。左侧源内容 × 6 种几何体全部运行时可切换，可拖动旋转。"
        />
        <HTMLTextureStudio />
      </section>

      {/* 3D 立方体与像素几何 */}
      <section className="wrap" id="demo">
        <SectionHeader
          index="05"
          eyebrow="3D 上下文与像素几何"
          title="把 HTML 子树放进三维场景"
          lead="立方体的六个面分别展示五个原语与 ElementImage 跨线程机制，均为实时绘制的富内容纹理（叠加边缘辉光着色器与线框）。拖动旋转（含惯性），点击任意面或下方按钮将其聚焦到正前方。"
        />
        <div className="demo">
          <div className="head">
            <span className="tag">three.js · CanvasTexture + ShaderMaterial</span>
            <h4>五原语立方体</h4>
            <p>对应 texElementSubImage2D / drawElementImageToTexture</p>
          </div>
          <div className="body">
            <HTMLCube />
          </div>
        </div>

        <h3 className="sub-title">HTML 像素 → 3D 几何</h3>
        <p className="lead sub-lead">
          栅格化后的 HTML 不只可作彩色纹理：逐像素采样可重建为发光点云（支持预设间平滑变形与鼠标交互），其亮度也可作为位移高度场（配合法线贴图与可调光照），由真实光照雕刻出浮雕。
        </p>
        <div className="split" style={{ marginTop: 24, alignItems: 'stretch' }}>
          <div className="demo demo-col">
            <div className="head">
              <span className="tag">THREE.Points · 像素采样</span>
              <h4>HTML 点云</h4>
            </div>
            <div className="body body-flex">
              <HTMLPointCloud />
            </div>
          </div>
          <div className="demo demo-col">
            <div className="head">
              <span className="tag">displacementMap + normalMap</span>
              <h4>HTML 浮雕</h4>
            </div>
            <div className="body body-flex">
              <HTMLRelief />
            </div>
          </div>
        </div>

        <h3 className="sub-title">2D 路径：drawElementImage 与变换矩阵</h3>
        <p className="lead sub-lead">
          编辑左侧内容实时生成新的 drawable 快照，右侧在 canvas 变换矩阵下绘制。开启 preserveElementGeometry 可观察绘制移动后 DOM 几何停留在旧位置的效果。
        </p>
        <div className="demo">
          <div className="head">
            <span className="tag">Canvas2D · 实时栅格化 · DOMMatrix</span>
            <h4>drawElementImage 变换与几何</h4>
            <p>旋转 / 缩放 / 倾斜 / preserveElementGeometry</p>
          </div>
          <div className="body">
            <CanvasDrawDemo />
          </div>
        </div>
      </section>

      {/* 嵌套 drawable 与代码示例 */}
      <section className="wrap" id="nested">
        <SectionHeader
          index="06"
          eyebrow="嵌套子树与代码"
          title="嵌套 drawable 与完整代码示例"
          lead="drawable 可以嵌套：一个 drawable 的“子树”只包含它自己与其非 drawable 后代。上方演示对应提案新增的 nested-sparkles 示例——试着关掉内层 span 的 drawable，看它如何并入外层快照。"
        />
        <div className="demo">
          <div className="head">
            <span className="tag">drawable subtree · requestPaint()</span>
            <h4>嵌套 drawable 星光演示</h4>
            <p>对照 nested-sparkles.html</p>
          </div>
          <div className="body">
            <NestedSparklesDemo />
          </div>
        </div>

        <h3 className="sub-title">规范代码示例与 WebGL 关键实现</h3>
        <p className="lead sub-lead">
          以下 HTML / JS 代码直接取自提案 README 与官方 Examples 源码，可点击 Tab 切换查阅完整实现。
        </p>
        <CodeTabs tabs={codeTabs} />

        <h3 className="sub-title">IDL 变更</h3>
        <p className="lead sub-lead">
          涵盖 <code className="inline-code">HTMLCanvasElement</code>、<code className="inline-code">OffscreenCanvas</code>、<code className="inline-code">CanvasDrawElementImage</code>、WebGL、WebGPU、<code className="inline-code">CanvasPaintEvent</code>、<code className="inline-code">ElementImage</code> 与 <code className="inline-code">ElementGeometryUpdateEvent</code>。
        </p>
        <CodeBlock code={D.idlExample} lang="idl" name="idl.webidl" maxHeight={460} />
      </section>

      {/* 官方演示画廊 */}
      <section className="wrap" id="demos">
        <SectionHeader
          index="07"
          eyebrow="演示"
          title="官方在线演示与本地交互复刻"
          lead="以下五个在线演示均来自提案 README，点击可直接在支持该特性的浏览器中运行；底部两个为可直接交互的本地复刻。"
        />
        <div className="grid grid-3 demos-gallery">
          {D.demos.map((d, i) => (
            <div className="card demo-card" key={d.h}>
              <DemoArt kind={artKinds[i]} />
              <div className="demo-card-body">
                <div className="demo-card-top">
                  <span className="mono-tag">{d.tag}</span>
                  <span className="demo-num">0{i + 1}</span>
                </div>
                <h4>{d.h}</h4>
                <p>{d.p}</p>
                <div className="demo-links">
                  <a href={d.live} target="_blank" rel="noreferrer" className="demo-link primary">在线演示</a>
                  <a href={d.src} target="_blank" rel="noreferrer" className="demo-link">查看源码</a>
                </div>
              </div>
            </div>
          ))}
          <div className="card demo-card">
            <DemoArt kind="three" />
            <div className="demo-card-body">
              <div className="demo-card-top">
                <span className="mono-tag">three.js</span>
                <span className="demo-num">06</span>
              </div>
              <h4>three.js 实验性扩展</h4>
              <p>同一 WebGL 思路的 three.js 实验性扩展演示，以及对应的 Pull Request #31233 背景讨论。</p>
              <div className="demo-links">
                <a href="https://raw.githack.com/mrdoob/three.js/htmltexture/examples/webgl_materials_texture_html.html" target="_blank" rel="noreferrer" className="demo-link primary">在线演示</a>
                <a href="https://github.com/mrdoob/three.js/pull/31233" target="_blank" rel="noreferrer" className="demo-link">PR #31233</a>
              </div>
            </div>
          </div>
        </div>

        <div className="split" style={{ marginTop: 24 }}>
          <div className="demo">
            <div className="head">
              <span className="tag">drawElementImage · 鼠标交互</span>
              <h4>旋转的复杂文本</h4>
            </div>
            <div className="body">
              <RotatedTextDemo />
            </div>
          </div>
          <div className="demo">
            <div className="head">
              <span className="tag">drawElementImage · hover 高亮</span>
              <h4>带多行标签的饼图</h4>
            </div>
            <div className="body">
              <PieChartDemo />
            </div>
          </div>
        </div>
      </section>

      {/* 安全 */}
      <section className="wrap" id="security">
        <SectionHeader
          index="08"
          eyebrow="允许回读的渲染"
          title="安全与隐私"
          lead="drawElementImage 及其他绘制元素快照的方法（以及 paint 事件）不得泄露任何在作者脚本中原本无法观测到的安全或隐私敏感信息。这一概念称为允许回读的渲染（read-back-allowed rendering），因为像素回读在 WebGL 和 WebGPU 中始终可行。绘制（像素回读、计时攻击）与失效通知（onpaint）都通过排除敏感信息来防泄露。"
        />
        <div className="sec-list">
          <div className="sec-item">
            <h5><span className="badge no">排除</span>绘制与失效时剔除的敏感信息</h5>
            <ul>
              {D.sensitiveExcluded.map((s, i) => (
                <li key={i}>{withInlineCode(s)}</li>
              ))}
            </ul>
          </div>
          <div className="sec-item">
            <h5><span className="badge ok">允许</span>不视为敏感的新信息</h5>
            <ul>
              {D.sensitiveAllowed.map((s, i) => (
                <li key={i}>{withInlineCode(s)}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="callout" style={{ marginTop: 18 }}>
          <span className="ic">SEC</span>
          <p>
            <b>安全与隐私问卷：</b>提案仓库另附独立的 <a href="https://github.com/WICG/html-in-canvas/blob/main/security-privacy-questionnaire.md" target="_blank" rel="noreferrer" className="text-link">Security and Privacy Questionnaire</a>，逐项回答 W3C 安全与隐私自评问题。
          </p>
        </div>
      </section>

      {/* 设计取舍 */}
      <section className="wrap" id="alt">
        <SectionHeader
          index="09"
          eyebrow="曾考虑的替代方案"
          title="paint 事件触发时机"
          lead="paint 事件被集成进 update-the-rendering，使 canvas 更新与 DOM 同步。规范比较了在 resize observer 时机、Paint 步骤后立即触发（含/不含循环回样式重算）等多个位置，最终选定方案 C。"
        />
        <div className="timing-strip" aria-label="paint 事件触发位置示意">
          <span className="ts-step">样式与布局更新</span>
          <span className="ts-link" aria-hidden="true" />
          <span className="ts-step">IntersectionObserver</span>
          <span className="ts-link" aria-hidden="true" />
          <span className="ts-step on">paint 事件 · 方案 C</span>
          <span className="ts-link" aria-hidden="true" />
          <span className="ts-step">显示列表与合成</span>
        </div>
        {D.alternatives.map((a) => (
          <div className={`alt ${a.chosen ? 'chosen-card' : ''}`} key={a.id}>
            <div className="alt-badge">
              <span className={`pick ${a.chosen ? 'chosen' : 'other'}`}>
                {a.chosen ? '✓ 已采用' : `方案 ${a.id}`}
              </span>
            </div>
            <div className="alt-content">
              <h4>{a.title}</h4>
              <p>{a.body}</p>
            </div>
          </div>
        ))}
        <div className="grid grid-2" style={{ marginTop: 16 }}>
          <div className="card">
            <span className="eyebrow" style={{ marginBottom: 10 }}>曾考虑：Worker 多线程特效</span>
            <p className="card-note">
              将 drawable 快照发送到 Worker 线程渲染到 OffscreenCanvas。但这要求滚动和动画更新时能同步调用 JavaScript，对在受限进程中执行线程化滚动更新的浏览器架构而言难以实现。
            </p>
          </div>
          <div className="card">
            <span className="eyebrow" style={{ marginBottom: 10 }}>未来考虑：自动更新的 canvas</span>
            <p className="card-note">{D.future}</p>
          </div>
        </div>
      </section>

      {/* 作者 */}
      <section className="wrap" id="authors">
        <SectionHeader index="10" eyebrow="作者" title="提案作者" />
        <div className="authors-grid">
          {D.authors.map((a, i) => (
            <a className="author" key={a.em} href={`mailto:${a.em}`}>
              <div className={`av av-${i % 4}`}>{a.nm.charAt(0)}</div>
              <div className="author-meta">
                <div className="nm">{a.nm}</div>
                <div className="em">{a.em}</div>
              </div>
            </a>
          ))}
        </div>
      </section>

      <footer>
        <div className="wrap footer-grid">
          <div className="footer-brand">
            <div className="footer-title">HTML-in-Canvas</div>
            <p>依据 WICG 提案 README 与示例构建 · React + Three.js · 交互演示使用 Canvas 2D 与像素纹理模拟 drawElementImage 管线。</p>
          </div>
          <div className="footer-col">
            <span className="tree-label">快速跳转</span>
            <div className="footer-links">
              <a href="#proposal">五个原语</a>
              <a href="#geometry">几何同步</a>
              <a href="#demo">3D 实验</a>
              <a href="#nested">代码示例</a>
            </div>
          </div>
          <div className="footer-col">
            <span className="tree-label">相关链接</span>
            <div className="footer-links">
              <a href="https://github.com/WICG/html-in-canvas" target="_blank" rel="noreferrer">WICG 仓库</a>
              <a href="https://github.com/bbylw/html-in-canvas-cn" target="_blank" rel="noreferrer">本站仓库</a>
              <a href="#top">返回顶部</a>
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
