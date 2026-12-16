import { expect, test } from '@playwright/test';
import { atelierCardToTicket } from '../lib/atelierCard';
import { renderCard } from '../public/mini-games/game-01/talisman.js';

test('V1 印样入包、刷新恢复与按需打印/取消重试始终是同一张纸样', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const card = { id: 'atelier-v1-browser', issuedAt: '2026-12-13T00:00:00.000Z', paperColor: 'C04', paperShape: 'B05', sigilMaterial: 'M07', sigilShape: 'F01' } as const;
  const ticket = atelierCardToTicket(card);
  await page.addInitScript(() => {
    Object.defineProperty(window, '__printedSheets', { value: [] });
    window.print = () => {
      const sheet = document.querySelector<HTMLImageElement>('.wallet-print-sheet img');
      if (!sheet) throw new Error('Missing print artwork');
      (window as Window & { __printedSheets?: string[] }).__printedSheets?.push(sheet.src);
      // Embedded browsers can omit afterprint even after the dialog closes.
    };
  });
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  const receipt = await page.evaluate((input) => new Promise((resolve) => {
    const listener = (event: MessageEvent) => { if (event.data?.type === 'exhibition:ticket-result') { window.removeEventListener('message', listener); resolve(event.data); } };
    window.addEventListener('message', listener);
    window.postMessage({ type: 'exhibition:ticket', ticket: input }, location.origin);
  }), ticket);
  expect(receipt).toMatchObject({ accepted: true, persisted: true });
  // Reopen the stored white template produced by the previous release.
  await page.evaluate(() => {
    const key = 'exhibition.ticket-wallet.v1';
    const record = JSON.parse(localStorage.getItem(key)!);
    record.tickets[0].imageUrl = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"><text>NOMEN</text></svg>');
    localStorage.setItem(key, JSON.stringify(record));
  });
  await page.reload();
  await expect(page.locator('#wallet-entry')).toHaveAttribute('aria-label', '我的票夹，1 张票卡');
  await page.locator('#wallet-entry').click();
  await expect(page.locator('.ticket-wallet')).toHaveAttribute('data-phase', 'open');
  await expect(page.locator('.wallet-print-frame')).toHaveCount(0);
  await page.getByRole('button', { name: `查看票卡：${ticket.title}` }).click({ position: { x: 45, y: 20 } });
  const sheet = page.locator('.ticket-card--talisman .ticket-rune');
  await expect(sheet).toHaveAttribute('src', ticket.imageUrl!);
  expect(decodeURIComponent((await sheet.getAttribute('src'))!.slice('data:image/svg+xml,'.length))).toBe(renderCard(card));
  await page.screenshot({ path: 'artifacts/ticket-wallet/atelier-v1-detail.png' });
  for (let count = 1; count <= 2; count++) {
    await page.getByRole('button', { name: '打印纸样', exact: true }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __printedSheets: unknown[] }).__printedSheets.length)).toBe(count);
    await expect(page.getByRole('button', { name: '打印纸样', exact: true })).toBeEnabled();
    await expect(page.locator('.wallet-print-frame')).toHaveCount(0);
  }
  const printed = await page.evaluate(() => (window as unknown as { __printedSheets: string[] }).__printedSheets);
  expect(printed).toEqual([ticket.imageUrl, ticket.imageUrl]);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.wallet-print-sheet img')).toBeVisible();
  await expect(page.locator('.ticket-wallet')).toBeHidden();
  await page.pdf({ path: 'artifacts/ticket-wallet/atelier-v1-print-proof.pdf', format: 'A5', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const bounds = async () => ({
    card: await page.locator('.ticket-card--talisman').boundingBox(),
    artwork: await sheet.boundingBox(),
  });
  const original = await bounds();
  await page.getByRole('button', { name: '重命名' }).click();
  const input = page.getByRole('textbox', { name: '纸印名称' });
  await input.fill('夜航');
  expect(await bounds()).toEqual(original);
  await input.press('b');
  await expect(input).toHaveValue('夜航b');
  await input.press('Escape');
  await expect(input).toHaveCount(0);
  expect(await bounds()).toEqual(original);
  await page.getByRole('button', { name: '重命名' }).click();
  await input.fill('夜航');
  await input.press('Enter');
  await expect(page.getByRole('link', { name: '下载印样' })).toHaveAttribute('download', '夜航.svg');
  expect(await bounds()).toEqual(original);
  await expect(sheet).toHaveAttribute('src', ticket.imageUrl!);
  await expect(page.getByRole('button', { name: '放回票夹', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '放回票卡：夜航' }).press('Enter');
  const pocketCard = page.getByRole('button', { name: '查看票卡：夜航' });
  await expect(pocketCard).toBeFocused();
  await page.setViewportSize({ width: 375, height: 667 });
  await pocketCard.click({ position: { x: 45, y: 20 } });
  await expect(page.getByRole('button', { name: '重命名' })).toBeInViewport();
  await expect(page.getByRole('link', { name: '下载印样' })).toBeInViewport();
  const mobile = await bounds();
  await page.getByRole('button', { name: '重命名' }).click();
  await input.fill('云'.repeat(100));
  expect(await bounds()).toEqual(mobile);
  await page.getByRole('button', { name: '取消', exact: true }).click();
  expect(await bounds()).toEqual(mobile);
  await page.getByRole('button', { name: '放回票卡：夜航' }).click();
  await page.getByRole('button', { name: '合上票夹' }).click();
  await expect(page.locator('.ticket-wallet')).toHaveCount(0);
  await page.reload();
  await page.locator('#wallet-entry').click();
  await expect(page.getByRole('button', { name: '查看票卡：夜航' })).toBeVisible();
  await expect(page.getByRole('button', { name: '查看票卡：夜航' }).locator('img').last()).toHaveAttribute('src', ticket.imageUrl!);
});
