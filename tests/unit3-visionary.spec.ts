import { expect, test } from '@playwright/test';
import { getExhibit } from '../data';

test('08 镜室在第 45 秒进入裂变，支持暂停并在四分钟时结束', async ({ page }) => {
  const item = getExhibit('unit3-08-visionary');
  if (!item || item.type !== 'iframe' || item.display !== 'popup') throw new Error('missing mirror room');
  expect(item.position).toEqual([21.35, 1.5, 1.3]);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('Shader Error')) errors.push(message.text());
  });
  await page.setViewportSize({ width: 940, height: 540 });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:05Z'));
  await page.goto(item.content.url);
  await expect(page.locator('#fallback')).toBeHidden();
  await page.locator('#enter').click();
  const phase = page.locator('#phase');
  await expect(phase).toHaveText('迟映');
  await page.clock.fastForward(44000);
  await expect(phase).toHaveText('附着');
  await page.clock.fastForward(1200);
  await expect(phase).toHaveText('裂变');
  await page.keyboard.press('Escape');
  const paused = await page.locator('#timer').textContent();
  await page.clock.fastForward(5000);
  await expect(page.locator('#timer')).toHaveText(paused!);
  await page.locator('#enter').click();
  await page.clock.fastForward(135000);
  await expect(phase).toHaveText('暗影');
  await page.clock.fastForward(58500);
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'run');
  await page.clock.fastForward(1800);
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'end');
  expect(errors).toEqual([]);
});
