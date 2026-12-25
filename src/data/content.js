// 提案内容的结构化数据（跟随 WICG/html-in-canvas README 最新 API）
import {
  basicExample,
  offscreenExample,
  idlExample,
  a11yExample,
  nestedSparklesHtml,
  webglGeometrySnippet,
  webglTextureSnippet,
} from './snippets'

export { basicExample, offscreenExample, idlExample, a11yExample, nestedSparklesHtml, webglGeometrySnippet, webglTextureSnippet }

export const meta = {
  title: 'HTML-in-Canvas',
  status: '这是一个持续更新的解释性文档（living explainer），会随着我们收到的反馈不断更新。',
}

export const motivationIntro =
  '目前没有 Web API 能够轻松地将复杂的文本及其它内容排版后渲染进 <canvas>。因此，基于 <canvas> 的内容在可访问性、国际化、性能和质量上都存在不足。'

export const useCases = [
  { ic: 'T', h: 'Canvas 中带样式的排版内容', p: '图表组件（图例、坐标轴等）、创意工具中的富内容框、游戏内菜单，都强烈需要更好的带样式文本支持。' },
  { ic: 'A', h: '可访问性改进', p: '维护可访问的 canvas 体验不再依赖手动同步辅助 DOM 子树与绘制调用，drawable 子树直接进入可访问性树。' },
  { ic: 'S', h: '将 HTML 元素与特效组合', p: '不局限于 filters、backdrop-filter、mix-blend-mode，而是把通用的 WebGL 着色器直接用于 HTML。' },
  { ic: '3D', h: '在 3D 上下文中渲染 HTML', p: '网站和游戏的 3D 部分需要在 3D 场景中的表面上渲染丰富的 2D 内容，如菜单、卡片与 HUD。' },
  { ic: 'M', h: '媒体导出', p: '把排版好的 HTML 内容导出为图片或视频，并支持 Worker 线程中的 OffscreenCanvas 绘制。' },
]

// 规范演进：旧写法 -> 当前写法（帮助读者从 layoutsubtree 时代迁移）
export const apiMigration = [
  { before: 'layoutsubtree 属性', after: 'content="drawable"', note: 'canvas 的 content 属性取值 fallback（默认）或 drawable，直接子元素块化并静态定位' },
  { before: '直接子元素自动可绘制', after: 'drawable 属性（可嵌套）', note: '只有带 drawable 的元素可被绘制；drawable 子树不包含嵌套 drawable' },
  { before: 'drawElementImage 返回 transform', after: '自动 updateElementGeometry', note: 'drawElementImage 返回 void；默认自动更新几何，可用 preserveElementGeometry: true 关闭' },
  { before: 'element.style.transform 回写', after: 'canvasTransform / canvasClip', note: '用 DOMMatrix 与 DOMRect 描述命中测试和可访问性几何，不影响渲染本身' },
  { before: 'texElementImage2D', after: 'texElementSubImage2D', note: '配合 getElementImageDefaultSize 预分配纹理，再局部上传元素快照' },
  { before: '隐式可访问性位置', after: '显式可访问性模型', note: '未更新几何的子树仍保留语义但不含位置；隐藏视图应设 inert 或 aria-hidden' },
]

