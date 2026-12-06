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

## 3. 核心架构硬约束
- **持久化 Canvas**：禁止在路由跳转时重新加载 Canvas（需保持 WebGL 上下文）。
- **状态边界**：R3F hooks（`useThree`, `useFrame`）只能在 `<Canvas>` 子树内调用。DOM 覆盖层与 3D 场景的通信，必须通过独立的 Zustand store 中转，严禁依赖外层 React Context 穿透。
- **转场**：路由跳转使用 Next.js `<ViewTransition>`，弹窗使用 Framer Motion 做淡入淡出。

## 4. 场景视觉与交互规范
- **星空尘埃**：使用 `<Points>` 生成大面积随机分布的粒子，纯白微弱光，带缓慢漂浮闪烁动画。
- **隐形震荡墙**：不用实体模型。用 Plane + 自定义 ShaderMaterial。计算相机距离，小于阈值时触发正弦波 (sin) 震荡显形，配合 Bloom 后处理发光。
- **调试模式（必须实现）**：按 `Tab` 键切换至俯视正交相机。此时需显示所有隐形墙的半透明线框，地面铺设底图，展品显示名称标签。松开 `Tab` 恢复第一人称。
- **第一人称漫游**：使用 Drei 的 `PointerLockControls`，支持 WASD 移动。

## 5. 数据字典与 JSON 规范（严禁硬编码）
必须创建 `types/index.ts` 并用 TS 接口严格定义 JSON 结构。严禁出现 `any` 类型。
- **空间布局 (`data/layout.json`)**：包含 `floorplan` (底图路径) 和 `walls` 数组（定义每面墙的 start、end 坐标及 height）。
- **展品内容 (`data/exhibits.json`)**：包含 `exhibits` 数组。
  - 关键字段：`id`, `title`, `position` (三维坐标), `type` ('image' | 'video' | 'iframe'), `content` (包含 url 和 description)。
  - 增删展品或修改位置，**只能通过修改这两个 JSON 文件完成**。

## 6. 目录结构
- `app/page.tsx`：入口页
- `app/exhibition/page.tsx`：展馆页
- `components/scene/`：3D 场景组件（粒子、墙体、光球）
- `components/ui/`：DOM 覆盖层（弹窗、按钮、加载态）
- `stores/`：Zustand 状态
- `data/`：JSON 配置文件
- `types/`：TypeScript 类型定义
- `public/`：静态资源（图片、视频、模型、独立小游戏等）