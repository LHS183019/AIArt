import { exhibitionCopy } from '@/content/exhibition';
import { layout } from '@/data';
import type { Position2 } from '@/types';

export type ExhibitionZoneId = 'prelude' | 'unit-01' | 'unit-02' | 'unit-03';

export interface ExhibitionZone {
  id: ExhibitionZoneId;
  number: string;
  title: string;
  relation: string;
  lead: string;
  essay: string[];
  fillColor: string;
  accentColor: string;
  labelSpan: [number, number];
  polygon: Position2[];
}

// Reuse the exact curved partition between Unit 2 and Unit 3 from layout.json so polygons hug walls seamlessly.
const wallById = new Map(layout.walls.map((w) => [w.id, w]));
const unitCurve: Position2[] = [];
for (let i = 1; i <= 20; i++) {
  const w = wallById.get(`wall-unit-curve-${String(i).padStart(2, '0')}`);
  if (w) unitCurve.push(w.start);
}
const lastCurve = wallById.get('wall-unit-curve-20');
if (lastCurve) unitCurve.push(lastCurve.end);

const unit1Polygon: Position2[] = [
  [-17.69, 2.86], [-17.69, 1.87], [-17.30, 1.36], [-15.81, -0.45], [-15.37, -0.54],
  [-14.96, -1.05], [-14.36, -1.39], [-13.77, -1.50], [-13.20, -1.39], [-13.41, -2.06],
  [-13.36, -2.57], [-13.20, -3.08], [-12.90, -3.65], [-12.40, -3.85], [-6.34, -3.85],
  [-5.72, -3.54], [-5.26, -3.08], [-4.98, -2.57], [-4.80, -1.87], [-4.62, -2.57],
  [-4.28, -3.14], [-3.77, -3.54], [-3.12, -3.82], [-2.50, -3.82], [-1.91, -3.62],
  [-1.39, -3.25], [-1.03, -2.74], [-0.82, -2.18], [-0.77, -1.56], [-0.88, -0.96],
  [-1.14, -0.42], [-1.55, 0.03], [-2.09, 0.34], [-2.66, 0.51], [-3.17, 0.57],
  [-4.28, 2.49], [-6.60, 1.16], [-7.38, 1.44], [-8.15, 1.56], [-8.92, 1.53],
  [-9.70, 1.36], [-10.47, 1.05], [-11.19, 0.65], [-10.16, 1.44], [-9.85, 1.92],
  [-9.62, 2.43], [-9.49, 2.86], [-9.49, 4.78], [-9.75, 5.25], [-10.34, 5.54],
  [-16.92, 5.54], [-17.45, 5.25], [-17.69, 4.78],
];

const unit2Polygon: Position2[] = [
  [-4.28, 2.49], [-3.17, 0.57], [-0.98, 0.37], [-1.04, -0.62], [0.36, -0.62],
  [0.36, -3.28], [0.57, -3.68], [0.93, -3.85], [10.60, -3.85], [10.60, 0.14],
  [8.33, 0.14],
  ...[...unitCurve].reverse(),
  [4.62, 5.49], [4.10, 5.49], [4.10, 5.91], [0.90, 5.91], [0.54, 5.69],
  [0.36, 5.23], [0.36, 2.77], [-0.62, 2.77], [-0.62, 5.86], [-4.28, 5.86],
];

const unit3Polygon: Position2[] = [
  [10.60, -3.85], [20.99, -3.85], [21.51, -3.62], [21.82, -3.17], [21.95, -2.63],
  [21.95, 4.75], [21.77, 5.32], [21.40, 5.74], [20.86, 5.91], [18.85, 5.91],
  [18.46, 5.63], [18.21, 5.06], [18.21, 2.77], [8.33, 2.77], [8.33, 4.21],
  [6.42, 4.21], [6.55, 5.91], [4.10, 5.91], [4.10, 5.49], [4.62, 5.49],
  [4.62, 4.21],
  ...unitCurve,
  [10.60, 0.14],
];