export const primitives = [
  {
    idx: 1,
    title: 'canvas 的 <code>content</code> 属性',
    code: 'content="drawable"',
    body:
      '<code>&lt;canvas&gt;</code> 上的 <code>content</code> 属性接受 <code>fallback</code>（默认，后代作为回退内容）和 <code>drawable</code>（让后代参与布局）两个值。canvas 会使直接子元素块化并以静态定位布局。',
    list: [
      '初始状态下后代不可命中测试，可访问性树中也还没有几何信息。',
      '后代遵循普通 DOM 的无障碍原语，例如 aria-hidden="true"、inert。',
    ],
  },
  {
    idx: 2,
    title: '<code>drawable</code> 属性',
    code: 'drawable',
    body:
      '绘制 canvas 后代元素的必要条件。它隐含 <code>isolation: isolate</code>，并使元素成为所有后代的包含块（containing block）。',
    list: [
      'drawable 元素可以嵌套：drawable 子树包含该元素及其后代，但不包含内部的嵌套 drawable 子树。',
      '对某个 drawable 调用 drawElementImage 时，只绘制它自己的子树；嵌套 drawable 可以单独定位绘制。',
    ],
  },
  {
    idx: 3,
    title: '<code>paint</code> 事件',
    code: 'paint / requestPaint()',
    body:
      '每次渲染更新都会记录所有 <code>drawable</code> 元素（含其子树）的渲染命令快照。当快照绘制结果会变化时，canvas 必须触发 <code>paint</code> 事件，通过 <code>event.changedElements</code> 给出变化的元素列表。',
    list: [
      '时机：紧接在 update-the-rendering 的交集观察器（intersection observer）步骤之后触发。',
      '顺序：按逆文档顺序（子框架先于父文档）与文档内逆树顺序触发，确保后代先于祖先绘制。',
      '在 paint 中的 canvas 绘制命令进入当前渲染更新；其中的 DOM 修改要到下一次渲染更新才生效。',
      '调用 requestPaint() 可让下一次渲染机会必定触发一次 paint（类似 requestAnimationFrame）。',
    ],
  },
  {
    idx: 4,
    title: '<code>drawElementImage</code> 与三端纹理绘制',
    code: 'drawElementImage()',
    body:
      '将 <code>drawable</code> 元素及其子树的最近快照绘制到 2D canvas，起点为 CSS 变换前的边框盒。支持可选源矩形与目标矩形参数，源矩形可做外扩（outset）裁剪或纳入墨迹溢出。',
    list: [
      '2D：ctx.drawElementImage(elementOrImage, ...)，支持四种参数重载与 DrawElementImageOptions。',
      'WebGL：texElementSubImage2D(target, level, xoffset, yoffset, element, config?)。',
      'WebGPU：queue.drawElementImageToTexture(source, destination)。',
      '默认尺寸：getElementImageDefaultSize(element) 返回 canvas 网格坐标下的 { width, height }，用于预分配纹理。',
      '跨线程：captureElementImage(el) 返回可 Transferable 的 ElementImage（用 close() 释放），可传到 Worker 画入 OffscreenCanvas。',
      '异常：元素没有 drawable 属性、初始快照尚未记录、或属于其他 canvas 祖先时抛出异常。',
    ],
  },
  {
    idx: 5,
    title: 'DOM 与绘制同步：<code>updateElementGeometry</code>',
    code: 'updateElementGeometry()',
    body:
      '把元素的 canvas 绘制位置同步给命中测试与可访问性系统。2D 的 <code>drawElementImage</code> 默认自动调用它；3D 上下文需要显式调用，并可配合 <code>clearElementGeometry</code> 清除。',
    list: [
      'canvasTransform（DOMMatrix）：把 CSS 变换前的边框盒映射到 canvas 绘制位置；不用于渲染，修改它不会触发 paint。',
      'canvasClip（DOMRect）：canvasTransform 坐标系中的命中测试裁剪区域，适合只绘制元素一部分的场景。',
      'preserveHitTestOrder：为 true 且元素已在命中测试栈中时保持不动，否则置顶。',
      'preserveElementGeometry: true：传给 drawElementImage，禁用自动几何更新。',
      '异步与批处理：OffscreenCanvas 的几何更新通过微任务批处理，完成后在 HTMLCanvasElement 上触发 elementgeometryupdate 事件；Worker 只能传 ElementImage。',
      '查询当前变换：getElementTransform(element) 返回当前的 DOMMatrix（未设置时为单位矩阵）。',
    ],
  },
]

export const demos = [
  {
    h: '旋转的复杂文本',
    p: '使用 drawElementImage API 绘制旋转后的复杂文本。',
    tag: 'drawElementImage',
    live: 'https://wicg.github.io/html-in-canvas/Examples/complex-text.html',
    src: 'https://github.com/WICG/html-in-canvas/blob/main/Examples/complex-text.html',
  },
  {
    h: '带多行标签的饼图',
    p: '使用 drawElementImage API 绘制带多行标签的饼图。',
    tag: 'drawElementImage',
    live: 'https://wicg.github.io/html-in-canvas/Examples/pie-chart.html',
    src: 'https://github.com/WICG/html-in-canvas/blob/main/Examples/pie-chart.html',
  },
  {
    h: 'WebGPU 果冻滑块',
    p: '使用 WebGPU 的 drawElementImageToTexture API 在果冻滑块下方绘制一个 div。',
    tag: 'WebGPU',
    live: 'https://wicg.github.io/html-in-canvas/Examples/webgpu-jelly-slider/',
    src: 'https://github.com/WICG/html-in-canvas/tree/main/Examples/webgpu-jelly-slider',
  },
  {
    h: 'WebGL 多语言翻卡',
    p: '使用 WebGL 的 texElementSubImage2D API 将 HTML 绘制到 3D 卡片上，并处理翻转与 inert 状态。',
    tag: 'WebGL',
    live: 'https://wicg.github.io/html-in-canvas/Examples/webGL.html',
    src: 'https://github.com/WICG/html-in-canvas/blob/main/Examples/webGL.html',
  },
  {
    h: '嵌套 drawable 星光特效',
    p: '嵌套 drawable 元素的演示：外层诗行与内层高亮词分别绘制并叠加粒子特效。',
    tag: '嵌套子树',
    live: 'https://wicg.github.io/html-in-canvas/Examples/nested-sparkles.html',
    src: 'https://github.com/WICG/html-in-canvas/blob/main/Examples/nested-sparkles.html',
  },
]

