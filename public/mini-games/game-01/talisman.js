// Option names, meanings and physical attributes from the curatorial specification.
export const stages = [
  { key: 'paperColor', phase: 'color', title: '赋色', english: 'Colour', guide: '择一色，作为无形之意的底色。',
    options: [
      {"id":"C01","name":"素白","meaning":"空白、可能性","description":"尚未被书写的事物。","detail":"#E5DCC8"},
      {"id":"C02","name":"赤赭","meaning":"意志、行动","description":"使静止之物开始运动。","detail":"#A35E50"},
      {"id":"C03","name":"琥珀","meaning":"光明、希望","description":"使隐没之物得以显现。","detail":"#C4A36B"},
      {"id":"C04","name":"青黛","meaning":"静默、内省","description":"聆听不可见之物。","detail":"#657989"},
      {"id":"C05","name":"苍绿","meaning":"生长、联结","description":"使不同的事物彼此相通。","detail":"#718477"}
    ] },
  { key: 'paperShape', phase: 'paper', title: '定界', english: 'Boundary', guide: '为此意，划定一处栖身之所。',
    options: [
      {"id":"B01","name":"碑","meaning":"保存、记忆","description":"使此刻成为可以留存之物。","detail":"长方形"},
      {"id":"B02","name":"基","meaning":"稳定、秩序","description":"为无形之物建立根基。","detail":"正方形"},
      {"id":"B03","name":"环","meaning":"完整、守护","description":"划分内外，守护其中之物。","detail":"圆形"},
      {"id":"B04","name":"隙","meaning":"转变、穿越","description":"在既有边界之间寻找通路。","detail":"菱形"},
      {"id":"B05","name":"门","meaning":"探索、未知","description":"为尚未抵达之处留下一道入口。","detail":"拱顶形"}
    ] },
  { key: 'sigilMaterial', phase: 'material', title: '择质', english: 'Materia', guide: '使无形之意，寄于有形之质。',
    options: [
      {"id":"M01","name":"铅","meaning":"时间、持守、边界","description":"深灰、沉重、细微氧化痕迹","detail":"♄ 土星"},
      {"id":"M02","name":"锡","meaning":"丰盈、成长、容纳","description":"柔和银灰、磨砂","detail":"♃ 木星"},
      {"id":"M03","name":"铁","meaning":"勇气、行动、抵御","description":"冷灰、锻打痕迹","detail":"♂ 火星"},
      {"id":"M04","name":"金","meaning":"光明、希望、尊严","description":"温暖、哑金、细腻反光","detail":"☉ 太阳"},
      {"id":"M05","name":"铜","meaning":"亲爱、联结、和谐","description":"暖铜色、少量青绿氧化痕迹","detail":"♀ 金星"},
      {"id":"M06","name":"汞","meaning":"流动、智性、转换","description":"液态银白、高反射感","detail":"☿ 水星"},
      {"id":"M07","name":"银","meaning":"直觉、映照、内省","description":"冷白、柔和反光","detail":"☽ 月亮"}
    ] },
  { key: 'sigilShape', phase: 'sigil', title: '印形', english: 'Sigil', guide: '选择要刻下的印形。',
    options: [
      { id: 'E01', name: '火', meaning: '意志、热情、转化', description: '尖端向上的三角形。', detail: '五芒星右下角' },
      { id: 'E02', name: '水', meaning: '情感、直觉、流动', description: '尖端向下的三角形。', detail: '五芒星右上角' },
      { id: 'E03', name: '风', meaning: '思维、交流、自由', description: '一横穿过正三角形。', detail: '五芒星左上角' },
      { id: 'E04', name: '土', meaning: '物质、安定、生长', description: '一横穿过倒三角形。', detail: '五芒星左下角' },
      { id: 'E05', name: '灵', meaning: '精神、超越、联结', description: '八根轮辐汇于圆心。', detail: '五芒星顶角' },
      // 《生命之树三十二条智慧路径》表 3。同一印形可对应多条路径。
      { id: 'K10', name: '王国', meaning: '王国', description: '两条斜线在圆心交叉。', detail: '10 Malkuth' },
      { id: 'P01', name: '土星', meaning: '领会、世界', description: '十字下方伸出弯钩。', detail: '03 Binah · 32 Tav' },
      { id: 'P02', name: '木星', meaning: '仁慈、命运之轮', description: '弧线向左下折回，接入十字。', detail: '04 Chesed · 21 Kaph' },
      { id: 'P03', name: '火星', meaning: '力量、高塔', description: '箭头从圆周指向右上方。', detail: '05 Geburah · 27 Peh' },
      { id: 'P04', name: '太阳', meaning: '美、太阳', description: '圆心一点。', detail: '06 Tiphereth · 30 Resh' },
      { id: 'P05', name: '金星', meaning: '胜利、女帝', description: '圆下悬着十字。', detail: '07 Netzach · 14 Daleth' },
      { id: 'P06', name: '水星', meaning: '宏伟、魔法师', description: '上弧、中圆、下十字。', detail: '08 Hod · 12 Beth' },
      { id: 'P07', name: '月亮', meaning: '根基、女祭司', description: '向左开口的弯月。', detail: '09 Yesod · 13 Gimel' },
      { id: 'G03', name: '玫瑰十字', label: '玫瑰', meaning: '玫瑰十字', description: '圆环围绕十字的交点。', detail: '《仪式魔法全书》下册，第 339 页' }
    ] }
];