const preludePolygon: Position2[] = [
  [-22.44, -3.85], [-13.87, -3.85], [-13.87, -3.08], [-15.81, -0.45],
  [-17.30, 1.36], [-18.52, 2.70], [-20.14, 4.50], [-20.14, 5.97], [-22.44, 5.97],
];

export const PRELUDE_ZONE: ExhibitionZone = {
  id: 'prelude',
  number: '序',
  title: '展前引言',
  relation: '心智与未知的闭环博弈',
  lead: '面对沉默而浩瀚的未知，人类曾试图为混沌编织秩序、借仪式介入万物，却也在触及“令人战栗的神圣奥秘”时直面失控的边界。',
  essay: [
    '面对沉默而浩瀚的未知，人类从未止步于被动凝望。当理性尚未完全接管解释权，神秘主义与神秘学便构成了人类最早的认识论实验——我们既渴望为混沌编织秩序，又在触及“令人战栗的神圣奥秘”时生出深切的敬畏与战栗。',
    '本展览沿着人类心智与“未知”博弈的三重认知状态展开闭环叙事：从第一单元「格物致灵」在自然万物中辨识节律与隐秘联应，迈向第二单元「感而遂通」借由仪式与想象主动介入精神与物质，直至在第三单元「神谕倒悬」中直面控制与失控的临界——当工具与符号反过来改写人类自身，我们望见的究竟是更庞大的未知，还是人类认知的边界？',
  ],
  fillColor: '#9aa4b2',
  accentColor: '#dcd6ca',
  labelSpan: [-22.0, -14.2],
  polygon: preludePolygon,
};

export const EXHIBITION_EPILOGUE: string[] = [
  '从仰观星辰的「格物致灵」，到以仪式介入万物的「感而遂通」，再到直面反噬与限度的「神谕倒悬」——我们绕行一圈，最终又回到了最初凝视未知的起点。',
  '神秘从未真正消失，它只是随着人类认知边界的推移不断迁徙：从古老的星图、占卜与符箓，来到当代无法被彻底破译的算法黑箱。或许承认认知有其边界，在控制与失控之间保有一份对“令人战栗的神圣奥秘”的敬畏，正是人类得以继续探索未知的开始。',
];

