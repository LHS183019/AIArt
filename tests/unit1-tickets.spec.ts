import { expect, test } from '@playwright/test';
import { getExhibit } from '../data';
import { parseTicket, TICKET_STORAGE_KEY } from '../stores/useTicketWalletStore';

test('旧流光盏按实拍图重绘，票夹中原始收藏保持不变', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  const source = await page.evaluate(async key => {
    const photo = new Image();
    photo.src = '/mini-games/scaphe-of-light/assets/view-02.jpg';
    await photo.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 480;
    const h = photo.naturalWidth * 264 / 304;
    canvas.getContext('2d')!.drawImage(photo, 0, (photo.naturalHeight - h) / 2, photo.naturalWidth, h, 28, 30, 304, 264);
    const imageUrl = canvas.toDataURL();
    const issuedAt = new Date().toISOString();
    localStorage.setItem(key, JSON.stringify({ version: 1, tickets: [{
      id: 'legacy-scaphe', title: '旧藏', description: '陈哲《星骨仪：流光盏》（2022–2023）。',
      imageUrl, issuedAt, receivedAt: issuedAt,
    }] }));
    return imageUrl;
  }, TICKET_STORAGE_KEY);
  await page.reload();
  await expect(page.locator('.wallet-entry-count')).toHaveText('01');
  await page.locator('#wallet-entry').click();
  await page.getByRole('button', { name: '查看票卡：旧藏' }).click({ position: { x: 40, y: 20 } });
  const preview = page.locator('.ticket-card--exhibit img');
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080);
  expect(await page.evaluate(({ key, source }) => JSON.parse(localStorage.getItem(key)!).tickets[0].imageUrl === source,
    { key: TICKET_STORAGE_KEY, source })).toBe(true);
});

for (const [id, collect] of [
  ['blue-test-01', '#imprint'],
  ['scaphe-of-light-01', '#collect-btn'],
  ['five-phases-tide-01', '#collectBtn'],
  ['video-test-01', '#collect-btn'],
]) {
  const exhibit = getExhibit(id);
  if (exhibit?.display !== 'popup' || exhibit.type !== 'iframe') throw new Error(id);
  test(`${exhibit.title}生成高清票卡，展馆弹窗内可直接返回`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 982, height: 432 });
    await page.goto(exhibit.content.url, { waitUntil: 'load' });
    await page.locator(collect).click();
    const card = page.locator('.ticket-result');
    const image = await card.locator('img').evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return { width: img.naturalWidth, height: img.naturalHeight, src: img.src };
    });
    expect([image.width, image.height]).toEqual([1080, 1440]);
    expect(Boolean(parseTicket({
      id, title: exhibit.title, issuedAt: new Date().toISOString(), imageUrl: image.src,
    }))).toBe(true);
    const back = card.getByRole('button');
    await expect(back).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 315, height: 400 });
    await expect(back).toBeInViewport({ ratio: 1 });
    await back.click();
    await expect(card).toBeHidden();
  });
}
