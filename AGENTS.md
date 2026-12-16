# 沉浸式云观展项目开发规范

## 1. 项目愿景与需求背景（Agent 必读）
本项目是一个极具艺术感的沉浸式虚拟展览。整体视觉以纯黑底色为主，充满星空尘埃与发光的几何体。
核心体验：
- 用户从纯 2D 的入口页（宣传、理念）点击进入，平滑过渡到 3D 展馆。
- 展馆没有实体墙壁。墙面由“隐形边界”构成，只有当用户走近时，才会以纯白色线条和波浪震荡（Shader 特效）的方式显形。
- 展品表现为发光的白色/微光小球，点击小球会弹出图文/视频/交互子程序。
- 提供调试用的“上帝视角”，方便非技术人员通过修改 JSON 精确控制空间布局和展品位置。
- 注：后续会增加独立的“小游戏/小程序”作为展品的交互内容，通过 iframe 或独立组件嵌入弹窗。

## 2. 技术栈与集成
- 框架：Next.js (App Router) + TypeScript + TailwindCSS。
- 3D 引擎：React Three Fiber (R3F) + Drei + `@react-three/postprocessing` (Bloom 辉光)。
- 状态管理：Zustand。
- 版本约束：`next.config.js` 必须配置 `transpilePackages: ['@react-three/fiber', '@react-three/drei', 'three']`。
- Agent 1 负责选择互相兼容的 Next.js、React、Three、R3F、Drei 和后处理版本，提交依赖锁文件。其他 Agent 沿用同一组版本。

## 3. 核心架构硬约束
- **持久化 Canvas**：`app/layout.tsx` 挂一个共享客户端宿主。首次进入或直接访问 `/exhibition` 时创建唯一的 Canvas，此后站内导航保持同一 Canvas 节点和 WebGL 上下文。宿主向场景传入 `active: boolean` 控制可见性和运行状态。回首页时暂停逐帧渲染、释放鼠标、停用场景输入。禁止用 pathname 作 Canvas 的 key，或将 Canvas 放在页面、转场边界中随导航卸载。
- **状态边界**：R3F hooks（`useThree`, `useFrame`）只能在 `<Canvas>` 子树内调用。DOM 覆盖层与 3D 场景的通信，必须通过独立的 Zustand store 中转，严禁依赖外层 React Context 穿透。
- **转场**：通过 Next.js 站内导航切换页面，按锁定版本核对 React View Transition 的导出和 Next.js 配置，实际验证构建和页面往返。过渡作用于页面内容。浏览器缺少支持或用户偏好减少动态效果时，保证直接导航可用。弹窗使用 Framer Motion 淡入淡出。
- **共享状态接口**：从 `stores/useExhibitionStore.ts` 命名导出 `useExhibitionStore`。初始状态为 `activeExhibitId: null`，`isPopupOpen`、`isDebugMode`、`isPointerLocked` 均为 false。`openExhibit(id: string)` 同时设置 ID 并打开弹窗，`closeExhibit()` 同时清空 ID 并关闭弹窗。`setDebugMode(boolean)` 更新俯视状态，`setPointerLocked(boolean)` 与浏览器的实际锁定状态同步。离开展馆时关闭弹窗并退出调试。

## 4. 场景视觉与交互规范
- **星空尘埃**：使用 `<Points>` 生成大面积随机分布的粒子，纯白微弱光，带缓慢漂浮闪烁动画。
- **隐形震荡墙**：用 Plane 和自定义 ShaderMaterial。按玩家在 XZ 平面到有限墙段的最近距离触发白色线条和正弦波，配合 Bloom。行走碰撞与视觉读取同一组墙段。墙阻挡行走，门洞保留通行宽度，曲墙用连续短墙段拟合。
- **调试模式**：在漫游中按住 Tab，暂停移动并切换到能看到整张底图的正交俯视相机。显示所有墙的半透明线框和展品名称，在 Y=0 显示每格 1 米的 GridHelper；半透明底图置于网格下方，避免重叠闪烁。图上方对应 -Z。松开 Tab 恢复原位置、朝向与第一人称相机。窗口失焦时清除按键并退出俯视，首页和弹窗保留正常 Tab 焦点导航。
- **漫游输入**：使用 Drei PointerLockControls，在“开始／继续漫游”按钮（`#enter-walk`）的用户点击中申请鼠标锁定。仅当展馆处于活动状态、文档有焦点、鼠标已锁定、弹窗关闭且未俯视时响应 WASD。打开弹窗时释放鼠标。暂停、解锁、失焦或切换页面时清空按键，防止松手后仍在移动。Esc 可退出锁定；关闭弹窗后若尚未锁定，显示“继续漫游”。
- **展品交互**：锁定鼠标时用屏幕中心准星和 R3F 射线事件选择光球，一次点击只打开最近命中的可见展品。DOM 弹窗通过 store 的 ID 取数，支持图片、视频和 iframe。保留可聚焦的关闭按钮，关闭时停止媒体、卸载 iframe，并将焦点交回展馆操作区。

