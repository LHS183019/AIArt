import { expect, test } from '@playwright/test';
import { getExhibit } from '../data';

function iframeUrl(id: string) {
  const exhibit = getExhibit(id);
  if (!exhibit || exhibit.display !== 'popup' || exhibit.type !== 'iframe') {
    throw new Error('Expected an iframe popup for ' + id);
  }
  return exhibit.content.url;
}

test('第三单元全部互动装置（06 神谕机、07 三体轨迹、08 过载的神视者）均可生成票卡并收入票夹', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/exhibition');
  await expect(page.locator('#wallet-entry')).toBeVisible({ timeout: 30000 });

  async function mountExhibitIframe(src: string, testId: string) {
    await page.evaluate(
      ({ url, id }) => {
        document.getElementById('unit3-test-frame')?.remove();
        const frame = document.createElement('iframe');
        frame.id = 'unit3-test-frame';
        frame.dataset.testid = id;
        frame.src = url;
        frame.style.cssText = 'position:fixed;inset:40px;width:960px;height:640px;z-index:50;border:0;background:#000;';
        document.body.append(frame);
      },
      { url: src, id: testId },
    );
    return page.frameLocator('#unit3-test-frame');
  }

  // 1. 06 神谕机
  const oracleFrame = await mountExhibitIframe(iframeUrl('unit3-06-oracle'), 'oracle');
  await expect(oracleFrame.locator('#collect')).toBeVisible();
  await oracleFrame.locator('#stage').click({ position: { x: 420, y: 280 } });
  await oracleFrame.locator('#collect').click();
  await expect(oracleFrame.locator('#ticket-overlay')).toBeVisible();
  await expect(oracleFrame.locator('#ticket-status')).toHaveText('已收入我的票夹');
  const oracleImg = await oracleFrame.locator('#ticket-img').evaluate((img: HTMLImageElement) => ({
    src: img.src,
    w: img.naturalWidth,
    h: img.naturalHeight,
  }));
  expect(oracleImg.src.startsWith('data:image/png;base64,')).toBe(true);
  expect(oracleImg.w).toBe(360);
  expect(oracleImg.h).toBe(480);
  await oracleFrame.locator('#ticket-close').click();
  await expect(oracleFrame.locator('#ticket-overlay')).toBeHidden();

  // 2. 07 三体轨迹
  const threeBodyFrame = await mountExhibitIframe(iframeUrl('unit3-07-three-body'), 'three-body');
  await expect(threeBodyFrame.locator('#collect')).toBeVisible();
  await threeBodyFrame.locator('#stage').click({ position: { x: 460, y: 310 } });
  await expect(threeBodyFrame.locator('#readout')).toContainText('第 1 次');
  await threeBodyFrame.locator('#collect').click();
  await expect(threeBodyFrame.locator('#ticket-overlay')).toBeVisible();
  await expect(threeBodyFrame.locator('#ticket-status')).toHaveText('已收入我的票夹');
  await expect(threeBodyFrame.locator('#ticket-desc')).toContainText('分离');
  const threeBodyImg = await threeBodyFrame.locator('#ticket-img').evaluate((img: HTMLImageElement) => ({
    src: img.src,
    w: img.naturalWidth,
    h: img.naturalHeight,
  }));
  expect(threeBodyImg.src.startsWith('data:image/png;base64,')).toBe(true);
  expect(threeBodyImg.w).toBe(360);
  expect(threeBodyImg.h).toBe(480);
  await threeBodyFrame.locator('#ticket-close').click();
  await expect(threeBodyFrame.locator('#ticket-overlay')).toBeHidden();

  // 3. 08 过载的神视者
  const visionaryFrame = await mountExhibitIframe(iframeUrl('unit3-08-visionary'), 'visionary');
  await expect(visionaryFrame.locator('#fallback')).toBeHidden();
  await expect(visionaryFrame.locator('#enter')).toBeVisible();
  await visionaryFrame.locator('#enter').click();
  await expect(visionaryFrame.locator('#phase')).toHaveText('迟映');
  await visionaryFrame.locator('#collect').click();
  await expect(visionaryFrame.locator('#ticket-overlay')).toBeVisible();
  await expect(visionaryFrame.locator('#ticket-status')).toHaveText('已收入我的票夹');
  const visionaryImg = await visionaryFrame.locator('#ticket-img').evaluate((img: HTMLImageElement) => ({
    src: img.src,
    w: img.naturalWidth,
    h: img.naturalHeight,
  }));
  expect(visionaryImg.src.startsWith('data:image/png;base64,')).toBe(true);
  expect(visionaryImg.w).toBe(360);
  expect(visionaryImg.h).toBe(480);
  await visionaryFrame.locator('#ticket-close').click();
  await expect(visionaryFrame.locator('#ticket-overlay')).toBeHidden();

  // Unmount test frame and inspect all 3 tickets in the real TicketWallet
  await page.evaluate(() => document.getElementById('unit3-test-frame')?.remove());
  await expect(page.locator('#wallet-entry')).toHaveAttribute('aria-label', '我的票夹，3 张票卡');
  await page.locator('#wallet-entry').click();
  await expect(page.locator('.ticket-wallet')).toHaveAttribute('data-phase', 'open');
  await expect(page.locator('.wallet-pockets .ticket-card')).toHaveCount(3);

  const titles = ['过载的神视者 · 迟映', '三体轨迹 · 第1次分岔', '神谕机 · 落步1'];
  for (const title of titles) {
    const cardBtn = page.getByRole('button', { name: `查看票卡：${title}`, exact: true });
    await expect(cardBtn).toBeVisible();
    await cardBtn.click({ position: { x: 45, y: 20 } });
    const detail = page.locator('.ticket-card--expanded');
    await expect(detail).toBeVisible();
    await expect(detail.getByRole('button', { name: '重命名' })).toHaveCount(0);
    await expect(detail.locator('img')).toHaveCSS('object-fit', 'contain');
    await detail.locator('img').click();
    await expect(detail).toHaveCount(0);
  }

  await page.getByRole('button', { name: '合上票夹' }).click();
  await expect(page.locator('.ticket-wallet')).toHaveCount(0);

  // Verify persistence across reload
  await page.reload();
  await expect(page.locator('#wallet-entry')).toHaveAttribute('aria-label', '我的票夹，3 张票卡');
  expect(errors).toEqual([]);
});

