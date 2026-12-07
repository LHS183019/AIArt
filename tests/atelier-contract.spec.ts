import { test, expect } from '@playwright/test';
import { getExhibit } from '../data';
import { atelierCardToTicket } from '../lib/atelierCard';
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
