# “神秘”与认知边界

正式展名：“神秘”与认知边界；英文按负责人提供的拼写保留为 SIGNS, RITUALS, AND THE UNKOWABLE。首页顺序为主视觉与展名、宣传视频、三个单元、团队介绍。按负责人反馈移除独立设计理念引言区、首屏说明、重复标语与标签。宣传视频按负责人最新授权暂用 `/videos/video_test.mp4`，标注为测试片，提供原生播放控件、默认不自动播放、预加载元数据，离开首页暂停。页面标题和展馆入口共用 `content/exhibition.ts` 的文案。

团队来自北京大学「视觉艺术与计算美学」课程组，名单与组长标记录入 `content/team.ts`；不虚构成员分工。

展馆 DOM UI 与首页共用 `app/visual-system.css` 的字体、暖白和阅读层级，样式在 `app/exhibition-ui.css`。暂停层只保留展名与开始/继续按钮，操作说明按需展开；实际漫游隐藏大标题和返回链接，只显示准星与暂停提示。展品弹窗用真实展品标题作可访问名称、媒体在前、说明在后；离场确认沿用原有光圈动效并统一纸色、宋体和按钮。`#enter-walk`、store 点击接线、自动恢复、焦点返回与持久 Canvas 生命周期均沿用现有逻辑。

首页视觉采用非对称展览长页：错位书法标题、三个不同构图的单元、第三单元的黑白反转；删除装饰英文、箭头与轨道图案，英文仅保留正式展名。样式独立位于 `app/entrance.css`。最新截图保存为 `artifacts/entrance-sequence-desktop.png`、`entrance-sequence-mobile.png`。

标题字体使用本地加载的马善政、站酷小薇与志莽行书；三个 WOFF2 子集合计约 22 KB，原许可证见 `public/fonts/`。新增 `EntranceMotion` 参照 ceramic-journal 的渐显与视差节奏：标题 1.1 秒分层揭示，内容 0.6–0.7 秒入场，滚动视差限制在 30 像素内，移动端减半。不改变原生滚动；支持实时切换减少动态效果，无 JS 时内容仍可阅读，离开首页清理监听与帧请求。

导航锚点由 `useAnchorNavigation` 渐进增强：点击后按距离在 0.68–1.2 秒内平滑抵达，滚轮、触摸、键盘和再次点击可接管或改选；保留 URL hash、到达后的焦点、减少动态效果与无 JS 原生锚点降级。只增强点击，不接管日常滚动。视差先批量读取父容器位置再批量写样式，避免读写交错；标题两行使用同向的轻微视差，英文展名作为从属信息对齐。

并行验收请使用 `npm run test:e2e -- --output .qa-entrance`；首页截图写入 `artifacts/entrance-current/`，避免与其他任务的默认 test-results 目录互相清理。

Agent 2 的 Canvas 已动态接入原有持久宿主。网页回归涵盖三个单元、视频实际播放与离页暂停、团队名单与展示顺序、两页标题、弹窗、导航和三次往返的 Canvas/WebGL 上下文身份。网页测试替换真实锁定请求并模拟浏览器事件，真实鼠标锁定留待联合实测。

本轮最终验证：生产构建成功，类型检查通过；生产环境 15 项通过、1 项开发预览测试按设计跳过，开发环境另验弹窗淡入、可访问名称与关闭焦点。展馆新增检查覆盖直接访问时的共享字体、可展开操作说明、手机排版，以及锁定后隐藏操作层但保留按钮节点。页面往返继续保留同一 Canvas 与 WebGL 上下文。

展馆本轮预览位于 http://127.0.0.1:3102/exhibition 。截图见 `artifacts/exhibition-ui/paused-desktop.png`、`paused-mobile.png`、`help-desktop.png`、`popup-desktop.png`。

## 本地运行

```sh
npm ci
npm run dev
```

打开 http://127.0.0.1:3000 。直接进入 http://127.0.0.1:3000/exhibition 也可工作。

当前验收实例使用 `npm run dev -- --port 3100`，地址为 http://127.0.0.1:3100 。本机 Node 25 环境下 Turbopack 的子进程 TCP 连接被限制，因此开发和构建脚本使用 Next 官方支持的 `--webpack`。

```sh
npm run typecheck
npm run build
npm start -- --port 3001
```

所有直接依赖使用精确版本，`package-lock.json` 固定完整依赖树。后续 Agent 请使用 `npm ci`，沿用 React 19 / R3F 9 的版本组合，不独立升级。

## 页面验收

1. 首页依次浏览主视觉、测试宣传视频、展厅设计理念与三个单元、团队介绍；也可直接点击“进入展馆”。场景加载完成后启用“开始漫游”；只有浏览器报告真实锁定才记为开始，Esc 解锁后显示“继续漫游”。
2. 开发模式下点右下角“预览弹窗”。确认淡入、初始焦点位于关闭按钮、Tab 不离开弹窗。
3. 分别用关闭按钮、Esc、弹窗外空白关闭，确认淡出后焦点回到 `#enter-walk`。
4. 从展馆返回首页再进入，重复三次；试浏览器后退和前进。弹窗打开后后退离开展馆，再前进，弹窗应保持关闭。
5. 直接刷新 `/exhibition`；窄屏和系统“减少动态效果”设置下重复导航。
6. 生产模式没有“预览弹窗”入口。

