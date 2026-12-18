import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { exhibits } from '../data';
import { displayModels } from '../types';

test('展具关联本地媒体，实物图附来源', () => {
  const stands = exhibits.filter(e => e.furnishing);
  expect(stands.map(e => e.furnishing?.model).sort()).toEqual([...displayModels].sort());
  for (const e of stands) {
    expect(e.type).toBe(e.furnishing?.model === 'orb' || e.furnishing?.model === 'tarot' ? 'iframe' : 'image');
    expect(e.content.description).not.toMatch(/预留|待补|占位/);
    const images = e.display === 'book' ? e.content.pages : [e.content];
    for (const image of images) {
      expect(image.url).not.toContain('placeholder');
      const file = readFileSync(join('public', image.url));
      expect(file.length).toBeGreaterThan(0);
      if (image.url.endsWith('.jpg')) {
        expect(file.readUInt16BE()).toBe(0xffd8);
        const sources = 'sources' in image ? image.sources : e.sources;
        expect(sources?.length).toBeGreaterThan(0);
      }
    }
  }
});

test('B 区两件展品可独立载入，牌谱支持翻面、归位与循环选牌', async ({ page }) => {
  const stands = exhibits.filter(e => e.id.startsWith('unit2-b-'));
  expect(stands).toHaveLength(2);
  for (const stand of stands) {
    if (stand.display !== 'popup') throw new Error(stand.id);
    await page.goto(stand.content.url);
    await expect(page.locator('main')).toHaveAttribute('data-ready', 'true', { timeout: 15000 });
    await expect(page.locator('#stage canvas')).toBeVisible();
    if (stand.furnishing?.model === 'tarot') {
      const caption = page.locator('#caption');
      for (const name of ['愚者', '女祭司', '恋人', '战车', '力量', '隐者', '命运之轮', '死神']) {
        await expect(caption).toContainText(name);
        await page.locator('#next').click();
      }
      await expect(caption).toContainText('愚者');
      await page.locator('#stage').press('ArrowLeft');
      await expect(caption).toContainText('死神');
      await page.locator('#flip').click();
      await expect(page.locator('#flip')).toHaveText('看正面');
      await page.locator('#reset').click();
      await expect(page.locator('#flip')).toHaveText('翻面');
      await expect(caption).toContainText('死神');
    } else {
      await page.locator('#shadow').click();
      await page.locator('#base').click();
      await page.locator('#reset').click();
    }
  }
});
