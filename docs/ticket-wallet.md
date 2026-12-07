# 我的票夹：接入与验收

票夹挂在根布局，独立于页面转场和 Canvas。首页、展馆、展品弹窗都有入口；漫游时按 **B** 打开。打开会清空行走输入、释放鼠标，收起后显示“继续漫游”，由观众点击再次申请锁定。鼠标状态继续以原生 `pointerlockchange` 为准。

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
- 存储被禁用或配额耗尽时仍留在当前页面内存，票夹显示“浏览器未能保存票卡”，回执 `persisted:false`。损坏的旧数据不会使界面崩溃。不同标签页监听 storage 事件合并。
- 清除浏览器站点数据会清除票卡；各浏览器、主机名及端口之间不共享。
- 卡片用稳定 `layoutId` 在卡叠与查看态之间共享布局动画；原槽保留，收回后恢复按钮焦点。Esc 先放回卡，再收起票夹。原生 dialog 提供焦点约束；减少动态偏好下立即切换。

## 参考与借用的动作

- [Bellroy Slim Sleeve 官方实物演示](https://www.youtube.com/watch?v=spmL1PtXyjk)：借用拉片带出票叠、卡边逐层露出的动作。
- [Apple Wallet 整理票卡](https://support.apple.com/en-euro/guide/iphone/iphbea35dbc4/ios)：借用票卡重叠和最新票卡前置的阅读方式。
- [Motion 共享布局动效](https://motion.dev/docs/react-layout-animations)：借用同一 `layoutId` 从原槽扩展、再回到原槽的连续空间关系。本仓库沿用已安装的 `framer-motion@15.0.1`。

## 实际网页验收

`tests/ticket-wallet.spec.ts` 通过真实接收消息生成测试卡，未向正式数据添加样例。截图在 `artifacts/ticket-wallet/`：空、一、五张、展开、移动端。测试浏览器使用隔离上下文，不影响观众的本地票夹。

运行 `npm run typecheck`、`npm run build`，以及指向本机服务的 `npm run test:e2e`。票夹专项覆盖：接收及重复 ID、iframe 回执、无效输入、刷新和首页往返、连续布局尺寸变化、原位归还与焦点、Esc、减少动态、移动端、原生鼠标锁定后 B 解锁和继续锁定。