const dialPhases = stages.map(stage => stage.phase);
function defaults() {
  return Object.fromEntries(stages.map(stage => [stage.key, stage.options[0].id]));
}

export function createSession() {
  let phase = 'idle';
  let selection = defaults();
  let result = null;
  function stepStage(delta) {
    const index = dialPhases.indexOf(phase);
    if (!Number.isInteger(delta) || !delta || (index < 0 && phase !== 'idle')) return;
    const start = phase === 'idle' && delta < 0 ? 0 : index;
    const n = dialPhases.length;
    phase = dialPhases[((start + delta) % n + n) % n];
  }
  return {
    get phase() { return phase; },
    get selection() { return { ...selection }; },
    get result() { return result; },
    turn(delta) {
      if (phase === 'idle' && Number.isInteger(delta) && delta !== 0) phase = 'color';
      const stage = stages.find(s => s.phase === phase);
      if (!stage || !Number.isInteger(delta)) return;
      const n = stage.options.length;
      const index = stage.options.findIndex(o => o.id === selection[stage.key]);
      selection[stage.key] = stage.options[((index + delta) % n + n) % n].id;
    },
    stepStage,
    confirm() { stepStage(1); },
    back() { stepStage(-1); },
    seal() {
      if (phase !== 'idle' && !dialPhases.includes(phase)) return null;
      phase = 'sealing';
      result = Object.freeze({ ...selection, id: globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random(), issuedAt: new Date().toISOString() });
      return result;
    },
    print() { if (phase === 'sealing') phase = 'printing'; },
    finish() { if (phase === 'printing') phase = 'complete'; },
    reset() { phase = 'idle'; selection = defaults(); result = null; }
  };
}

function chosen(selection) {
  return stages.map(stage => {
    const option = findOption(stage, o => o.id === selection[stage.key]);
    if (!option) throw new Error('Invalid atelier option for ' + stage.key);
    return option;
  });
}

export function attributeLine(selection) {
  return chosen(selection).map(option => option.name).join(' · ');
}

const boundaries = {
  B01: 'M-89 -122H89V122H-89Z',
  B02: 'M-105 -105H105V105H-105Z',
  B03: 'M0 -116a116 116 0 1 1 0 232a116 116 0 1 1 0 -232Z',
  B04: 'M0 -128 111 0 0 128 -111 0Z',
  B05: 'M-92 119V-28a92 92 0 0 1 184 0v147Z',
};
function radialMarks(count, radius, length) {
  return Array.from({length:count}, (_,i) =>
    `<path d="M0 -${radius}v${length}" transform="rotate(${360*i/count})"/>`).join('');
}
function nodes(count, radius) {
  return Array.from({length:count}, (_,i) =>
    `<circle cy="-${radius}" r="2.6" transform="rotate(${360*i/count})"/>`).join('');
}

