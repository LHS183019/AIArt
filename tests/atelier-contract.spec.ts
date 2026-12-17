import { test, expect } from '@playwright/test';
import { getExhibit } from '../data';
import { atelierCardToTicket, receiveTakenAtelierCard } from '../lib/atelierCard';
import { createSession, renderCard, renderPanel, restoreCardArtwork, attributeLine, stages } from '../public/mini-games/game-01/talisman.js';
import { useTicketWalletStore, TICKET_STORAGE_KEY } from '../stores/useTicketWalletStore';
import type { TalismanSelection } from '../types/atelier';
import { useExhibitionStore } from '../stores/useExhibitionStore';

test('展品选择场景装置，其他媒体仍选择弹窗', () => {
  expect(getExhibit('game-test-01')).toMatchObject({ title: '赋物工作室', display: 'scene' });
  for (const id of ['blue-test-01', 'video-test-01']) expect(getExhibit(id)?.display).toBe('popup');
  const store = useExhibitionStore.getState();
  store.enterInstallation('game-test-01');
  expect(useExhibitionStore.getState()).toMatchObject({ activeInstallationId: 'game-test-01', isPopupOpen: false });
  store.exitInstallation();
  expect(useExhibitionStore.getState().activeInstallationId).toBeNull();
});

test('卡片转换保留制作 ID 与可辨认的卡面', () => {
  const base = { id: 'creation-one', issuedAt: '2026-12-07T00:00:00.000Z', color: 'brass', shape: 'circle', symbol: 'star' } as const;
  const first = atelierCardToTicket(base);
  const second = atelierCardToTicket({ ...base, id: 'creation-two', color: 'silver', shape: 'square', symbol: 'moon' });
  expect(first.id).toBe('creation-one');
  expect(second.id).toBe('creation-two');
  expect(first.imageUrl).not.toBe(second.imageUrl);
  expect(first.description).toContain('黄铜');
  expect(second.description).toContain('方形');
});

test('V1.0 四项记录、机身定格和票夹印样与打印渲染完全一致', () => {
  const session = createSession();
  for (let i = 0; i < 5; i++) session.confirm();
  const result = session.seal()!;
  expect(Object.isFrozen(result)).toBe(true);
  const ticket = atelierCardToTicket(result);
  expect(ticket).toMatchObject({ id: result.id, issuedAt: result.issuedAt, title: attributeLine(result), description: attributeLine(result), artworkKind: 'talisman-v1' });
  const svg = decodeURIComponent(ticket.imageUrl!.split(',').slice(1).join(','));
  expect(svg).toBe(renderCard(result));
  expect(svg).toBe(renderPanel(result, null));
  expect(ticket.title).not.toContain('守护印');
  for (const color of stages[0].options) for (const paper of stages[1].options) for (const metal of stages[2].options) for (const sigil of stages[3].options) {
    const selection = { paperColor: color.id, paperShape: paper.id, sigilMaterial: metal.id, sigilShape: sigil.id } as TalismanSelection;
    const converted = atelierCardToTicket({ ...selection, id: 'combination', issuedAt: result.issuedAt });
    expect(converted.description).toBe([color.name, paper.name, metal.name, sigil.name].join(' · '));
    expect(decodeURIComponent(converted.imageUrl!.slice('data:image/svg+xml,'.length))).toBe(renderCard(selection));
  }
});

test('上旋钮首尾衔接，连续拖过多档仍保留各项选择', () => {
  const session = createSession();
  session.back();
  expect(session.phase).toBe('sigil');
  session.turn(1);
  session.confirm();
  expect(session.phase).toBe('color');
  session.stepStage(-5);
  expect(session.phase).toBe('sigil');
  expect(session.selection.sigilShape).toBe('E02');
  session.stepStage(6);
  expect(session.phase).toBe('paper');
});

test('待机及每个调节阶段均可以拉杆，当前值只印一次', () => {
  for (let steps = 0; steps <= 5; steps++) {
    const session = createSession();
    for (let i = 0; i < steps; i++) session.confirm();
    if (steps === 1) session.turn(1);
    const selection = session.selection;
    const result = session.seal();
    expect(result).toMatchObject({ ...selection });
    expect(result?.paperColor).toBe(steps === 1 ? 'C02' : 'C01');
    expect(session.seal()).toBeNull();
    session.print(); session.finish();
    expect(session.seal()).toBeNull();
  }
});

