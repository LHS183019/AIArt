# 第二单元 B 区 · 预知未来

两件展品沿用展厅的光球、地图路线和弹窗。展位与展签在 `data/exhibits.json` 中维护。修改位置时，白线展具随光球移动。

| ID | 展具 | 独立预览路径 |
| --- | --- | --- |
| unit2-b-tarot | 开放牌桌 | /mini-games/unit2-b-divination/tarot.html |
| unit2-b-orb | 水晶球与托座 | /mini-games/unit2-b-divination/index.html |

## 维护

站点使用 `public/mini-games/unit2-b-divination/` 下的适配版和相邻 `game-01` 中已随站发布的 Three.js r187 模块。两个入口的 import map 负责模块解析。RoomEnvironment.js 及许可取自锁定版本的 three。升级时同步检查这三处。

- `artwork.js` 保留模型、绘图和八张牌的名称及解说。绘图顺序与 cards 数组对应。
- `exhibit.js` 处理展柜构图和操作。点击扇形牌组选择主牌，点击主牌翻面。归位保留选牌。水晶球支持拖动、滚轮和方向键。
- `stage.css` 控制窄屏布局。三张 WebP 来自素材包，供三维展柜初始化失败时查看。
- 测试时先启动本地站点，再运行 `npm run test:e2e -- material-displays overview-route`。进入第二单元后，另从展厅点击两处光球，验证关闭后恢复漫游。
