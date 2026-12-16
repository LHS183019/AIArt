import { expect, test } from '@playwright/test';
import { getExhibit } from '../data';

function url(id: string) {
  const exhibit = getExhibit(id);
  if (!exhibit || exhibit.display !== 'popup' || exhibit.type !== 'iframe') {
    throw new Error('Expected an iframe popup for ' + id);
  }
  return exhibit.content.url;
}

test('神谕机可在减少动态下逐步操作，重置后恢复初始图案', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url('unit3-06-oracle'));
  await expect(page.locator('h1')).toHaveText('神谕机');
  const stage = page.locator('#stage');
  const frame = () => stage.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL().slice(-100000));
  const start = await frame();
  await stage.focus();
  await page.keyboard.press('ArrowRight');
  const moved = await frame();
  expect(moved !== start).toBe(true);
  await page.keyboard.press('Space');
  expect(await frame() !== moved).toBe(true);
  await page.locator('#reset').click();
  expect(await frame() === start).toBe(true);
  await page.locator('#about').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('三体轨迹可触摸、回看、继续干预和重置', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.goto(url('unit3-07-three-body'));
  await expect(page.locator('h1')).toHaveText('三体轨迹');
  await page.touchscreen.tap(330, 414);
  const slider = page.getByRole('slider');
  await expect(slider).toBeVisible();
  await page.waitForTimeout(620);
  await page.locator('#pause').tap();
  await slider.focus();
  await page.keyboard.press('End');
  const end = await page.locator('#readout').innerText();
  expect(end).toMatch(/分离 \d+\.\d+/);
  await page.keyboard.press('Home');
  expect(await page.locator('#readout').innerText()).not.toBe(end);
  await page.keyboard.press('End');
  await expect(page.locator('#readout')).toHaveText(end);
  await page.locator('#pause').tap();
  await expect.poll(() => page.locator('#readout').innerText()).not.toBe(end);
  await page.touchscreen.tap(95, 295);
  await expect(page.locator('#readout')).toContainText(/第\s*2\s*次/);
  await page.locator('#reset').tap();
  await expect(slider).toBeHidden();
  await page.locator('nav a').first().tap();
  await expect(page.locator('h1')).toHaveText('神谕机');
  await page.close();
});
