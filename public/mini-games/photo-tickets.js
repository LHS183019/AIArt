import { createTicketContext } from './ticket-canvas.js';

export const ITEMS = [
  { kind: 'image', src: './assets/view-01.jpg', alt: '陈哲《星骨仪：流光盏》实拍图 01' },
  { kind: 'image', src: './assets/view-02.jpg', alt: '陈哲《星骨仪：流光盏》实拍图 02' },
  { kind: 'image', src: './assets/view-03.jpg', alt: '陈哲《星骨仪：流光盏》实拍图 03' },
  { kind: 'video' }
];

export const REELS = [
  {
    code: 'COLL. NO. 184-B',
    fileCode: 'ARCHIVE NO. 184-B // UNIT 01-D',
    stamp: '存疑 · 封存',
    title: '独角飞猿',
    latin: 'Cercopithecus icarocornu',
    year: '1952.08',
    loc: '亚马逊上游雾林 · 3°14′S 68°41′W',
    author: 'P. Ameisenhaufen（1955 失踪）',
    img: './assets/specimen-01.jpg',
    corrupted: false,
    anomaly: { x: 0.62, y: 0.34, label: '异常：前额角质与鸟翼接缝' },
    subtitle: '【1952 胶片残段】额生单角、背负鸟翼之灵长目标本，游离于演化树之外。',
    notes: [
      '1952 年雨季采集于亚马逊支流，体长约 58 厘米。其颅骨额部生有一枚致密角质独角，肩胛处连接一对完整飞羽。',
      '解剖记录显示其翼骨并非后期拼装，但<span class="redacted" tabindex="0">胸腔内未发现常规声带，临终前仅发出类似铜管共振的低频震动</span>。当地部落拒绝直视该标本，称其为“界限的使者”。'
    ]
  },
  {
    code: 'COLL. NO. 209-F',
    fileCode: 'ARCHIVE NO. 209-F // UNIT 01-D',
    stamp: '高危 · 浸制',
    title: '十二足毒蛇',
    latin: 'Solenoglypha polipodida',
    year: '1953.11',
    loc: '印度泰米尔纳德邦废庙地窖',
    author: 'P. Ameisenhaufen（1955 失踪）',
    img: './assets/specimen-02.jpg',
    corrupted: false,
    anomaly: { x: 0.48, y: 0.56, label: '异常：十二枚不对称爪肢' },
    subtitle: '【1953 浸制档案】身长逾三米、腹侧密生十二枚细爪，据称能以尖啸令猎物失神。',
    notes: [
      '浸制于高浓度福尔马林玻璃罐内，体表呈灰白鳞状，沿躯干两侧生出十二枚类似蜥蜴的细小爪肢。',
      '野外笔记称该物种并不依靠毒液捕猎，而是通过极尖锐的啸音让目标陷入僵直；<span class="redacted" tabindex="0">罐体封存后第七夜，暗房录音带仍录得长达四分钟的细碎爬行与刮擦声</span>。'
    ]
  },
  {
    code: 'COLL. NO. 311-K',
    fileCode: 'ARCHIVE NO. 311-K // UNIT 01-D',
    stamp: '解剖 · 未解',
    title: '尼安德特半人马',
    latin: 'Centaurus neandertalensis',
    year: '1954.04',
    loc: '中欧石灰岩洞穴第 IV 沉积层',
    author: 'P. Ameisenhaufen（1955 失踪）',
    img: './assets/specimen-03.jpg',
    corrupted: false,
    anomaly: { x: 0.42, y: 0.44, label: '异常：人胸廓与马脊柱无缝愈合' },
    subtitle: '【1954 骨骼清理】人类上半身胸廓与四足马科脊柱无缝接合，动摇理性分类边界。',
    notes: [
      '发掘于封闭岩洞，骨架保存近乎完整：上半身为类人颅骨与双臂，腰椎向下直接过渡为四足蹄类胸腔与骨盆。',
      '多组骨缝检验未见人工拼接痕迹。教授在页边用红铅笔潦草写下：<span class="redacted" tabindex="0">“如果自然秩序允许此物存在，那么我们亲手划定的理性边界本身便是幻觉。”</span>'
    ]
  },
  {
    code: 'COLL. NO. 404-X',
    fileCode: 'ARCHIVE NO. 404-X // LOST REEL',
    stamp: '毁损 · 禁阅',
    title: '失踪卷宗（曝光毁损）',
    latin: 'Index Ignotus · 1955',
    year: '1955.11.04',
    loc: '苏格兰阿伯丁郡地下档案室',
    author: '记录中断',
    img: '',
    corrupted: true,
    anomaly: { x: 0.5, y: 0.5, label: '底片灼毁 · 无法成像' },
    subtitle: '【1955 最后残卷】阿迈森豪芬教授失踪前最后一卷胶片，显影后仅余灼痕与噪点。',
    notes: [
      '1955 年 11 月，教授在整理完本批异常造物档案后杳无音讯。留在暗房显影槽内的最后一卷 16mm 胶片完全过曝灼毁。',
      '自然法则的幽暗边缘永远留有无法归类的惊异（Wonder）。<span class="redacted" tabindex="0">当观察不再足以安放恐惧，人类便不再甘于旁观——由此推开第二单元「仪式与符号」之门。</span>'
    ]
  }
];