export const sensitiveExcluded = [
  '嵌入内容（<iframe>、<img>）中的跨源数据，<url> 引用（background-image、clip-path），被跨源数据污染的 <canvas>，以及 SVG（<use>、<pattern>、<feImage>）。注意同源 iframe 仍会绘制，但其中的跨源内容不会。',
  '系统颜色、主题或偏好设置。',
  '拼写与语法标记。',
  '已访问链接信息。',
  'JavaScript 原本无法获取的、待填写的表单自动填充信息。',
  '亚像素文本抗锯齿。',
  '字幕与视频控件。',
  'IME 弹窗以及独特的 IME 文本格式。',
]

export const sensitiveAllowed = [
  '搜索文本（在页面中查找）和文本片段（fragment url）标记。',
  '滚动条和表单元素外观（在 Blink 和 WebKit 中已可通过 foreignObject 检测到）。',
  '光标闪烁频率。',
  'forced-colors（已可通过 forced-colors 媒体查询以及系统颜色供 JavaScript 获取）。',
]

export const alternatives = [
  {
    id: 'A',
    title: '方案 A：在 resize observer 的时机触发 paint，必要时循环回 16.2.1',
    chosen: false,
    body:
      '需要类似 ResizeObserver 的循环来处理 paint 中的 DOM 修改，用户的 canvas 代码可能每帧运行多次。若采用“占位符 + 延迟替换”而不同步运行 Paint，getImageData 或 WebGL getError() 等同步刷新接口会显示空白或引发死锁，因此必须在已拿到完整显示列表的时刻触发 paint。',
  },
  {
    id: 'B',
    title: '方案 B：在 Paint 步骤之后立即触发 paint，必要时循环回 16.2.1',
    chosen: false,
    body:
      '优点是不需要对 drawable 元素做部分 Paint；额外代价是循环的每次迭代都要运行更多 update-the-rendering 步骤。',
  },
  {
    id: 'C',
    title: '方案 C：在 Paint 步骤之后立即触发 paint（已采用）',
    chosen: true,
    body:
      '每次渲染更新只运行一次 paint，与浏览器自身的 Paint 步骤一致。在 paint 运行前锁定本次渲染更新内容（唯一例外是 canvas 的绘制内容），paint 中发生的 DOM 失效只作用于下一次渲染更新。',
  },
]

export const future =
  '为支持滚动和动画等多线程特效，正在考虑未来提供“自动更新的 canvas”模式：drawElementImage 记录代表最新渲染的占位符，canvas 保留命令缓冲区，在每次滚动或动画更新后自动重放并重新光栅化，无需阻塞主线程脚本即可与原生滚动/动画保持同步。该设计适用于 2D 上下文，补充少量 API 后也可能适用于 WebGPU。'

export const authors = [
  { nm: 'Philip Rogers', em: 'pdr@chromium.org' },
  { nm: 'Stephen Chenney', em: 'schenney@igalia.com' },
  { nm: 'Chris Harrelson', em: 'chrishtr@chromium.org' },
  { nm: 'Philip Jägenstedt', em: 'foolip@chromium.org' },
  { nm: 'Stefan Zager', em: 'szager@chromium.org' },
  { nm: 'Khushal Sagar', em: 'khushalsagar@chromium.org' },
  { nm: 'Vladimir Levin', em: 'vmpstr@chromium.org' },
  { nm: 'Fernando Serboncini', em: 'fserb@chromium.org' },
]