test('06 重复拓印生成新票卡，08 镜室结束画面可领取暗影阶段票卡', async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/exhibition');
  await expect(page.locator('#wallet-entry')).toBeVisible({ timeout: 30000 });

  await page.evaluate((url) => {
    const frame = document.createElement('iframe');
    frame.id = 'unit3-repeat-frame';
    frame.src = url;
    frame.style.cssText = 'position:fixed;inset:40px;width:960px;height:640px;z-index:50;border:0;background:#000;';
    document.body.append(frame);
  }, iframeUrl('unit3-06-oracle'));

  const frame = page.frameLocator('#unit3-repeat-frame');
  await expect(frame.locator('#collect')).toBeVisible();
  await frame.locator('#collect').click();
  await expect(frame.locator('#ticket-status')).toHaveText('已收入我的票夹');
  await frame.locator('#ticket-close').click();
  await frame.locator('#stage').click({ position: { x: 300, y: 260 } });
  await frame.locator('#collect').click();
  await expect(frame.locator('#ticket-status')).toHaveText('已收入我的票夹');
  await frame.locator('#ticket-close').click();
  await page.evaluate(() => document.getElementById('unit3-repeat-frame')?.remove());
  await expect(page.locator('#wallet-entry')).toHaveAttribute('aria-label', '我的票夹，2 张票卡');

  // Verify 08 end screen exposes #collect-screen and generates a card in standalone mode
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:05Z'));
  await page.goto(iframeUrl('unit3-08-visionary'));
  await page.locator('#enter').click();
  await page.clock.fastForward(192000);
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'end');
  await expect(page.locator('#collect-screen')).toBeVisible();
  await page.locator('#collect-screen').click();
  await expect(page.locator('#ticket-overlay')).toBeVisible();
  await expect(page.locator('#ticket-desc')).toContainText('镜子还记得你的最后一步');
  await expect(page.locator('#ticket-status')).toHaveText('本地预览已生成票卡');
  await page.keyboard.press('Escape');
  await expect(page.locator('#ticket-overlay')).toBeHidden();
});

