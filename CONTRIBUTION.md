# 展品协作指南

## 提交一件展品

复制下面五行，填好后连同素材（图片、影片）发给负责介入网站的人（或 Agent）。位置可以直接圈在[展厅平面图](public/images/floorplan.png)上。

```text
展品名称 / 所属单元：
展签（一两句话，观众会看到什么、可以做什么）：
形式：图片 / 视频 / 互动网页 / 展厅内的 3D 装置
原文件或下载链接 / 作者与署名：
希望放在哪里：
```

## 两件墙面作品的交付尺寸

| 展品 | 现用素材（宽 × 高） | 建议交付 |
| --- | --- | --- |
| 身中宇宙 | 90 秒三面墙实时动画 | 无需提供影片。画面依次跨左墙、正墙、右墙，按实际墙宽自动分配。 |
| 地户·天门 | 2172 × 724 px 循环影片和同尺寸静帧 | 宽高比 3:1，高清稿可用 3840 × 1280 px。自左向右约等分七段，每踩一颗星揭开一段。 |

《身中宇宙》在 [展品配置](data/exhibits.json) 中用 `projectionArt: "body-cosmos"` 启用实时动画。配乐填在 `soundtrack` 中，`atSeconds` 是入场时间，`startSeconds` 是音频文件的起点，`durationSeconds` 是播放时长，单位均为秒。两段音乐在第 42–46 秒交叠。去掉 `projectionArt` 即可改用 `content.url` 指定的横向影片。

## 设计一个像《赋物工作室》的装置

在上面的资料之外，再附**一张草图和一条操作流程**。草图上圈出观众可以碰的部件，注明参考图里最想保留的细节。流程用观众的口吻写，例如：

> 我转动旋钮，屏幕上的符号跟着变。我把拉杆拉到底，球舱亮起，机器发出卡扣声。一张印着刚才符号的卡从槽口滑出，我点它收进票夹。

展品资料和这份设计说明可以直接交给制作同伴。已有原型的话，也请附上可打开的预览或短录屏。

## 给负责接入网站的人（或Agent）

在 [data/exhibits.json](data/exhibits.json) 的 `exhibits` 数组新增一条记录，使用唯一 ID。图片放在 `public/images/exhibits/`，视频放在 `public/videos/`，网址从 `/` 开始写。例如：

```json
{"id":"star-chart-01","title":"星图","position":[2,1.5,-1],"type":"image","display":"popup","content":{"url":"/images/exhibits/star-chart.jpg","description":"转盘上的刻线记录了星辰的位置。"}}
```

`position` 为示例坐标，依次是向右、高度、向下，单位为米。图片、视频和普通互动网页分别用 `image`、`video`、`iframe`，均配 `display: "popup"`。部分媒体格式会被 Git 忽略，交付时请确认同伴能拿到原文件。

### 多页文献 / 手稿：`display: "book"`

如果一件展品要用多张图片逐页翻看，用 `"type": "image"`、`"display": "book"`。此时 `content` 不写 `url`，改写 `description` 和至少两页的 `pages` 数组。每页的 `url` 必填；`alt` 可省略（默认用「展品名 · 第 N 页」）；`caption` 可省略（显示在当前页下方）。

```json
{
  "id": "book-01",
  "title": "阿布拉－梅林文献图册",
  "position": [2, 1.5, -1],
  "type": "image",
  "display": "book",
  "content": {
    "description": "……",
    "pages": [
      { "url": "/images/exhibits/book-01/01.jpg", "alt": "第 1 页描述", "caption": "第 1 页 · 题名" },
      { "url": "/images/exhibits/book-01/02.jpg", "alt": "第 2 页描述", "caption": "第 2 页 · 正文" }
    ]
  }
}
```

阅读器是一本摊开的书：每个跨页同时显示连续的左右两页。点击左页 / 右页、用底部「上一页／下一页」按钮，或按键盘的 ← → 翻动一张书页；翻过去的右页会成为下一跨页的左页。翻页使用 3D 翻页效果；系统开启“减少动态效果”时直接换跨页。仓库里的 `unit3-02-abramelin`、`unit3-03-wain-cats` 等是可直接参考的正式记录。

| 互动装置接口 | 接入方式 |
| --- | --- |
| 模型与预览 | 在 `public/mini-games/<装置名>/index.html` 提供独立预览。模型接收展厅传入的 Three.js，返回场景节点 `group`、逐帧更新方法 `update(dt)`、资源清理方法 `dispose()` 和装置自己的操作方法。[模型接口示例](public/mini-games/game-01/machine-model.d.ts) |
| 展厅内操作 | 在展品记录中填写 `type: "iframe"`、`display: "scene"`，让 `content.url` 指向独立预览。再按展品 ID 把对应组件接入[场景宿主](components/scene/Installation.tsx)，复用展厅的 Canvas、镜头和进出装置的操作。 |
| 收藏票卡（可选） | 观众实际领取时调用 [receiveTicket](stores/useTicketWalletStore.ts)，传入 `id`、`title`、`issuedAt`（ISO 时间），可附 `imageUrl`、`description`。每张新卡用新 ID，同次领取重试沿用原 ID。[票夹与 iframe 接口示例](docs/ticket-wallet.md) |

**一起验收一遍：** 从展厅点开展品，亲手完成一次操作，退出后能继续走动、声音停止；若发卡，按 B 打开票夹，应只新增一张与刚才选择一致的卡。