浏览器自动化（先启动对应服务器）：

```sh
npx playwright install chromium
npm run test:e2e
```

生产服务器测试可在 PowerShell 设置 `$env:TEST_BASE_URL='http://127.0.0.1:3001'`、`$env:EXPECT_PREVIEW='0'` 后运行相同命令。

非默认开发端口同样用 `TEST_BASE_URL` 指定。下载浏览器受限时，可用 `PLAYWRIGHT_EXECUTABLE_PATH` 指向本机已有 Chromium 可执行文件。

## Agent 2 接入契约

- `app/layout.tsx` 的 `ExhibitionHost` 是唯一持久宿主，在 `PageTransition` 外面。
- Agent 2 交付 `components/scene/ExhibitionCanvas.tsx`，默认导出组件，props 为 `{ active: boolean }`；Agent 1 已在客户端宿主通过 `next/dynamic`、`ssr: false` 加载。原占位适配器 `components/runtime/SceneSlot.tsx` 不再挂载。
- 宿主第一次进馆（含直接访问）才挂载场景，此后保留组件，首页传 `active={false}` 并隐藏、设为 inert。不可添加 pathname key，不可移入 page/template/转场边界。
- 场景负责 `active=false` 时停止帧循环、清空按键、释放输入；隐藏 DOM 本身不会暂停 R3F。自动化已验证三次往返时同一 Canvas 节点和 WebGL 上下文保留。
- `#enter-walk` 位于活动展馆页面，锁定时保留节点并隐藏；React onClick 经 store 同步转交 Agent 2 注册的处理器。Drei 使用 `selector=":not(*)"` 禁用默认点击绑定，避免重复申请或绑定失效。Agent 2 已确认 [漫游接线契约](docs/walk-input-contract.md)。场景监听实际锁定/失焦后清空按键。
- 展馆页面的覆盖层默认 `pointer-events: none`，仅操作按钮与链接接收指针，供底层 Canvas 接收射线事件。
- store 从 `stores/useExhibitionStore.ts` 命名导出；初始值和动作严格沿用 AGENTS.md。宿主同步真实 `pointerlockchange`，弹窗打开时解锁，离开展馆时关闭弹窗、退出调试并解锁。

## Agent 3B 弹窗插槽

`components/ui/ExhibitPopup.tsx` 接收 `children: ReactNode`，已在宿主挂载。3B 只需把宿主的开发预览 children 换成读取共享数据入口的媒体内容组件。通过 store 的 `activeExhibitId` 取数，不另建数据副本。关闭时内部 `MediaContent` 立即卸载 children，外壳再淡出，保证视频停止和 iframe 卸载。`__dev_preview__` 是开发预览动作标识，不是正式展品数据。

弹窗采用原生 `<dialog>` 提供模态焦点约束、Esc 和可访问名称，Framer Motion 提供淡入淡出；离场完成后焦点回到展馆操作区。系统减少动态效果时动画关闭。

## 图册展示类型（book）

`data/exhibits.json` 支持 `"display": "book"`（配合 `"type": "image"`），用于多页文献或书卷手稿：`content` 写 `description` 与至少两页的 `pages: [{ url, alt?, caption? }]`。`alt` 省略时用「展品名 · 第 N 页」，`caption` 省略时页下说明留空。写法示例见 `CONTRIBUTION.md`。

`components/ui/BookViewer.tsx` 在现有展品弹窗内渲染图册，`app/book-viewer.css` 提供版式与动画。每个跨页同时摊开连续的左右两页；可点击左页 / 右页、用底部「上一页／下一页」按钮，或按键盘 ← → 翻动一张书页。向前翻时旧右页翻到左边、成为下一跨页的左页（不会消失），同时露出新的右页；向后是反向动画；前后都是围绕书脊的 3D 翻页（约 760ms，带纸背），`prefers-reduced-motion` 下直接换跨页。跨页页码、进度条、左右页各自的说明和 `aria-live` 会随翻页更新，相邻页预加载。关闭弹窗即卸载，重新打开回到第 1 跨页。开发环境底部提供「预览图册」按钮，会打开第一条 book 记录。`tests/book-viewer.spec.ts` 覆盖数据校验、点击／键盘／按钮翻页、旧右页保留为新左页、末页状态、重开复位、手机布局与减少动态。

第三单元前五件展品的落点、页面与图片来源见 [docs/unit3-exhibits.md](docs/unit3-exhibits.md)。

## 路由转场

Next.js 16.5.0 + React 19.3.1 直接使用 `import { ViewTransition } from 'react'`。该组合无需 `experimental.viewTransition`；`next.config.js` 保留规范要求的 `transpilePackages`。转场只包裹页面内容，不包裹场景宿主。

Next Link 导航触发淡出淡入；浏览器历史前进后退按 Next 官方当前行为直接导航。无浏览器 API 时 React 自动降级，减少动态效果由 CSS 禁用动画。参考：https://nextjs.org/docs/app/guides/view-transitions 。
