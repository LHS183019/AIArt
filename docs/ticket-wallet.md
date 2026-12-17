# 我的票夹：接入与验收

票夹宿主挂在根布局，独立于页面转场和 Canvas，仅在 `/exhibition` 展厅中显示入口；首页及展品弹窗不显示票夹入口，票卡数据仍然保留。漫游时按 **B** 打开。打开会清空行走输入、释放鼠标，并记住打开前是否正在漫游：从漫游打开，收起后直接恢复；从候机界面打开，收起后仍保持暂停。鼠标状态继续以原生 `pointerlockchange` 为准。

抽出普通展品票卡时，图片会随窗口大小等比缩放，卡面只保留一处标题、展品说明和收藏信息。仅赋物工作室的纸印（`artworkKind: 'talisman-v1'`）提供重命名、打印与下载。点击卡面可放回票夹。

## 统一接收入口（Agent 3B）

```tsx
import { receiveTicket } from '@/stores/useTicketWalletStore';
import type { TicketInput } from '@/types/ticket';

// 在一次制卡完成时生成并保存 ID；失败重试仍使用这一 ID。
const ticket: TicketInput = {
  id: crypto.randomUUID(),
  title: '观众为这张卡起的名称',
  issuedAt: new Date().toISOString(),
  description: '这一次制作的文字记录',
  imageUrl: '/images/my-stamp.svg',
};
const receipt = receiveTicket(ticket);
// accepted: 本次是否新入包；persisted: 是否已落盘。
// reason: duplicate | invalid | unavailable（仅拒收时存在）。
```

`id` 是**每次制卡**的唯一标识，不是展品 ID。同一次制作重发会得到 `accepted:false, reason:'duplicate'`；在同一展品再次制作，必须使用新 ID。新卡插入数组第 0 项，在视觉叠放中位于最前层，显示“新入藏”。

必填：`id`（1–160 字符）、`title`（1–100 字符）、可解析的 ISO `issuedAt`。可选 `description`（最多 2000 字符）、`imageUrl`（最多 2 MB 字符）。图片使用站点路径 `/…` 或 `data:image/png|jpeg|webp|svg+xml`；不可持久化的 `blob:` URL 应先转换成 data URL。不传图片时由 ID 生成稳定的黑白几何印记。图片通过 `<img>` 展示，绝不注入原始 SVG/HTML。

## 同源 iframe

```js
const ticket = { id: creationId, title: cardTitle, issuedAt: new Date().toISOString(), imageUrl: stampDataUrl };
parent.postMessage({ type: 'exhibition:ticket', ticket }, location.origin);
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== parent) return;
  if (event.data.type === 'exhibition:ticket-result' && event.data.id === creationId) {
    // accepted / persisted / reason 与 React 入口一致。
  }
});
```

宿主只接收当前页面自身、当前页面内同源 iframe 的消息；回执发给来源窗口与精确 origin。不要自行写 localStorage。刷新或重开小游戏如要重发同一次制作，需保留原 creationId。

## 保存与交互

- 本地键：`exhibition.ticket-wallet.v1`，版本化 `{version:1,tickets:[…]}`。SSR 不读取 localStorage；客户端挂载后恢复。关闭展品、导航与刷新均不会清除票卡。
- 存储被禁用或配额耗尽时仍留在当前页面内存，票夹内显示“未能保存，请保留此页面”，回执 `persisted:false`。损坏的旧数据不会使界面崩溃。不同标签页监听 storage 事件合并。
- 清除浏览器站点数据会清除票卡；各浏览器、主机名及端口之间不共享。
- 票夹从画面下缘抬起后翻开左封皮；封皮、折痕、卡袋和搭扣均为 DOM/CSS 线描物件。全屏 dialog 本身透明，背后的实时画面从 0 淡入 4px 模糊并轻压暗 8%，收起时退回清晰。不使用背景截图，原来的实时 Canvas 和相机始终保留。
- 卡片用稳定 `layoutId` 在自己的卡袋与查看态之间共享布局动画；点卡抽出放大，再点卡沿原路插回，原袋保留，收回后恢复按钮焦点。搭扣或 Esc 会先将正在查看的卡插回，然后折合、放下票夹。原生 dialog 提供焦点约束；减少动态偏好下立即切换。超过六张可用物件下沿的页签翻页。
- 封面和夹脊不印文字或张数，名称只印在卡边，无独立标题、说明面板与关闭框。张数保留在展厅入口图标旁。内外封面由同一个旋转角度同步切换可见性，包含整面的边框和内袋层，避免背面内袋透出，以及外封面白边在翻开后滞留；不使用延时隐藏。候机界面打开票夹时，展名、英文标题及操作区保留在背景中；漫游中打开时，背景仍为原来的漫游视野。普通漫游中按 Esc 仍显示完整候机界面。
- 从漫游打开时，搭扣、B 或 Esc 触发关闭，会在可信用户事件内同步申请鼠标锁定；合拢、放下期间仍禁止移动和环视，物件完全收起后再放开输入。`isWalletClosing` 只允许提前申请原生锁定，不允许提前行走。锁定失败、失焦或权限被拒绝时回到正常候机界面，不伪造锁定成功。

## 参考与借用的动作

- [Bellroy Slim Sleeve 官方实物演示](https://www.youtube.com/watch?v=spmL1PtXyjk)：借用拉片带出票叠、卡边逐层露出的动作。
- [Apple Wallet 整理票卡](https://support.apple.com/en-euro/guide/iphone/iphbea35dbc4/ios)：借用票卡重叠和最新票卡前置的阅读方式。
- [Motion 共享布局动效](https://motion.dev/docs/react-layout-animations)：借用同一 `layoutId` 从原槽扩展、再回到原槽的连续空间关系。本仓库沿用已安装的 `framer-motion@15.0.1`。

## 实际网页验收

`tests/ticket-wallet.spec.ts` 通过真实接收消息生成测试卡，未向正式数据添加样例。截图在 `artifacts/ticket-wallet/`：空、一、五张、展开、移动端。测试浏览器使用隔离上下文，不影响观众的本地票夹。

运行 `npm run typecheck`、`npm run build`，以及指向本机服务的 `npm run test:e2e`。票夹专项覆盖：接收及重复 ID、iframe 回执、无效输入、刷新和首页往返、连续布局尺寸变化、原位归还与焦点、Esc、减少动态、移动端、原生鼠标锁定后 B 解锁和继续锁定。

`tests/wallet-object.spec.ts` 用真实原生锁定走到机位，解锁后点击入口，录下“拿起 → 翻开 → 抽卡 → 插回 → 合上”。通过 WebGL2 的实际相机矩阵上传，核对全过程位置、朝向与 Canvas 身份未变，且打开期间按 W、移动鼠标仍不改变机位。观测仅注入隔离测试浏览器，不为生产应用添加调试入口。录像与前后截图保存在 `artifacts/ticket-wallet/`。

录屏使用 CDP 采集真实帧及时间戳（无剪接、无插画替换），绕过 Windows 上 Playwright 内置录制关闭时的挂起问题。原始帧在被 Git 忽略的 `artifacts/ticket-wallet/raw/object-frames/`；`sequence.ffconcat` 保存帧顺序及实际持续时间，使用 FFmpeg 转成 `object-sequence.mp4`。`recording-evidence.json` 记录帧数、时长与前后相机矩阵。矩阵来自单位变换的星尘 Points 的实际 `modelViewMatrix`，等价于主相机的 view matrix。