// 《仪式魔法全书》下册，第 328 页图 3。单独取五个顶点旁的元素符号。
const upright = '<path d="M0 -49 45 29H-45Z"/>';
const inverted = '<path d="M0 49 45 -29H-45Z"/>';
const glyphs = {
  E01: upright,
  E02: inverted,
  E03: upright + '<path d="M-32 -8H32"/>',
  E04: inverted + '<path d="M-32 8H32"/>',
  E05: '<circle r="46"/><path d="M0 -46V46M-46 0H46M-32.53 -32.53 32.53 32.53M-32.53 32.53 32.53 -32.53"/>',
  K10: '<circle r="45"/><path d="M-31.82 -31.82L31.82 31.82M31.82 -31.82L-31.82 31.82"/>',
  P01: '<path d="M-19 -49V28M-38 -30H0M-19 6C10 -30 43 -8 19 22Q1 48 29 48"/>',
  P02: '<path d="M-40 -19C-42 -55 16 -49 -13 -13L-42 13H40M17 -43V44"/>',
  P03: '<circle cx="-11" cy="11" r="31"/><path d="M11 -11 42 -42M12 -42H42V-12"/>',
  P04: '<circle r="44"/><circle r="3" fill="currentColor" stroke="none"/>',
  P05: '<circle cy="-15" r="30"/><path d="M0 15V48M-19 32H19"/>',
  P06: '<circle cy="-4" r="24"/><path d="M-23 -48C-23 -21.33 23 -21.33 23 -48M0 20V50M-17 35H17"/>',
  P07: '<path d="M-19 -46A47 47 0 0 1 -19 46Q30 0 -19 -46Z"/>',
  G03: '<path d="M0 -52V52M-37 -15H37"/><circle cy="-15" r="19"/>',
  // Retained for old wallet sheets.
  G01: [
    '<path d="M0 -36 21 29 -34 -11H34L-21 29Z"/>',
    '<circle cy="-48" r="6"/><path d="M0 -54v12M-6 -48H6M-4 -52l8 8M4 -52l-8 8"/>',
    '<path d="M-45 -20l-6 11h12ZM-49 -14h8"/>',
    '<path d="M45 -9l-6 -11h12Z"/>',
    '<path d="M-31 43l-6 -11h12ZM-35 37h8"/>',
    '<path d="M31 32l-6 11h12Z"/>',
  ].join(''),
  G02: [
    '<path d="M0 -36 31 18H-31ZM0 36 31 -18H-31Z"/>',
    '<circle r="6"/><circle r="0.65"/>',
    // Saturn, Jupiter, Venus, Moon, Mercury, Mars, clockwise from the top.
    '<path d="M-3 -54v11M-6 -51h7M-3 -46c8 -10 9 -3 5 1q-3 5 2 3"/>',
    '<path d="M37 -27c0 -6 9 -3 1 4l-2 1h12M45 -30v13"/>',
    '<circle cx="42" cy="21" r="4"/><path d="M42 25v7M38 29h8"/>',
    '<path d="M-2 42a6 6 0 0 1 0 12a8 8 0 0 0 0 -12Z"/>',
    '<circle cx="-42" cy="23" r="4"/><path d="M-46 15a4 4 0 0 0 8 0M-42 27v6M-46 30h8"/>',
    '<circle cx="-44" cy="-22" r="4.5"/><path d="M-41 -25l6 -6M-41 -31h6v6"/>',
  ].join(''),
  G04: '<path d="M-2 -53h4v13h10v4H2v27h-4v-27h-10v-4h10Z"/>' +
    '<path d="M0 -12 40 51H-40ZM0 1 28 44H-28Z"/>',
  G05: [
    '<circle r="53"/><path d="M-37.5 -37.5h75v75h-75Z"/><path d="M-37.5 -37.5 0 37.5 37.5 -37.5"/>',
    '<circle cx="-21" cy="-30" r="5"/><circle cx="-24" cy="-26" r="5"/><circle cx="-18" cy="-26" r="5"/>',
    '<path d="M-13 -7 -1 -3 13 -7 3 1 0 14 -3 1Z"/><circle r="2"/>',
    '<circle cx="28" cy="4" r="7"/><circle cx="-45" cy="-6" r="3"/><circle cy="-42" r="3"/>',
  ].join(''),
  G06: [
    '<circle r="53"/><circle r="40"/><circle r="27"/>',
    radialMarks(7, 53, 13),
    '<path d="M-21 7V-8Q-18 -2 -13 -2V7H-21M-13 2h26M-13 2q-5 -1 -5 2t3 0"/>',
    '<path d="M-5 0 1 -7 -1 -2 5 -7 1 0"/><circle cx="14" cy="2" r="3"/><path d="M14 -1 23 2 14 5"/>',
  ].join(''),
};

