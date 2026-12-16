# 第三单元前五件展品接入说明

本分支按 `AIArt.zip` 中《第三单元展陈布局图》的 1–5 号黄色点位，把第三单元「神谕倒悬」展品清单的前五项接入了 `data/exhibits.json`。其中导言是一件文献图像，沿用 `popup`；其余四件各有多张文献/图像，使用新增的 `display: "book"` 图册阅读器。

## 落点

平面图尺寸 1872×542 px，`floorplanWidthMeters = 48.275`、`floorplanDepthMeters = 15.333`，世界原点在整张平面图中心。把标注图与 `public/images/floorplan.png` 对齐后（约 2.25 倍，偏移 1162, 124），取黄色编号圆心的像素坐标，再按 `x = (u/1872 − 0.5) × 48.275`、`z = (v/542 − 0.5) × 15.333` 换算；高度沿用现有展品的 `1.5 m`。

| 编号 | 展品 | id | 展示 | position |
| --- | --- | --- | --- | --- |
| 1 | 引子：四人进入 Pardes 与“容器的破碎” | `unit3-01-pardes` | `popup`，单图 | `[12.481, 1.5, -0.871]` |
| 2 | 阿布拉－梅林仪式与博莱斯金庄园的崩坏 | `unit3-02-abramelin` | `book`，9 页 | `[16.356, 1.5, -3.179]` |
| 3 | 韦恩分形猫：八张组画 | `unit3-03-wain-cats` | `book`，8 页 | `[20.951, 1.5, -1.871]` |
| 4 | 迪伊镜与《以诺克语手稿》 | `unit3-04-dee-mirror` | `book`，3 页 | `[20.998, 1.5, 3.259]` |
| 5 | 伏尼契手稿（Voynich Manuscript） | `unit3-05-voynich` | `book`，2 页 | `[19.599, 1.5, 5.46]` |

核对：五个点距最近墙段约为 2.98 / 0.67 / 1.00 / 0.94 / 0.46 m，均大于玩家半径 0.24 m；与现有展品光球也都在 3 m 以上。位置来自示意标注图的换算，正式开放前仍建议现场试走一遍、按需微调 JSON 即可。

## 各展品内容

| id | 页面 / 图片 |
| --- | --- |
| `unit3-01-pardes` | 单幅《塔木德》早期印本照片（Eruvin 34b–35a，仅作文献意象，不是 Hagigah 14b 原页） |
| `unit3-02-abramelin` | 1898 年英译本卷首插画、题名页、首章、7×7 魔法方阵页；约 1750 年德文抄本手写方阵页；克劳利黄金黎明仪式袍照与博莱斯金时期肖像；1912 年庄园旧照、2019 年火灾后航拍 |
| `unit3-03-wain-cats` | 8 张路易斯·韦恩晚期猫画：迷幻猫、万花筒猫 II、哥特猫、纹样猫、三猫合唱、三猫歌舞、心火、代表猫 |
| `unit3-04-dee-mirror` | 黑曜石灵视镜正面、镜盒（带 Horace Walpole 手写标签）、1583 年《以诺克字母》手稿页 |
| `unit3-05-voynich` | 《伏尼契手稿》植物页与折页图表页（Beinecke MS 408） |

`book` 的写作方式见 `CONTRIBUTION.md`；阅读器支持点击页面左右区域、底部按钮、键盘 ← → 翻页，动画时长约 760 ms，`prefers-reduced-motion` 下直接换页。阅读器实现见 `components/ui/BookViewer.tsx` 与 `app/book-viewer.css`。

## 图片来源与授权

以下文件均在 `public/images/exhibits/` 下，已缩到适合网页的尺寸（多数长边 1600 px，图册页约 1000×1500）。

### `unit3-01-pardes`

- `talmud-early-print.jpg` — LGLou 摄，*Talmud-Druck von Daniel Bomberg und Ambrosius Froben*，**CC BY-SA 4.0**，[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Talmud-Druck_von_Daniel_Bomberg_und_Ambrosius_Froben.jpg)。Commons 说明：图中是 *Eruvin* 34b–35a，不是 *Hagigah* 14b 原页。展签/说明中已保留署名。

### `unit3-02-abramelin`

