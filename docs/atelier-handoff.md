# 赋物工作室场景装置交接

- `data/exhibits.json` 的 `game-test-01` 使用 `display: "scene"`；图片、视频和普通 iframe 使用 `display: "popup"`。
- 点击场景装置光球调用 `useExhibitionStore.getState().enterInstallation(id)`，场景组件监听 `activeInstallationId` 并负责相机、输入和退出；结束时调用 `exitInstallation()`。离开展馆自动清空该状态。
- 本文件描述待接入的共享接口；装置组件尚未接入，暂不能进行场景内制作。
- 共同卡片结构为 `types/atelier.ts` 中的 `AtelierCardResult`：`id`、`issuedAt`、`color`、`shape`、`symbol`。每次制卡创建一个 ID；重试同一张沿用该 ID。
- 成功从槽口取卡时调用 `receiveTakenAtelierCard(result)`（`lib/atelierCard.ts`）；制作途中退出不得调用。它将结果转换为带对应颜色、形状、符号的 SVG 图片，再调用票夹 `receiveTicket`，使用同一 ID 去重。
- 票夹仍使用现有存储与入口；不直接写入 localStorage。装置组件接入后需测试中途退出、取卡退出、连续两张和票夹卡面。