export const EXHIBITION_ZONES: ExhibitionZone[] = [
  {
    id: 'unit-01',
    number: exhibitionCopy.units[0].number,
    title: exhibitionCopy.units[0].title,
    relation: exhibitionCopy.units[0].relation,
    lead: '天地并非无序的虚空，而是一个不断生成、运行与变化的整体。在这里，世界尚未被祛魅，大自然正以其宏大严密的运行节律，向人类发出最初的呼唤。',
    essay: [
      '天地并非无序的虚空，而是一个不断生成、运行与变化的整体。日月星辰遵循着自身的节律，阴阳五行推动着万物的生化，人体的经络脏腑与山川草木、天体宿度彼此渗透。山川草木与奇珍异兽也都处在联系的自然网络之中。古人通过仰观天象、俯察地理、近取诸身、远取诸物，试图理解这个世界深处的秩序。',
      '本单元希望瓦解观众的旁观者视角，通过身临其境的感受将观众带入万物互渗的自然场域。在这里，世界尚未被祛魅，大自然正以其宏大严密的运行节律，向人类发出最初的呼唤。',
    ],
    fillColor: '#5289cc',
    accentColor: '#8ebcf0',
    labelSpan: [-13.4, -0.9],
    polygon: unit1Polygon,
  },
  {
    id: 'unit-02',
    number: exhibitionCopy.units[1].number,
    title: exhibitionCopy.units[1].title,
    relation: exhibitionCopy.units[1].relation,
    lead: '《易》有言：寂然不动，感而遂通天下之故。在纯粹物质与纯粹精神之间，想象与仪式成为沟通万物、介入世界的中介。',
    essay: [
      '《易》有言：寂然不动，感而遂通天下之故。《中庸》有言：至诚之道，可以前知，故至诚如神。西方神秘学领域开拓者之一的安托万·费弗尔曾提出过神秘学具有的四种内在特征：联应（correspondences）、活的自然（living nature）、想象/中介（imagination/mediations）、转变（transmutation）。神秘主义经常认为纯粹物质与纯粹精神之间还存在精微的中间层次，并且可以透过想象来介入它们，以达到与自然/世界这一有机生命体的沟通或者是令自我“转变”到更高的灵性状态，通常还会暗示了宇宙万物间超越因果律的关联性。',
      '因此神秘主义世界观有别于现今因果律的、机器论的、唯物主义的世界观，在这一单元，我们希望观众参与到不同的“仪式”当中，透过沉浸式的互动内容和装置艺术，来亲身体验“想象/中介”如何在神秘主义世界观下作为一种认识工具（理性主义可能会认为这只是幻觉），而仪式又是如何作为媒介链接物质与精神世界的。',
    ],
    fillColor: '#c99b52',
    accentColor: '#e4be7e',
    labelSpan: [0.5, 10.4],
    polygon: unit2Polygon,
  },
  {
    id: 'unit-03',
    number: exhibitionCopy.units[2].number,
    title: exhibitionCopy.units[2].title,
    relation: exhibitionCopy.units[2].relation,
    lead: '当我们透过想象叩开未知的大门，门后的东西同样拥有介入并改写我们的力量——向内是体系的反噬，向外是认知的边界。',
    essay: [
      '神秘主义的认识论永远伴随着一个致命的悖论：既然“想象”不是虚构的幻觉，而是介入真实精神世界的客观工具；那么，当我们通过这件工具叩开未知的大门时，门后的东西同样拥有介入并改写我们的力量。',
      '神秘学建立在“微观人类与宏观宇宙彼此联应”的假设之上。然而，当我们将认知世界的锚点完全系于对自身心智的省察时，心智的防线也向外部世界彻底敞开。在这一单元，那些试图驯服超验力量的历史档案将展示失控的两重深渊：',
      '向内，是体系的“反噬”。当仪式与想象过深地撬动潜意识，脆弱的自我往往无法承受高维信息的倒灌，施法者反被中介吞噬，理智在过载的符号与分形中分崩离析。向外，是体系的“不完备”。人的生命有其极限，这注定了人类认知的疆域存在边界；而宇宙并无此限。于此，神秘学原本旨在消除恐惧、与万物合一的初衷，便异化为对更庞大虚空的深切战栗。',
      '更令人警醒的是，这条失控的边界正在向当代蔓延。曾几何时，人类用科学祛魅了神秘；但当现代科技演进至算力与复杂度的奇点，那些涌现出未知智能却无法被人类彻底解释的“算法黑箱”，是否正在脱离我们的掌握？当造物超出造物主的理解，最前沿的科学，或许正在成为我们时代新的神秘学。',
    ],
    fillColor: '#9c6ec9',
    accentColor: '#c49ee8',
    labelSpan: [10.8, 21.8],
    polygon: unit3Polygon,
  },
];

// Subtle open-threshold boundary lines separating adjacent exhibition units where there is no physical wall.
export const ZONE_THRESHOLD_LINES: [Position2, Position2][] = [
  [[-4.28, 2.49], [-3.17, 0.57]],
  [[10.60, -3.85], [10.60, 0.14]],
  [[8.33, 0.14], [10.60, 0.14]],
];

export function pointInPolygon(x: number, z: number, polygon: Position2[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i];
    const [xj, zj] = polygon[j];
    const intersects = (zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

export function findZoneAt(x: number, z: number): ExhibitionZone | null {
  if (pointInPolygon(x, z, PRELUDE_ZONE.polygon)) return PRELUDE_ZONE;
  for (const zone of EXHIBITION_ZONES) {
    if (pointInPolygon(x, z, zone.polygon)) return zone;
  }
  return null;
}