test('封印后不可改选或重复封印，完成后重置但冻结结果保留', () => {
  const session = createSession();
  session.confirm(); session.turn(-1);
  session.confirm(); session.turn(-1);
  session.confirm(); session.turn(-1);
  session.confirm(); session.turn(-1);
  const selection = session.selection;
  expect(selection).toEqual({ paperColor: 'C05', paperShape: 'B05', sigilMaterial: 'M07', sigilShape: 'G03' });
  session.back();
  expect(session.phase).toBe('material');
  expect(session.selection).toEqual(selection);
  session.confirm(); session.confirm();
  const result = session.seal();
  session.turn(1); session.back(); session.confirm();
  expect(session.selection).toEqual(selection);
  expect(session.seal()).toBeNull();
  session.print(); session.print();
  expect(session.phase).toBe('printing');
  session.finish(); session.reset();
  expect(session.phase).toBe('idle');
  expect(session.result).toBeNull();
  expect(result).toMatchObject({ ...selection });
});

test('印形依次轮转元素、王国、七曜和玫瑰十字，新旧印样均可凭名称恢复', () => {
  const session = createSession();
  session.back();
  const names = ['火', '水', '风', '土', '灵', '王国', '土星', '木星', '火星', '太阳', '金星', '水星', '月亮', '玫瑰十字'];
  expect(stages[3].options.map(option => option.name)).toEqual(names);
  for (const name of names) {
    expect(attributeLine(session.selection)).toBe('素白 · 碑 · 铅 · ' + name);
    expect(restoreCardArtwork(attributeLine(session.selection))).toBe(renderCard(session.selection));
    expect(renderPanel(session.selection, null, 0.5)).toContain('stroke-dashoffset');
    session.turn(1);
  }
  expect(session.selection.sigilShape).toBe('E01');
  expect(restoreCardArtwork('素白 · 碑 · 铅 · 锚定')).toBe(renderCard({ ...session.selection, sigilShape: 'F03' }));
  expect(restoreCardArtwork('素白 · 碑 · 铅 · 迪伊七统护符')).toBe(renderCard({ ...session.selection, sigilShape: 'G06' }));
});

test('首次存储失败，同 ID 可重试落盘且只收一张；旧卡仍保留', () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const initial = useTicketWalletStore.getInitialState();
  const saved = new Map<string, string>();
  let fail = false;
  Object.defineProperty(globalThis, 'window', { value: {}, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { if (fail) throw new Error('Quota'); saved.set(key, value); } }, configurable: true });
  try {
    useTicketWalletStore.setState(initial, true);
    const old = { id: 'old', issuedAt: '2026-12-07T00:00:00.000Z', color: 'brass', shape: 'circle', symbol: 'star' } as const;
    expect(receiveTakenAtelierCard(old)).toMatchObject({ accepted: true, persisted: true });
    const selection = { paperColor: 'C04', paperShape: 'B05', sigilMaterial: 'M07', sigilShape: 'F01', id: 'new', issuedAt: '2026-12-13T00:00:00.000Z' } as const;
    fail = true;
    expect(receiveTakenAtelierCard(selection)).toMatchObject({ accepted: true, persisted: false });
    expect(receiveTakenAtelierCard(selection)).toMatchObject({ accepted: false, persisted: false, reason: 'duplicate' });
    expect(useTicketWalletStore.getState().tickets.map((item) => item.id)).toEqual(['new', 'old']);
    fail = false;
    expect(receiveTakenAtelierCard(selection)).toMatchObject({ accepted: false, persisted: true, reason: 'duplicate' });
    useTicketWalletStore.setState(initial, true);
    useTicketWalletStore.getState().hydrate();
    expect(useTicketWalletStore.getState().tickets.map((item) => item.id)).toEqual(['new', 'old']);
    expect(useTicketWalletStore.getState().tickets[0].artworkKind).toBe('talisman-v1');
    expect(useTicketWalletStore.getState().tickets[0].imageUrl).toBe(atelierCardToTicket(selection).imageUrl);
  } finally {
    useTicketWalletStore.setState(initial, true);
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow); else Reflect.deleteProperty(globalThis, 'window');
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage); else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
