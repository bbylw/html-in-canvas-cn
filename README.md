# HTML-in-Canvas

这是一个关于使用 2D 和 3D `<canvas>` 自定义 HTML 内容渲染方式的提案。

## 状态

这是一个持续更新的解释性文档（living explainer），会随着我们收到的反馈不断更新。

## 动机

目前没有 Web API 能够轻松地将复杂的文本及其它内容排版后渲染进 `<canvas>`。因此，基于 `<canvas>` 的内容在可访问性、国际化、性能和质量上都存在不足。

### 使用场景

* **Canvas 中带样式的排版内容。** 在 Canvas 中更好地支持带样式文本的需求非常强烈。例如图表组件（图例、坐标轴等）、创意工具中的富内容框，以及游戏内菜单。
* **可访问性改进。** 维护可访问的 `<canvas>` 体验，需要手动同步辅助 DOM 子树与 canvas 绘制调用。
* **将 HTML 元素与特效组合。** 目前已经支持有限的 CSS 效果，例如 filters、backdrop-filter 和 mix-blend-mode，但我们还希望将通用的 WebGL 着色器用于 HTML。
* **在 3D 上下文中渲染 HTML。** 网站和游戏的 3D 部分需要在 3D 场景中的表面上渲染丰富的 2D 内容。
* **媒体导出。** 需要将 HTML 内容导出为图片或视频。

## 提案方案

该方案引入了五个原语，用于管理 canvas 布局、绘制能力、DOM 到 canvas 的同步渲染事件，以及 canvas 到 DOM 的几何更新能力。

### 1. canvas 的 `content` 属性

