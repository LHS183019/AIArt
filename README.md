# 无界 · 沉浸式云观展

当前交付是 Agent 1 的网页骨架。首页为纯 2D，展馆暂用 DOM 占位；漫游按钮此时不会锁定鼠标，也不会响应 WASD。底图标定、展品数据和 3D 由对应负责人交付。

已验收：`npm run build` 成功，`/` 与 `/exhibition` 静态生成；`npm run typecheck` 通过；Chromium 开发环境 7/7 测试通过，生产环境 6 项通过、1 项开发预览测试按设计跳过。测试确认调用了浏览器转场 API，三次往返保留占位节点，生产环境不显示预览按钮。Canvas 和 WebGL 上下文尚待场景接入后验证。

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

1. 首页点击“进入展馆”，点击“开始漫游”，确认按钮变成“继续漫游”，占位阶段不申请鼠标锁定。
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
- Agent 2 仅交付 `components/scene/ExhibitionCanvas.tsx`，默认导出组件，props 为 `{ active: boolean }`；由 Agent 1 替换宿主当前的 `SceneSlot` import。建议在客户端宿主通过 `next/dynamic`、`ssr: false` 加载。占位适配器在 `components/runtime/SceneSlot.tsx`，不占用场景目录。
- 宿主第一次进馆（含直接访问）才挂载场景，此后保留组件，首页传 `active={false}` 并隐藏、设为 inert。不可添加 pathname key，不可移入 page/template/转场边界。
- 场景负责 `active=false` 时停止帧循环、清空按键、释放输入；隐藏 DOM 本身不会暂停 R3F。当前自动化只验证占位节点保留，Canvas/WebGL 复用要在场景交付后验收。
- `#enter-walk` 位于活动展馆页面，作为 Drei `PointerLockControls` 的 selector。锁定须由按钮的用户手势申请；宿主不伪造锁定状态。场景监听实际锁定/失焦后清空按键。
- 展馆页面的覆盖层默认 `pointer-events: none`，仅操作按钮与链接接收指针，供底层 Canvas 接收射线事件。
- store 从 `stores/useExhibitionStore.ts` 命名导出；初始值和动作严格沿用 AGENTS.md。宿主同步真实 `pointerlockchange`，弹窗打开时解锁，离开展馆时关闭弹窗、退出调试并解锁。

## Agent 3B 弹窗插槽

`components/ui/ExhibitPopup.tsx` 接收 `children: ReactNode`，已在宿主挂载。3B 只需把宿主的开发预览 children 换成读取共享数据入口的媒体内容组件。通过 store 的 `activeExhibitId` 取数，不另建数据副本。关闭时内部 `MediaContent` 立即卸载 children，外壳再淡出，保证视频停止和 iframe 卸载。`__dev_preview__` 是开发预览动作标识，不是正式展品数据。

弹窗采用原生 `<dialog>` 提供模态焦点约束、Esc 和可访问名称，Framer Motion 提供淡入淡出；离场完成后焦点回到展馆操作区。系统减少动态效果时动画关闭。

## 路由转场

Next.js 16.5.0 + React 19.3.1 直接使用 `import { ViewTransition } from 'react'`。该组合无需 `experimental.viewTransition`；`next.config.js` 保留规范要求的 `transpilePackages`。转场只包裹页面内容，不包裹场景宿主。

Next Link 导航触发淡出淡入；浏览器历史前进后退按 Next 官方当前行为直接导航。无浏览器 API 时 React 自动降级，减少动态效果由 CSS 禁用动画。参考：https://nextjs.org/docs/app/guides/view-transitions 。
