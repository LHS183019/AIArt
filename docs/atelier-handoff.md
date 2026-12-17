# 赋物工作室 · Officina Sigillorum

展厅中的入口为 `game-test-01` 光球，单独体验可打开 `/mini-games/game-01/index.html`。两处使用同一个模型和同一份选项表。

## 给策展与美术同伴

可直接拉杆制作默认款，也可用双旋钮调整纸色、纸形、金属或印形。中央大印记实时预览，四角显示当前四项选择，取出的印样沿用屏幕定格时的黑底、金属线色和四角标注。在票夹中抽出纸印即可重命名。

颜色、名称与印样绘制在 [talisman.js](../public/mini-games/game-01/talisman.js)。下旋钮可依次选取 14 种印形，首尾相接。

- E01–E05 为火、水、风、土、灵，取自《仪式魔法全书》下册（枫树林，2021）第 328 页图 3 中五芒星的五个顶点。
- K10 为王国，P01–P07 依次为土星、木星、火星、太阳、金星、水星、月亮。符号与路径对应参考表 3《生命之树三十二条智慧路径》。印形和金属可自由搭配。
- G03 为玫瑰十字，沿用旧印形编号和机身角标「玫瑰」。从「火」反向转一格即可选取。

[talisman.js](../public/mini-games/game-01/talisman.js) 内置 F01–F06 与下表的 G01–G06 两套印形，供票夹还原旧票。C 区「符印与星象」展位展示太阳徽章与迪伊七统护符的[对照图](../public/images/exhibits/c-sigils.svg)。页码按书内印刷页计。

| 角标 | 票夹名称 | 原书图例 |
| --- | --- | --- |
| 五芒 | 元素五芒星 | 第八册图 3，第 328 页，五芒星的元素对应 |
| 六芒 | 行星六芒星 | 第八册图 7，第 334 页，六芒星的行星对应 |
| 玫瑰 | 玫瑰十字 | 第八册图 10，第 339 页，画出玫瑰十字 |
| 三角 | 十字与三角形 | 第八册图 1，第 319 页，十字架与三角形 |
| 太阳 | 太阳徽章 | 第七册图 11，第 279 页，太阳与米迦勒的徽章 |
| 七统 | 迪伊七统护符 | 第七册图 21，第 289 页，迪伊的七统护符 |

## 给接入同伴

`createSession()` 管理一次制作。上旋钮在纸色、纸形、金属、印形之间循环，下旋钮调节当前选项。两个旋钮均可点击或右拖顺转、左拖逆转。纸色用于外框，金属决定整枚刻印的线色。`seal()` 在待机或选配期间即可返回冻结成品，含 `id`、`issuedAt`、`paperColor`、`paperShape`、`sigilMaterial`、`sigilShape`。槽口出纸和票夹共用 `renderCard()`，取卡时收录，重试沿用同一 ID。[接口定义](../public/mini-games/game-01/talisman.d.ts)

验收时制作「青黛 · 门 · 银 · 水」。拉杆前回退改一项，再改回。取卡后核对屏幕与票夹上的印样。再做一张，中途退出，检查票夹数量。

### 票夹和打印接线

`types/atelier.ts` 的 `AtelierCardResult` 复用冻结的 `TalismanResult`，`CompatibleAtelierCardResult` 同时接受旧 `color/shape/symbol` 成品。`atelierCardToTicket(result)` 对 V1.0 直接复用 `renderCard(result)`。票夹按保存的四项属性还原旧版白底纸样，较早的三项守护印保留原图。

取卡时调用 `receiveTakenAtelierCard(result)`。`accepted` 表示本次新增，`persisted` 表示已落盘。若 `persisted:false`，请保留原冻结结果、允许同 ID 重试。重试成功可能返回 `{accepted:false,persisted:true,reason:'duplicate'}`，此时也应视为取卡收录完成，不要创建新 ID。重复接收不会增加副本。

打开纸印后，点击「打印纸样」调用浏览器打印。打印和「下载印样」共用当前图案。「重命名」将藏品名称保存在当前浏览器，下载文件也使用这个名称。