// Both earlier sets can still be restored from a saved name or a sealed result ID.
const legacySigils = [
  { id: 'G01', name: '元素五芒星', label: '五芒' },
  { id: 'G02', name: '行星六芒星', label: '六芒' },
  { id: 'G04', name: '十字与三角形', label: '三角' },
  { id: 'G05', name: '太阳徽章', label: '太阳' },
  { id: 'G06', name: '迪伊七统护符', label: '七统' },
  { id: 'F01', name: '回环' },
  { id: 'F02', name: '凝聚' },
  { id: 'F03', name: '锚定' },
  { id: 'F04', name: '微宇宙', label: '微宇' },
  { id: 'F05', name: '调和' },
  { id: 'F06', name: '显明' },
];

function findOption(stage, matches) {
  return stage.options.find(matches) ?? (stage.key === 'sigilShape' ? legacySigils.find(matches) : undefined);
}

const legacyGlyphs = {
 F01: '<circle r="52"/><circle r="44"/><circle r="29"/>' + radialMarks(24,52,4),
 F02: '<path d="M0 -54 47 27H-47ZM0 -32 28 16H-28Z"/>' + nodes(3,54),
 F03: '<path d="M-38 -38H38V38H-38ZM-28 -28H28V28H-28ZM0 -49V49M-49 0H49"/><circle r="7"/>',
 F04: '<path d="M0 -50 29 40 -47 -15H47L-29 40ZM0 -50 47 -15 29 40 -29 40 -47 -15Z"/>' + nodes(5,50),
 F05: '<path d="M0 -50 43 25H-43ZM0 50 43 -25H-43Z"/><circle r="15"/>' + nodes(6,50),
 F06: '<circle r="10"/><circle r="20"/>' + radialMarks(16,50,22) + nodes(8,54),
};

export const screenInks = { M01:'#a99fa1', M02:'#d3d0ba', M03:'#97b1c2', M04:'#edc668', M05:'#dc9573', M06:'#c2e1ef', M07:'#e1e3e7' };

function emblem(selection, engraving) {
  const [color, boundary, metal, sigil] = chosen(selection);
  const ink = screenInks[metal.id];
  let glyph = glyphs[sigil.id] ?? legacyGlyphs[sigil.id];
  if (engraving < 1) {
    const count = glyph.match(/<(path|circle)\b/g).length;
    let index = 0;
    glyph = glyph.replace(/<(path|circle)\b/g, (_, shape) => {
      const drawn = Math.min(1, Math.max(0, engraving * count - index++));
      return drawn === 0 ? `<${shape} visibility="hidden"` :
        `<${shape} pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${1-drawn}"`;
    });
  }
  return `<path d="${boundaries[boundary.id]}" fill="none" stroke="${color.detail}" stroke-width="1.6"/>
    <g transform="scale(1.42)" fill="none" color="${ink}" stroke="${ink}" stroke-linejoin="round" stroke-width="1.65">${glyph}</g>
    ${legacyGlyphs[sigil.id] ? `<circle r="2.2" fill="${ink}"/>` : ''}`;
}

export function renderPanel(selection, activeKey, engraving = 1) {
  const labels = chosen(selection).map((option, i) => {
    const right = i % 2 === 1;
    const x = right ? 608 : 32;
    const y = i < 2 ? 60 : 543;
    const active = stages[i].key === activeKey;
    const label = option.label ?? option.name;
    return `<g text-anchor="${right ? 'end' : 'start'}" fill="${active ? '#ffffff' : '#b6b5b0'}">
      <text x="${x}" y="${y}" font-family="serif" font-size="44">${label}</text>
      ${active ? `<path d="M${right ? x-44 : x} ${y+12}h44" stroke="#eee"/>` : ''}
    </g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="580" viewBox="0 0 640 580">
    <rect width="640" height="580" fill="#0b0b0c"/>
    <g transform="translate(320 290) scale(2.06)" color="#f2f1eb">${emblem(selection, engraving)}</g>${labels}
  </svg>`;
}

export function renderCard(selection) {
  return renderPanel(selection, null);
}

// Earlier wallet sheets retained their four option names in this order.
export function restoreCardArtwork(attributes) {
  const names = attributes.split(' · ');
  if (names.length !== stages.length) return null;
  const selection = {};
  for (const [index, stage] of stages.entries()) {
    const option = findOption(stage, item => item.name === names[index]);
    if (!option) return null;
    selection[stage.key] = option.id;
  }
  return renderCard(selection);
}