`<canvas>` 元素上的 `content` 属性接受两个值：默认的 `fallback` 将 canvas 后代视为回退内容；`drawable` 则让 canvas 后代参与布局。canvas 元素会使直接子元素块化（blockify），它们以静态定位进行布局。在可访问性方面，`content=drawable` 的 canvas 后代与普通 DOM 内容一样工作，并遵循 CSS/HTML 原语（例如 `aria-hidden="true"`），但初始时不含几何信息（更多信息参见[可访问性](#accessibility)）。在命中测试方面，`content=drawable` 的 canvas 后代初始时不可命中测试。

### 2. `drawable` 属性

`<canvas>` 后代元素上的 `drawable` 属性是绘制所必需的，并隐含 `isolation: isolate` 以及作为所有后代的包含块。`drawable` 元素可以嵌套；*drawable 子树*（drawable subtree）包含一个 drawable 元素及其后代，但不包含其内部的 `drawable` 后代及其子树。

### 3. `paint` 事件

`paint` 事件用于将 DOM 与 canvas 同步。每次渲染更新时都会记录所有 `drawable` 元素（包括其 drawable 子树）的渲染命令快照，更新后的快照可在 `paint` 事件中用于绘制。如果某个元素的快照将被以不同方式绘制，则 canvas 的 `paint` 事件必须触发。该事件紧接在 [update-the-rendering](https://html.spec.whatwg.org/#update-the-rendering) 期间的交集观察器（intersection observer）步骤运行之后触发。实现可以在元素快照没有变化时也触发 `paint` 事件，但应避免这样做。事件包含已发生变化的 canvas `drawable` 后代列表。在 `paint` 事件中执行的 canvas 绘制命令会出现在当前渲染更新中，但在 `paint` 事件中进行的 DOM 修改要到后续渲染更新才会生效。为确保后代先于祖先绘制，`paint` 事件按*逆*文档顺序触发（子框架先于其父文档），每个文档内按*逆*树顺序触发。

为支持连续更新模式的应用，新增 `requestPaint()` 函数：即使没有任何 canvas 后代发生变化，它也会让 `paint` 事件在下一次渲染机会中触发一次（类似于 `requestAnimationFrame()`）。

### 4. `drawElementImage`（以及 WebGL 的 `texElementSubImage2D`、WebGPU 的 `drawElementImageToTexture`）

`drawElementImage()` 方法将 `drawable` 元素及其 drawable 子树的最新快照绘制进 2D canvas，WebGL 和 WebGPU 也提供类似 API 将内容绘制进纹理。绘制从元素的边框盒开始，位于 CSS 变换之前。与 2D [drawImage](https://html.spec.whatwg.org/multipage/canvas.html#dom-context-2d-drawimage-dev) 以及类似的 WebGL/WebGPU API 一样，可以提供可选的源矩形和目标矩形参数。源矩形参数可用于对绘制元素施加外扩（outset），以便裁剪或包含超出元素边框盒的墨迹溢出。目标矩形参数可用于定位和缩放被绘制的元素。如果调用 `drawElementImage()` 时传入的元素没有 `drawable` 属性、在初始快照被记录之前调用，或者元素属于其他 canvas 祖先，将抛出异常。

`drawable` 元素最近快照的引用可以通过 `captureElementImage` 获取为 `ElementImage`。这些对象可以传输到 Worker 并绘制到 `OffscreenCanvas`。

### 5. 同步 DOM 与绘制：`updateElementGeometry`

`updateElementGeometry` 方法使元素的 canvas 绘制与 DOM 保持同步：

* 命中测试顺序可以通过 `preserveHitTestOrder` 设为置顶或保持不修改。canvas 维护一个有序的 drawable 后代列表用于命中测试，命中测试直接从 canvas 元素进入每个后代，跳过中间的裁剪与变换。
* 可以使用 canvas 元素变换（canvas element transform）设置 `drawable` 元素的 DOM 位置：这是一个 DOMMatrix，在 CSS 变换之前将元素的边框盒映射到 canvas 中的绘制位置。canvas 元素变换不用于渲染，因此修改它不会导致 `paint` 事件在下一次渲染更新中触发。设置 canvas 元素变换后，元素的可访问性信息会更新为包含几何信息（更多信息参见[可访问性](#accessibility)）。
* 可以使用 canvas 元素裁剪（canvas element clip）设置 `drawable` 元素的命中测试裁剪区域：这是一个位于 canvas 元素变换坐标空间中的 DOMRect。这适用于只绘制了元素一部分的场景。canvas 元素裁剪不用于渲染，因此修改它不会导致 `paint` 事件在下一次渲染更新中触发。

`clearElementGeometry` 方法清除上述状态。

使用 2D 上下文通过 `drawElementImage` 绘制元素时，会自动运行 `updateElementGeometry`。可以通过向 `drawElementImage` 传入 `{ preserveElementGeometry: true }` 来禁用这一自动几何更新。3D 上下文必须调用 `updateElementGeometry`，因为与 2D 上下文不同，canvas API 不提供从元素在纹理中的绘制位置到 canvas 的 CSS 坐标的变换。

在 Worker 线程上没有对 DOM API 的同步访问。在为 `OffscreenCanvas` 更新元素几何时（注意只有 `ElementImage` 引用可以从 Worker 传出），更新会被加入内部待通知队列，并排队一个微任务对它们进行批处理。在 Worker 线程上，该微任务会异步地向主线程投递任务。主线程上的 `OffscreenCanvas` 几何更新也同样通过微任务批处理。当主线程的更新完成时，元素会同步应用它们的几何变化，并在关联的 `HTMLCanvasElement` 上触发 `elementgeometryupdate` 事件，事件包含已更新元素的列表。如果事件触发时某个元素已不存在，则会从列表中省略。这种批处理方式与现有“observer”API 类似，不像每次绘制 API 调用都单独发起一次更新，可确保更新原子性地应用，不会与其他任务交错执行。

### 基础示例

<img width="250" height="38" alt="a screenshot showing a form element with a blinking cursor" src="https://github.com/user-attachments/assets/acbdd231-3259-4819-b57e-32e29c460fc9" />

```html
<canvas style="width: 400px; height: 200px;" content="drawable">
  <form drawable>
    <label for="name">name:</label>
    <input id="name">
  </form>
</canvas>

<script>
  const canvas = document.querySelector('canvas');
  const form = document.querySelector('canvas form');
  const ctx = canvas.getContext('2d');

  canvas.onpaint = () => {
    ctx.reset();
    ctx.drawElementImage(form, 100, 0);
  };

  // Size the canvas grid to match the device scale factor.
  new ResizeObserver(([entry]) => {
    canvas.width = entry.contentRect.width * devicePixelRatio;
    canvas.height = entry.contentRect.height * devicePixelRatio;
  }).observe(canvas);
</script>
```

### IDL 变更

```idl
dictionary UpdateElementGeometryOptions {
  // Controls how the canvas's hit testing order stack should be modified.
  // If this is true and the element is already in the canvas's hit testing
  // stack, do nothing. In all other cases, place the element at the top of
  // the canvas's hit testing stack.
  boolean preserveHitTestOrder = false;

  // Sets the element's canvas clip used for hit testing, evaluated in the
  // coordinate space of `canvasTransform`. If omitted, the pre-existing
  // value of the element's canvas clip is preserved.
  DOMRectInit canvasClip;

  // Sets the element's canvas transform which maps the element's border
  // box, before CSS transforms, to the canvas. If omitted, the
  // pre-existing value of the element's canvas transform is preserved.
  DOMMatrixInit canvasTransform;
};

dictionary ElementImageDefaultSize {
  double width;
  double height;
};

partial interface HTMLCanvasElement {
  [CEReactions, Reflect, ReflectOnly=("fallback", "drawable"),
      ReflectMissing="fallback", ReflectInvalid="fallback"]
      attribute DOMString content;

  attribute EventHandler onpaint;

  void requestPaint();

  ElementImage captureElementImage(Element element);

  // Allows manual geometry updates (primarily for WebGL/WebGPU).
  void updateElementGeometry(
      (Element or ElementImage) element,
      optional UpdateElementGeometryOptions options = {});

  void clearElementGeometry((Element or ElementImage) element);

  // Returns the current transform applied to the Element to map its border
  // box, before CSS transforms, to the canvas coordinate space, or an
  // identity DOMMatrix if no transform has been set. Updated with
  // `updateElementGeometry` and cleared with `clearElementGeometry`.
  [NewObject] DOMMatrix getElementTransform(Element element);

  // Fired when the browser completes applying geometry updates originating
  // from an OffscreenCanvas.
  attribute EventHandler onelementgeometryupdate;

  // The default size of the element in canvas grid coordinates.
  ElementImageDefaultSize getElementImageDefaultSize(
      (Element or ElementImage) element);
};

partial interface OffscreenCanvas {
  // Updates the element's geometry. When called from a worker thread,
  // only `ElementImage` may be passed. Worker-thread updates are batched
  // via a microtask and asynchronously posted to the main thread.
  // Main-thread updates are also batched via a microtask. When the
  // main-thread updates of element geometry complete, an
  // `elementgeometryupdate` event is fired on the associated
  // HTMLCanvasElement.
  void updateElementGeometry(
      (Element or ElementImage) element,
      optional UpdateElementGeometryOptions options = {});

  // Clears the element's geometry and fires `elementgeometryupdate` like
  // `updateElementGeometry`.
  void clearElementGeometry((Element or ElementImage) element);

  // The default size of the element in canvas grid coordinates.
  ElementImageDefaultSize getElementImageDefaultSize(
      (Element or ElementImage) element);
};

dictionary DrawElementImageOptions {
  // If true, prevents the automatic update of the Element's geometry.
  // If false, automatically updates the Element's geometry by calling
  // `updateElementGeometry` with a `canvasTransform` that maps the
  // element's border-box to the drawn position in the canvas.
  boolean preserveElementGeometry = false;
};

interface mixin CanvasDrawElementImage {
  void drawElementImage(
      (Element or ElementImage) element,
      unrestricted double dx, unrestricted double dy,
      optional DrawElementImageOptions options = {});

  void drawElementImage(
      (Element or ElementImage) element,
      unrestricted double dx, unrestricted double dy,
      unrestricted double dwidth, unrestricted double dheight,
      optional DrawElementImageOptions options = {});

  void drawElementImage(
      (Element or ElementImage) element,
      unrestricted double sx, unrestricted double sy,
      unrestricted double swidth, unrestricted double sheight,
      unrestricted double dx, unrestricted double dy,
      optional DrawElementImageOptions options = {});

  void drawElementImage(
      (Element or ElementImage) element,
      unrestricted double sx, unrestricted double sy,
      unrestricted double swidth, unrestricted double sheight,
      unrestricted double dx, unrestricted double dy,
      unrestricted double dwidth, unrestricted double dheight,
      optional DrawElementImageOptions options = {});
};

CanvasRenderingContext2D includes CanvasDrawElementImage;
OffscreenCanvasRenderingContext2D includes CanvasDrawElementImage;

dictionary WebGLCopyElementImageConfig {
  GLfloat sx;
  GLfloat sy;
  GLfloat swidth;
  GLfloat sheight;
  GLsizei width;
  GLsizei height;
};

partial interface WebGLRenderingContext {
  void texElementSubImage2D(
      GLenum target, GLint level,
      GLint xoffset, GLint yoffset,
      (Element or ElementImage) element,
      optional WebGLCopyElementImageConfig config = {});
};

// Note: `GPUImageCopyTextureTagged` extends `GPUTexelCopyTextureInfo` which
// has a required `GPUTexture texture` member for the destination texture.
dictionary GPUDrawElementImageDestination : GPUImageCopyTextureTagged {
  GPUExtent3D size;
};

dictionary GPUDrawElementImageSource {
  required (Element or ElementImage) source;
  float sourceX;
  float sourceY;
  float sourceWidth;
  float sourceHeight;
};

partial interface GPUQueue {
  void drawElementImageToTexture(
      GPUDrawElementImageSource source,
      GPUDrawElementImageDestination destination);
};

[Exposed=Window]
interface CanvasPaintEvent : Event {
  constructor(DOMString type, optional CanvasPaintEventInit eventInitDict);

  [SameObject] readonly attribute FrozenArray<Element> changedElements;
};

dictionary CanvasPaintEventInit : EventInit {
  sequence<Element> changedElements = [];
};

[Exposed=(Window,Worker), Transferable]
interface ElementImage {
  undefined close();
};

// OffscreenCanvas element geometry update notifications.
[Exposed=Window]
interface ElementGeometryUpdateEvent : Event {
  constructor(
      DOMString type,
      optional ElementGeometryUpdateEventInit eventInitDict = {});

  [SameObject] readonly attribute FrozenArray<Element> elements;
};

dictionary ElementGeometryUpdateEventInit : EventInit {
  sequence<Element> elements = [];
};
```

## 演示

#### [在线演示](https://wicg.github.io/html-in-canvas/Examples/complex-text.html)（[源码](https://github.com/WICG/html-in-canvas/blob/main/Examples/complex-text.html)）：使用 `drawElementImage` API 绘制旋转后的复杂文本。

<img width="640" height="320" alt="screenshot showing rotated, complex text drawn into canvas" src="https://github.com/user-attachments/assets/3ef73e0f-9119-49de-bf84-dfb3a4f5d77c" />

#### [在线演示](https://wicg.github.io/html-in-canvas/Examples/pie-chart.html)（[源码](https://github.com/WICG/html-in-canvas/blob/main/Examples/pie-chart.html)）：使用 `drawElementImage` API 绘制带多行标签的饼图。

<img width="640" height="320" alt="screenshot showing a pie chart" src="https://github.com/user-attachments/assets/887eefa2-ffc0-49d6-914b-987b05ccb45d" />

#### [在线演示](https://wicg.github.io/html-in-canvas/Examples/webgpu-jelly-slider/)（[源码](https://github.com/WICG/html-in-canvas/blob/main/Examples/webgpu-jelly-slider)）：使用 WebGPU 的 `drawElementImageToTexture` API 在果冻滑块下方绘制一个 div。

<img width="640" height="320" alt="screenshot showing a range slider with a jelly effect" src="https://github.com/user-attachments/assets/86ecb8b8-4d3b-49b0-8aa0-5f2df5674045" />

#### [在线演示](https://wicg.github.io/html-in-canvas/Examples/webGL.html)（[源码](https://github.com/WICG/html-in-canvas/blob/main/Examples/webGL.html)）：使用 WebGL 的 `texElementSubImage2D` API 将 HTML 绘制到一个 3D 卡片上。

<img width="640" height="320" alt="screenshot showing html content on a 3D card" src="https://github.com/user-attachments/assets/f4f0e2d0-5dd2-4295-98ee-3862c0caea8d" />

使用 [three.js](https://threejs.org/) 的实验性扩展实现同一效果的演示在[此处](https://raw.githack.com/mrdoob/three.js/htmltexture/examples/webgl_materials_texture_html.html)。进一步说明与背景参见[此处](https://github.com/mrdoob/three.js/pull/31233)。

#### [在线演示](https://wicg.github.io/html-in-canvas/Examples/nested-sparkles.html)（[源码](https://github.com/WICG/html-in-canvas/blob/main/Examples/nested-sparkles.html)）：嵌套 `drawable` 元素的演示。

<img width="640" height="320" alt="screenshot showing the roses are red poem" src="https://github.com/user-attachments/assets/8a04126d-fc03-4de4-a6b8-965285773aed" />

## 允许回读的渲染

`drawElementImage()` 方法以及任何其他绘制元素图像快照的方法，连同 paint 事件，都不得泄露任何在作者脚本中原本无法获取的、涉及安全或隐私的敏感信息。这一概念称为允许回读的渲染（read-back-allowed rendering），因为它使像素回读成为可能——而像素回读在 WebGL 和 WebGPU 中始终是可行的。

无论是绘制（通过 canvas 像素回读或计时攻击）还是失效（通过 `onpaint`），都有可能泄露敏感信息，而这一点通过以下方式防止：在绘制和失效时排除敏感信息。

敏感信息包括：

* [嵌入内容](https://html.spec.whatwg.org/#embedded-content-category)（例如 `<iframe>`、`<img>`）中的跨源数据，[`<url>`](https://drafts.csswg.org/css-values-4/#url-value) 引用（例如 `background-image`、`clip-path`），被跨源数据污染的 `<canvas>` 元素，以及 [SVG](https://svgwg.org/svg2-draft/single-page.html#types-InterfaceSVGURIReference)（例如 `<use>`、`<pattern>`、`<feImage>`）。注意同源 iframe 仍会绘制，但其中的跨源内容不会。
* 系统颜色、主题或偏好设置。
* 拼写与语法标记。
* 已访问链接信息。
* JavaScript 原本无法获取的、待填写的表单自动填充信息。
* 亚像素文本抗锯齿。
* 字幕与视频控件。
* IME 弹窗以及独特的 IME 文本格式。

以下新信息不被视为敏感信息：

* 搜索文本（在页面中查找）和文本片段（fragment url）标记。
* 滚动条和表单元素外观（这些都已在 Blink 和 WebKit 中可通过 [foreignObject](https://jsfiddle.net/progers/qhawnyeu) 检测到）。
* 光标闪烁频率。
* forced-colors（该信息已可通过 `forced-colors` 媒体查询以及系统颜色供 JavaScript 获取）。

## 可访问性

`content="drawable"` 的 `<canvas>` 下的内容，以与普通 DOM 相同的方式暴露给可访问性树（除非通过 `aria-hidden="true"`、`inert` 等无障碍原语进行了修改），只有一个特殊情况：如果某个 `drawable` 元素的几何信息没有被更新（无论是通过 `drawElementImage` 自动更新，还是通过 `updateElementGeometry` 显式更新），该 `drawable` 元素及其 drawable 子树在可访问性树中会被报告为没有几何信息。这种方式确保可访问性不会丢失 drawable 子树之外的内容语义，也不会丢失 drawable 子树内但没有更新几何信息的内容语义。这样辅助技术就能过滤掉没有几何信息的内容。重要的是要考虑未使用的 canvas 后代（例如隐藏的视图或已不再绘制的内容）对可访问性的影响，在许多情况下，这些内容应该从 DOM 中移除，或通过 `aria-hidden="true"` 等无障碍原语隐藏。

请注意，焦点或插入符等可访问性指示器会通过 `drawElementImage`（以及类似的 WebGL/WebGPU API）渲染。

下面是一个示例，其中 figure、image 与 caption 的语义在分别绘制 image 和 figure 的情况下得以保留：

```html
<canvas id="canvas" content="drawable">
  <figure id="figure">
    <img drawable id="image" src="..." alt="image alt text" />
    <figcaption drawable id="caption">A caption</figcaption>
  </figure>
</canvas>
<script>
  canvas.onpaint = () => {
    const ctx = canvas.getContext('2d');
    ctx.reset();
    // Note: Because `preserveElementGeometry` defaults to false, the
    // `drawElementImage` call automatically updates geometry, ensuring
    // the image and caption have geometry information for accessibility.
    ctx.drawElementImage(image, 0, 0);
    ctx.drawElementImage(caption, 0, 200);
  };
</script>
```

## OffscreenCanvas 示例

这个示例演示了如何在 Worker 线程中使用 `OffscreenCanvas`。`canvas` 的子元素 form 在 `paint` 事件中被捕获为 `ElementImage` 对象，并传输到 Worker 中进行绘制。

```html
<!DOCTYPE html>
<canvas id="canvas" style="width: 400px; height: 400px;" content="drawable">
  <form drawable id="form">
    <label for="name">name:</label>
    <input id="name">
  </form>
</canvas>

<script>
  const workerCode = `
    let ctx;
    self.onmessage = (e) => {
      if (e.data.canvas) {
        ctx = e.data.canvas.getContext('2d');
      }
      if (e.data.width && e.data.height) {
        ctx.canvas.width = e.data.width;
        ctx.canvas.height = e.data.height;
      }
      // Draw and sync.
      if (e.data.form) {
        ctx.reset();
        ctx.drawElementImage(e.data.form, 100, 0);
      }
    };
  `;

  const worker = new Worker(URL.createObjectURL(new Blob([workerCode])));
  const offscreen = canvas.transferControlToOffscreen();

  worker.postMessage({ canvas: offscreen }, [offscreen]);

  canvas.onpaint = () => {
    const formImg = canvas.captureElementImage(form);
    worker.postMessage({ form: formImg }, [ formImg ]);
  };

  // OffscreenCanvas notification of element geometry updates.
  canvas.onelementgeometryupdate = () => {
    // #form's canvas element transform would now be updated. For example,
    // form.getBoundingClientRect() would include an x translation of 100.
  };

  // Size the canvas grid to match the device scale factor.
  new ResizeObserver(([entry]) => {
    worker.postMessage({
      width: entry.contentRect.width * devicePixelRatio,
      height: entry.contentRect.height * devicePixelRatio
    });
    canvas.requestPaint();
  }).observe(canvas);
</script>
```

## 曾考虑的替代方案：`paint` 事件触发时机

需要新增一个 `paint` 事件，以便开发者有机会针对绘制变化更新其 canvas 渲染。该事件被集成进 [update the rendering](https://html.spec.whatwg.org/#update-the-rendering)，使 canvas 更新能够与 DOM 保持同步。

在 [update the rendering](https://html.spec.whatwg.org/#update-the-rendering) 的各个步骤中，有多个位置可以触发 `paint` 事件：

  * 14\. 运行动画帧回调（animation frame callbacks）。

  * 16.2.1\. 重新计算样式并更新布局。

  * 16.2.6\. 投递 resize observers，必要时循环回到 16.2.1。

  * _方案 A：在 resize observer 时机触发 `paint`，必要时循环回到 16.2.1。_

  * 19\. 运行更新交集观察（update intersection observations）步骤。

  * Paint，即计算元素绘制输出的步骤。这在 [update the rendering](https://html.spec.whatwg.org/#update-the-rendering) 中并非一个显式命名的步骤。

  * _方案 B：在 Paint 之后立即触发 `paint`，必要时循环回到 16.2.1。_

  * _方案 C：在 Paint 之后立即触发 `paint`。_

  * 提交 / 线程切换（Commit / thread handoff），即将绘制输出发送到另一个进程。这在 [update the rendering](https://html.spec.whatwg.org/#update-the-rendering) 中并非一个显式命名的步骤。

注意，`paint` 事件是本提案在 canvas 上新增的事件，而 Paint 步骤是浏览器在遵循 [paint order](https://drafts.csswg.org/css-position-4/#painting-order) 记录渲染树绘制输出时执行的既有操作。

#### 方案 A：在 resize observer 时机触发 `paint`，必要时循环回到 16.2.1。

与 resize observer 类似，需要一种循环机制来处理 `paint` 事件执行了修改（包括对 canvas 之外元素的修改）的情况。目前没有机制能阻止任意 JavaScript 修改 DOM。相比 ResizeObserver 所需的条件（例如背景样式变化），循环需要在更多条件下进行。循环的一个弊端是，用户的 canvas 代码可能需要在每次渲染更新中运行多次。

一种选择是执行同步的 Paint 步骤，对 canvas 子元素的绘制输出进行快照。这种方式的弊端在于 Paint 步骤的执行可能代价高昂，且可能需要运行多次。由于架构上的限制，这种方式在 Gecko 中（可能还有其他引擎中）存在独特的实现挑战。

第二种选择是不同步运行 Paint 步骤，而是记录一个代表元素在下次渲染更新中如何呈现的占位符（参见[设计文档](https://docs.google.com/document/d/1YaHCxYqE4uQc4-UTWo4a5pHt2I2MutlwJtsnj5ljEkM/edit?usp=sharing)）。该模型在 2D canvas 中可通过将 canvas 命令缓冲到下一次 Paint 步骤来实现。当下一次 Paint 步骤发生时，占位符会被实际的渲染结果替换。诸如 `getImageData` 之类的 canvas 操作需要同步刷新 canvas 命令缓冲区，占位符处将显示空白或过期数据。遗憾的是，这种方式对于 WebGL 存在根本性缺陷，因为许多 API 都要求刷新（例如 `getError()`，参见 [WaitForCmd](https://source.chromium.org/chromium/chromium/src/+/main:gpu/command_buffer/client/implementation_base.h;drc=b3eab4fd06ddbeee84b37224f4cc9d78094fc2f7;l=102) 的调用点），调用其中任何一个 API 都会导致死锁或渲染不一致。因此，我们必须在已经完整获得元素绘制显示列表（display list）的时刻触发 `paint` 事件。

#### 方案 B：在 Paint 之后立即触发 `paint`，必要时循环回到 16.2.1。

关于在 `paint` 事件中发生修改时循环的原因及其弊端，请参见上文。

相较于方案 A，方案 B 的优点在于不需要对 canvas 子元素进行部分绘制（partial Paint）。额外的弊端在于，循环的每次迭代都需要运行更多 [update the rendering](https://html.spec.whatwg.org/#update-the-rendering) 步骤。

#### 方案 C：在 Paint 之后立即触发 `paint`（采用的设计）。

这种方式每帧只运行一次 `paint`，与浏览器自身的 Paint 步骤类似。为了解决 JavaScript 能够进行任意修改的问题，关键在于确保在 `paint` 运行之前，本次渲染更新的内容已经锁定，除一个刻意的例外——canvas 的绘制内容。在 `paint` 事件中可能发生的 DOM 失效适用于后续渲染更新，而非当前渲染更新。

## 曾考虑的替代方案：用 Worker 线程支持多线程特效

为支持多线程特效，我们探讨过一种[设计](https://docs.google.com/document/d/1TWe6HP7HMn6y-XnNKppIhgf9FtuXJ6LPgenJJxZDjzg/edit?tab=t.0)：将 drawable 元素的“快照”发送到 Worker 线程。在响应线程化滚动和动画时，Worker 线程便可将快照的最新渲染结果绘制到 OffscreenCanvas 中。该模型要求 JavaScript 能够在滚动和动画更新时被同步调用，这对于在受限进程中执行线程化滚动更新的架构而言较为困难。

## 未来考虑：用自动更新的 canvas 支持多线程特效

为支持滚动和动画等多线程特效，我们正在考虑未来提供“自动更新的 canvas”模式。

在该模型中，`drawElementImage` 会记录一个代表最新渲染结果的占位符。Canvas 保留一个命令缓冲区，可在每次滚动或动画更新后自动重放。这使得 canvas 能够用融合了线程化滚动与动画的更新占位符重新光栅化（re-rasterize），而无需阻塞脚本。这将实现与原生滚动或 canvas 内动画完美同步的视觉效果，且独立于主线程。该设计在 2D 上下文中是可行的，并且通过少量 API 补充也可能适用于 WebGPU。

## 其他文档

* [安全与隐私问卷](https://github.com/WICG/html-in-canvas/blob/main/security-privacy-questionnaire.md)

## 作者

* [Philip Rogers](mailto:pdr@chromium.org)
* [Stephen Chenney](mailto:schenney@igalia.com)
* [Chris Harrelson](mailto:chrishtr@chromium.org)
* [Philip Jägenstedt](mailto:foolip@chromium.org)
* [Stefan Zager](mailto:szager@chromium.org)
* [Khushal Sagar](mailto:khushalsagar@chromium.org)
* [Vladimir Levin](mailto:vmpstr@chromium.org)
* [Fernando Serboncini](mailto:fserb@chromium.org)