- `01-frontispiece-1898.jpg`、`02-title-page-1898.jpg`、`03-first-chapter-1898.jpg`、`04-magic-square-1898.jpg` — *The Book of the Sacred Magic of Abra-Melin the Mage*（S. L. MacGregor Mathers 译，John M. Watkins，1898）；Internet Archive [in.ernet.dli.2015.219100](https://archive.org/details/in.ernet.dli.2015.219100)，第 7 / 9 / 59 / 223 个图像页。作者 1918 年去世，作品已进入公有领域；该上传条目未另列许可标签。
- `05-manuscript-square-1750.jpg` — 约 1750 年德文抄本 *Cabala Mystica Aegyptiorum*，Internet Archive [Abramelin-CabalaMysticaAegyptiorum-CarrMagiques-1750_232](https://archive.org/details/Abramelin-CabalaMysticaAegyptiorum-CarrMagiques-1750_232)，第 4 个图像页。公有领域，条目未另列许可标签。
- `06-crowley-golden-dawn.jpg` — *Aleister Crowley, Golden Dawn*，**Public Domain**，[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Aleister_Crowley,_Golden_Dawn.jpg)。
- `07-crowley-boleskine.jpg` — *Aleister Crowley during Boleskine House era (1899-1915)*，**Public Domain**，[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Aleister_Crowley_during_Boleskine_House_era_(1899-1915).png)。
- `08-boleskine-1912.jpg` — *Boleskine house.png*，1912 年 *Manifesto of the M.M.M.* 第 21 页，**Public Domain**，[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Boleskine_house.png)。
- `09-boleskine-2019.jpg` — *Boleskine House.jpg*，Aaron Sneddon 摄，**CC BY-SA 4.0**，[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Boleskine_House.jpg)。页面 caption 已保留作者与许可。

### `unit3-03-wain-cats`

作者 Louis Wain（1860–1939）。原资料八张组图分辨率较低且未标注许可，这里换成可追溯的高清图源；中文页名是展示用说明性命名。

- `01-psychedelic-cat.jpg` — *L. Wain's psychedelic cat.jpg*，**Public Domain**，[Commons](https://commons.wikimedia.org/wiki/File:L._Wain%27s_psychedelic_cat.jpg)。
- `02-kaleidoscope-cat-ii.jpg` — *L. Wain's kaleidoscope cat II.jpg*，**Public Domain**，[Commons](https://commons.wikimedia.org/wiki/File:L._Wain%27s_kaleidoscope_cat_II.jpg)。
- `03-gothic-cat.jpg` — *A cat in "gothic" style*，Wellcome L0026931，**CC BY 4.0**，[Commons](https://commons.wikimedia.org/wiki/File:A_cat_in_%22gothic%22_style._Gouache_by_Louis_Wain,_1925-1939._Wellcome_L0026931.jpg)。
- `04-cat-of-patterns.jpg` — *A cat standing on its hind legs, formed by patterns supposed to be in the "Early Greek" style*，Wellcome L0026932，**CC BY 4.0**，[Commons](https://commons.wikimedia.org/wiki/File:A_cat_standing_on_its_hind_legs,_formed_by_patterns_supposed_Wellcome_L0026932.jpg)。
- `05-three-cats-singing.jpg` — *Three cats singing*，Wellcome L0026168，**CC BY 4.0**，[Commons](https://commons.wikimedia.org/wiki/File:Three_cats_singing._Gouache_by_Louis_Wain,_1925-1939._Wellcome_L0026168.jpg)。
- `06-three-cats-performing.jpg` — *Three cats performing a song and dance act*，Wellcome L0026312，**CC BY 4.0**，[Commons](https://commons.wikimedia.org/wiki/File:Three_cats_performing_a_song_and_dance_act._Gouache_by_Louis_Wellcome_L0026312.jpg)。
- `07-fire-of-mind.jpg` — *Wain Cats -- The Fire of the Mind Agitates the Atmosphere.jpg*，**Public Domain**，[Commons](https://commons.wikimedia.org/wiki/File:Wain_Cats_--_The_Fire_of_the_Mind_Agitates_the_Atmosphere.jpg)。
- `08-representative-cat.jpg` — *Wain cat -- representative.jpg*，**Public Domain**，[Commons](https://commons.wikimedia.org/wiki/File:Wain_cat_--_representative.jpg)。

提示：“韦恩画风变化＝精神分裂症病程”的流行说法缺乏可靠证据，这组展签只描述画面变化，不采用医学诊断叙述。CC BY 4.0 四张的署名已写入页面 `caption`；如裁切、改色需注明修改。

### `unit3-04-dee-mirror`

- `01-obsidian-mirror.jpg` — *John Dee's mirror British Museum 26 07 2013.jpg*，Vassil 摄，**CC0 1.0**，[Commons](https://commons.wikimedia.org/wiki/File:John_Dee%27s_mirror_British_Museum_26_07_2013.jpg)。
- `02-mirror-case.jpg` — *John Dee's mirror case British Museum 26 07 2013.jpg*，Vassil 摄，**CC0 1.0**，[Commons](https://commons.wikimedia.org/wiki/File:John_Dee%27s_mirror_case_British_Museum_26_07_2013.jpg)。
- `03-enochian-letters.jpg` — *Enochian letters (1583 manuscript).png*，Dr. John Dee，British Library Sloane MS 3188, f. 104，**Public Domain**，[Commons](https://commons.wikimedia.org/wiki/File:Enochian_letters_(1583_manuscript).png)。由 PNG 转为 JPEG，底色压成米白。

### `unit3-05-voynich`

- `01-botanical-folio.jpg` — *Voynich Manuscript (32).jpg*，**Public Domain**，[Commons](https://commons.wikimedia.org/wiki/File:Voynich_Manuscript_(32).jpg)。
- `02-foldout.jpg` — *Voynich Manuscript (158).jpg*，**Public Domain**，[Commons](https://commons.wikimedia.org/wiki/File:Voynich_Manuscript_(158).jpg)。
- 两张图均由 Beinecke Rare Book & Manuscript Library, Yale University 的 MS 408 扫描；Commons 页面原图可作更高分辨率的补充。

## 校验

- 新增 `tests/book-viewer.spec.ts` 验证 `book` 阅读器；数据校验会拒绝不足两页、缺 `url` 的 `book` 记录。
- 完整 `npm run typecheck`、`npm run build` 与新增浏览器测试均通过。