/** @param {number} [resolution] Use 1 to match a previously saved 360 × 480 print. */
export function drawScaphe(imgSource, resolution) {
  const g = createTicketContext(resolution);

  // Deep obsidian gallery background
  g.fillStyle = '#060606';
  g.fillRect(0, 0, 360, 480);

  // Antique brass double hairline frame
  g.strokeStyle = 'rgba(218, 178, 110, 0.42)';
  g.lineWidth = 1;
  g.strokeRect(14, 14, 332, 452);

  const winX = 28, winY = 30, winW = 304, winH = 264;
  g.fillStyle = '#020202';
  g.fillRect(winX, winY, winW, winH);

  if (imgSource) {
    const iw = imgSource.naturalWidth;
    const ih = imgSource.naturalHeight;
    const scale = Math.max(winW / iw, winH / ih);
    const sw = winW / scale;
    const sh = winH / scale;
    const sx = (iw - sw) / 2;
    const sy = (ih - sh) / 2;
    g.save();
    g.beginPath();
    g.rect(winX, winY, winW, winH);
    g.clip();
    g.drawImage(imgSource, sx, sy, sw, sh, winX, winY, winW, winH);
    g.restore();
  }

  // Subtle brass border around image window
  g.strokeStyle = 'rgba(218, 178, 110, 0.36)';
  g.strokeRect(winX, winY, winW, winH);

  // Delicate astronomical Scaphe ring accent divider
  g.beginPath();
  g.moveTo(46, 326);
  g.lineTo(164, 326);
  g.moveTo(196, 326);
  g.lineTo(314, 326);
  g.strokeStyle = 'rgba(218, 178, 110, 0.35)';
  g.lineWidth = 0.8;
  g.stroke();

  g.beginPath();
  g.arc(180, 326, 7, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(230, 198, 138, 0.72)';
  g.stroke();

  // Card typography
  g.fillStyle = '#f5f1e8';
  g.textAlign = 'center';
  g.font = '400 21px "Songti SC", "Noto Serif SC", serif';
  g.fillText('星骨仪：流光盏', 180, 372);

  g.fillStyle = 'rgba(238, 234, 226, 0.68)';
  g.font = 'italic 11px Georgia, serif';
  g.fillText('Celestial-cranial Instrument: Scaphe of Light', 180, 398);

  g.fillStyle = 'rgba(226, 194, 138, 0.78)';
  g.font = '11px -apple-system, sans-serif';
  g.fillText('陈哲 · 2022–2023', 180, 424);

  g.fillStyle = 'rgba(238, 234, 226, 0.42)';
  g.font = '9.5px monospace';
  g.fillText('UNIT 01 · ANCIENT TIME & COSMOS', 180, 448);

  return g.canvas;
}

export function drawArchive(idx, im) {
  const r = REELS[idx];
  const g = createTicketContext();

  // Yellowed vintage archive index card
  g.fillStyle = '#d3cab3';
  g.fillRect(0, 0, 360, 480);

  // Coarse paper speckles
  for (let i = 0; i < 650; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(30,25,18,0.08)' : 'rgba(255,250,235,0.12)';
    g.fillRect(Math.random() * 360, Math.random() * 480, 1.5, 1.5);
  }

  // Border
  g.strokeStyle = '#252019';
  g.lineWidth = 1.5;
  g.strokeRect(14, 14, 332, 452);

  // Specimen photo frame
  const wx = 28, wy = 34, ww = 304, wh = 228;
  g.fillStyle = '#090908';
  g.fillRect(wx, wy, ww, wh);
  if (im && im.complete && im.naturalWidth > 0) {
    const sc = Math.max(ww / im.naturalWidth, wh / im.naturalHeight);
    const sw = ww / sc, sh = wh / sc;
    g.save();
    g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
    g.filter = 'grayscale(100%) contrast(1.15)';
    g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, wx, wy, ww, wh);
    g.restore();
  } else {
    // Burnt reel pattern
    g.fillStyle = '#d8cfb8';
    g.font = 'bold 13px monospace';
    g.textAlign = 'center';
    g.fillText('FILM DAMAGED // 1955.11.04', 180, 152);
  }
  g.strokeStyle = '#1d1914';
  g.strokeRect(wx, wy, ww, wh);

  // Distressed red stamp
  g.save();
  g.translate(274, 294);
  g.rotate(-0.14);
  g.strokeStyle = 'rgba(146, 36, 26, 0.85)';
  g.lineWidth = 2;
  g.strokeRect(-42, -13, 84, 26);
  g.fillStyle = 'rgba(146, 36, 26, 0.88)';
  g.font = 'bold 11px "Songti SC", serif';
  g.textAlign = 'center';
  g.fillText(r.stamp, 0, 4);
  g.restore();

  // Typewriter fields
  g.fillStyle = '#181511';
  g.textAlign = 'left';
  g.font = 'bold 11px "Courier New", monospace';
  g.fillText(r.code, 28, 292);

  g.font = 'bold 21px "Songti SC", serif';
  g.fillText(r.title, 28, 330);

  g.font = 'italic 12px Georgia, serif';
  g.fillStyle = '#3d352a';
  g.fillText(r.latin, 28, 354);

  g.strokeStyle = 'rgba(28, 25, 21, 0.35)';
  g.beginPath(); g.moveTo(28, 372); g.lineTo(332, 372); g.stroke();

  g.font = '11px "Courier New", monospace';
  g.fillStyle = '#2b251d';
  g.fillText(`YEAR: ${r.year}`, 28, 396);
  g.fillText('ARCHIVE: 奇珍异物档案馆 (UNIT 01-D)', 28, 418);
  g.fillStyle = '#5a4e3e';
  g.font = '10px "Courier New", monospace';
  g.fillText('PROF. P. AMEISENHAUFEN // FAUNA SECRETA', 28, 444);

  return g.canvas;
}