## 5. 数据字典与 JSON 规范（严禁硬编码）
必须创建 `types/index.ts` 并用 TS 接口严格定义 JSON 结构。严禁出现 `any` 类型。
- **底图标定**：采用第二张未叠加彩色动线的图，存为 `public/images/floorplan.png`。按建筑图毫米单位换算，顶部连续五个 9000 刻度间距共 45 米，右侧 8600 标注的两条界线相距 8.6 米。分别用横纵尺寸线端点标定两轴，避免截图缩放造成误差。标注跨度不含图片白边；整张图的实际贴图尺寸须由标定结果换算。
- **坐标约定**：以最终底图图片中心为世界原点，图右为 +X，图下为 +Z，Y 为离地高度，单位均为米。图像宽高为 W、H 像素，像素点 (u,v) 从左上角量起，则 x=(u/W−0.5)×floorplanWidthMeters，z=(v/H−0.5)×floorplanDepthMeters。裁图后需重新标定。
- **空间布局 (`data/layout.json`)**：`floorplan` 填浏览器路径 `/images/floorplan.png`；`floorplanWidthMeters`、`floorplanDepthMeters` 为整张底图的标定宽、深；`spawnPosition` 为入口内侧的三维坐标。每段 `walls` 记录含唯一 `id`、`start: [x,z]`、`end: [x,z]` 和正数 `height`。出生点与光球都放在可通行区域。
- **展品内容 (`data/exhibits.json`)**：包含 `exhibits` 数组。
  - 关键字段：`id`, `title`, `position` (三维坐标), `type` ('image' | 'video' | 'iframe'), `display` ('popup' | 'scene' | 'walkthrough' | 'book'), `content` (普通媒体包含 url 和 description)。
  - 多页文献/手稿用 `display: "book"`（同时 `type: "image"`）：`content` 改为 `description` 与 `pages: [{ url, alt?, caption? }]`，至少两页；由 `components/ui/BookViewer.tsx` 在弹窗里摊开左右两页展示并点击翻页。
  - 增删展品或修改位置，**只能通过修改这两个 JSON 文件完成**。
  - 首版每个单元至少一颗测试光球。`position` 统一为 `[x,y,z]`。本地素材 URL 从站点根目录起算，例如 `/mini-games/game-01/index.html`。场景和弹窗使用同一个有类型的数据读取入口，校验 ID 唯一性、坐标维度及内容字段，错误指出文件和记录。

## 6. 目录结构
- `app/page.tsx`：入口页
- `app/exhibition/page.tsx`：展馆页
- `components/scene/`：3D 场景组件（粒子、墙体、光球）
- `components/ui/`：DOM 覆盖层（弹窗、按钮、加载态）
- `stores/`：Zustand 状态
- `data/`：JSON 配置文件
- `types/`：TypeScript 类型定义
- `public/`：静态资源（图片、视频、模型、独立小游戏等）

## 7. Agent 分工与分步验收

| 阶段 | 负责人及交接内容 | 当阶段如何验收 |
| --- | --- | --- |
| 网页骨架 | Agent 1 管理依赖、路由、根布局宿主、store、操作按钮和接收 children 的弹窗。先用 DOM 占位独立运行。 | 进入展馆、返回首页、前进后退；通过开发环境预览入口打开和关闭弹窗。 |
| 底图测绘 | Agent 3A 负责类型、两份 JSON 和共享读取入口。先读实际图片，标出入口、一个拐角和可测试的展品 ID。 | 原图可打开，负责人能在图上找到两个对照点。缺图时报告所需文件，待图片到位后再交付实测坐标。 |
| 场景接入 | Agent 2 只写 `components/scene/`，默认导出 `ExhibitionCanvas.tsx`（接收 active），内部挂载默认导出的 `Exhibits.tsx` 空插槽。Agent 1 将 Canvas 组件接入已有宿主。 | 进馆后 WASD 行走、靠墙显形、门洞能过。按住 Tab，核对入口、拐角及相邻 9000 刻度之间的 9 个网格间距。站内往返三次，核验 Canvas 节点和 WebGL 上下文复用。 |
| 展品接入 | Agent 3B 接手 `Exhibits.tsx`，实现光球、俯视标签、点击和 DOM 媒体内容，接入 Agent 1 的弹窗插槽；弹窗外壳和漫游输入仍由各自负责人维护。 | 分别打开图片、视频、小游戏，关闭后继续行走。把一颗光球的 x 加 1，俯视图上应向右移一格。 |
| 独立小游戏 | Agent 4 可并行开发，仅维护 `public/mini-games/game-01/`，入口为 `index.html`，资源用相对路径，大小随 iframe 容器调整。 | 先独立访问，再从展品打开；缩放、关闭、重开均可操作。 |
