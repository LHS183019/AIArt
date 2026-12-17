import { expect, test, type Page } from '@playwright/test';
import type { TicketInput, TicketReceipt } from '../types/ticket';

const titles = ['观星', '观物', '感通', '造符', '边界'];
const ticket = (index: number): TicketInput => ({
  id: `wallet-qa-creation-${index}`, title: titles[index], issuedAt: '2026-12-07T10:00:00+08:00',
  description: '票夹效果测试用卡。每一次创造，留下独一无二的印记。',
});

async function receive(page: Page, input: unknown) {
  return page.evaluate((payload) => new Promise<TicketReceipt>((resolve, reject) => {
    const timer = window.setTimeout(() => { window.removeEventListener('message', listener); reject(new Error('No receipt')); }, 4000);
    function listener(event: MessageEvent) {
      if (event.data?.type !== 'exhibition:ticket-result') return;
      clearTimeout(timer); window.removeEventListener('message', listener); resolve(event.data);
    }
    window.addEventListener('message', listener);
    window.postMessage({ type: 'exhibition:ticket', ticket: payload }, location.origin);
  }), input);
}

async function openWallet(page: Page) {
  await page.locator('#wallet-entry').click();
  await expect(page.getByRole('dialog', { name: '我的票夹' })).toBeVisible();
  await expect(page.locator('.ticket-wallet')).toHaveAttribute('data-phase', 'open');
}

test('普通展品抽出后不显示重命名，竖幅票图在桌面和手机上完整展开', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/exhibition');
  await expect(page.locator('#wallet-entry')).toBeVisible();
  const imageUrl = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="white"/></svg>');
  await receive(page, { ...ticket(0), imageUrl, description: '观星。'.repeat(18) });
  await openWallet(page);
  await page.locator('.wallet-pockets .ticket-card').click({ position: { x: 45, y: 20 } });
  const detail = page.locator('.ticket-card--expanded');
  await expect(detail).toBeVisible();
  await expect(detail.getByRole('button', { name: '重命名' })).toHaveCount(0);
  await expect(detail.getByText('观星', { exact: true })).toHaveCount(1);
  const image = detail.locator('img');
  await expect(image).toHaveCSS('object-fit', 'contain');
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 720 });
    await expect(detail).toBeInViewport({ ratio: 1 });
    const bounds = await image.boundingBox();
    expect(Math.min(bounds!.width, bounds!.height * 0.75)).toBeGreaterThan(270);
    expect(await detail.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
  }
  await image.click();
  await expect(detail).toHaveCount(0);
});

test('清空快捷键仅在票夹内生效，可取消，确认后不影响其他数据或其他标签页的后续收票', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/exhibition');
  await expect(page.locator('#wallet-entry')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('unrelated', 'kept'));
  await receive(page, ticket(0));
  const second = await context.newPage();
  await second.goto('/');
  await expect(second.locator('.entrance')).toHaveClass(/motion-ready/);
  const keys = 'Control+Shift+Backspace';
  const prompts: string[] = [];
  page.on('dialog', async prompt => {
    prompts.push(prompt.message());
    if (prompts.length === 1) await prompt.dismiss();
    else await prompt.accept();
  });
  await page.keyboard.press(keys);
  expect(prompts).toHaveLength(0);
  await openWallet(page);
  await page.keyboard.press(keys);
  expect(prompts).toHaveLength(1);
  await expect(page.locator('.ticket-card')).toHaveCount(1);
  await page.keyboard.press(keys);
  await expect(page.locator('.ticket-card')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('unrelated'))).toBe('kept');
  await receive(second, ticket(1));
  await expect(page.locator('.ticket-card')).toHaveCount(1);
  await page.reload();
  await openWallet(page);
  await expect(page.locator('.ticket-card-title')).toHaveText('观物');
});

test('空、一、五张实景，原位抽出与归位，新卡在最前', async ({ page }) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  await openWallet(page);
  await expect(page.locator('.exhibition-title')).toBeVisible();
  await expect(page.locator('.walk-english')).toBeVisible();
  await expect.poll(() => page.locator('.wallet-backdrop').evaluate((element) => getComputedStyle(element).backdropFilter)).toBe('blur(4px)');
  await expect(page.locator('.wallet-pocket')).toHaveCount(6);
  await page.screenshot({ path: 'artifacts/ticket-wallet/empty.png' });
  await page.getByRole('button', { name: '合上票夹' }).click();
  await expect(page.locator('.ticket-wallet')).toHaveCount(0);
  expect(await receive(page, ticket(0))).toMatchObject({ accepted: true, persisted: true });
  await openWallet(page);
  await expect(page.locator('.wallet-pockets .ticket-card')).toHaveCount(1);
  await page.screenshot({ path: 'artifacts/ticket-wallet/one.png' });
  await page.getByRole('button', { name: '合上票夹' }).click();
  await expect(page.locator('.ticket-wallet')).toHaveCount(0);
  for (let index = 1; index < 5; index++) expect(await receive(page, ticket(index))).toMatchObject({ accepted: true, persisted: true });
  expect(await receive(page, ticket(4))).toMatchObject({ accepted: false, reason: 'duplicate' });
  await openWallet(page);
  const cards = page.locator('.wallet-leaf--right .ticket-card');
  await expect(page.locator('.wallet-pockets .ticket-card')).toHaveCount(5);
  await expect(cards.last()).toHaveAttribute('aria-label', '查看票卡：边界');
  await expect(cards.last().getByText('新入藏')).toBeVisible();
  for (const title of titles) await expect(page.locator('.ticket-card-title').getByText(title, { exact: true })).toBeVisible();
  await page.screenshot({ path: 'artifacts/ticket-wallet/five.png' });
  const source = page.getByRole('button', { name: '查看票卡：观物', exact: true });
  const original = await source.boundingBox();
  const samples = page.evaluate(async () => {
    const widths: number[] = [];
    for (let i = 0; i < 45; i++) { await new Promise(requestAnimationFrame); const card = document.querySelector('.ticket-card--expanded'); if (card) widths.push(card.getBoundingClientRect().width); }
    return widths;
  });
  await source.click({ position: { x: 65, y: 25 } });
  await expect(page.locator('.ticket-card--expanded')).toBeVisible();
  const widths = await samples;
  expect(new Set(widths.map((width) => Math.round(width))).size).toBeGreaterThan(5);
  await page.waitForTimeout(550);
  await page.screenshot({ path: 'artifacts/ticket-wallet/expanded.png' });
  await page.getByRole('button', { name: '放回票卡：观物' }).click();
  await expect(page.locator('.ticket-card--expanded')).toHaveCount(0);
  await expect(source).toBeFocused();
  const returned = await source.boundingBox();
  expect(Math.abs(returned!.y - original!.y)).toBeLessThan(2);
  expect(Math.abs(returned!.x - original!.x)).toBeLessThan(2);
  await source.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ticket-wallet')).toHaveCount(0);
  await expect(page.locator('#enter-walk')).toBeFocused();
  await expect(page.locator('#enter-walk')).toHaveText('继续漫游');
  expect(errors).toEqual([]);
});

test('刷新、首页往返保留；同源 iframe 回执、拒收无效数据；移动与减少动态', async ({ page }) => {
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  expect(await receive(page, { id: 'bad', title: 'bad', issuedAt: 'never' })).toMatchObject({ accepted: false, reason: 'invalid' });
  const result = await page.evaluate((input) => new Promise<TicketReceipt>((resolve) => {
    const frame = document.createElement('iframe');
    frame.srcdoc = '<!doctype html><title>Ticket integration test</title><script>window.addEventListener("message",e=>{if(e.data.type==="fixture:send")parent.postMessage({type:"exhibition:ticket",ticket:e.data.ticket},parent.location.origin)})</script>';
    frame.onload = () => {
      frame.contentWindow!.addEventListener('message', (event: MessageEvent) => { if (event.data.type === 'exhibition:ticket-result') { resolve(event.data); frame.remove(); } });
      frame.contentWindow!.postMessage({ type: 'fixture:send', ticket: input }, location.origin);
    };
    document.body.append(frame);
  }), ticket(0));
  expect(result).toMatchObject({ accepted: true, persisted: true });
  await page.reload();
  await expect(page.locator('#wallet-entry')).toHaveAttribute('aria-label', '我的票夹，1 张票卡');
  await page.getByRole('link', { name: '返回首页', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.wallet-entry, .ticket-wallet, .wallet-receipt')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/exhibition$/);
  await openWallet(page);
  await expect(page.getByRole('button', { name: '查看票卡：观星' })).toBeVisible();
  await page.getByRole('button', { name: '合上票夹' }).click();
  await expect(page.locator('.ticket-wallet')).toHaveCount(0);
  for (let index = 1; index < 5; index++) await receive(page, ticket(index));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await openWallet(page);
  await page.screenshot({ path: 'artifacts/ticket-wallet/five-mobile.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: '查看票卡：边界' }).click({ position: { x: 45, y: 20 } });
  await expect(page.locator('.ticket-card--expanded')).toBeVisible();
  await page.getByRole('button', { name: '放回票卡：边界' }).click();
  await page.getByRole('button', { name: '合上票夹' }).click();
});

test('漫游中 B 打开释放鼠标，搭扣、B 和 Esc 收起后直接恢复真实锁定', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  await page.locator('#enter-walk').click();
  await expect.poll(() => page.evaluate(() => document.pointerLockElement?.tagName ?? null)).toBe('CANVAS');
  for (const method of ['clasp', 'B', 'Escape']) {
    await page.keyboard.press('KeyB');
    await expect(page.locator('.ticket-wallet')).toHaveAttribute('data-phase', 'open');
    await expect.poll(() => page.evaluate(() => document.pointerLockElement === null)).toBe(true);
    await expect(page.locator('.exhibition-title')).toBeHidden();
    if (method === 'Escape') await page.waitForTimeout(6000); // Beyond the opening key's transient activation.
    if (method === 'clasp') await page.getByRole('button', { name: '合上票夹' }).click();
    else await page.keyboard.press(method);
    await expect(page.locator('.ticket-wallet')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.pointerLockElement?.tagName ?? null)).toBe('CANVAS');
    await expect(page.locator('#enter-walk')).toBeHidden();
    await expect(page.locator('.exhibition-title')).toBeHidden();
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('.exhibition-title')).toBeVisible();
  await expect(page.locator('.walk-english')).toBeVisible();
  await expect(page.locator('#enter-walk')).toHaveText('继续漫游');
  await page.screenshot({ path: 'artifacts/exhibition-ui/esc-restored.png' });
});

test('候机界面打开票夹时保留原界面，模糊淡入淡出，合上仍保持暂停', async ({ page }) => {
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  await page.locator('#wallet-entry').click();
  await expect(page.locator('.ticket-wallet')).toHaveAttribute('data-phase', 'open');
  await expect(page.locator('.exhibition-title')).toBeVisible();
  await expect(page.locator('.walk-english')).toBeVisible();
  await expect(page.locator('.walk-panel')).toBeVisible();
  await expect.poll(() => page.locator('.wallet-backdrop').evaluate((element) => getComputedStyle(element).backdropFilter)).toBe('blur(4px)');
  await page.screenshot({ path: 'artifacts/ticket-wallet/waiting-blurred.png' });
  const samples = page.evaluate(async () => {
    const values: number[] = [];
    for (let index = 0; index < 100; index++) {
      const backdrop = document.querySelector('.wallet-backdrop');
      if (!backdrop) break;
      values.push(parseFloat(getComputedStyle(backdrop).backdropFilter.replace('blur(', '')));
      await new Promise(requestAnimationFrame);
    }
    return values;
  });
  await page.getByRole('button', { name: '合上票夹' }).click();
  await expect(page.locator('.ticket-wallet')).toHaveCount(0);
  const values = await samples;
  expect(values.some((value) => value > 0 && value < 4)).toBe(true);
  expect(await page.evaluate(() => document.pointerLockElement)).toBeNull();
  await expect(page.locator('.exhibition-title')).toBeVisible();
  await expect(page.locator('#enter-walk')).toBeFocused();
});

test('展品弹窗不显示票夹入口，关闭后恢复展厅入口', async ({ page }) => {
  test.skip(process.env.EXPECT_PREVIEW === '0', '开发预览入口仅在开发环境存在');
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  await page.getByRole('button', { name: '预览弹窗' }).click();
  await expect(page.locator('.exhibit-dialog')).toBeVisible();
  await expect.poll(() => page.locator('.exhibit-dialog').evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
  await expect(page.locator('.wallet-entry')).toHaveCount(0);
  await expect(page.locator('.ticket-wallet')).toHaveCount(0);
  await page.getByRole('button', { name: '关闭弹窗' }).click();
  await expect(page.locator('.exhibit-dialog')).toHaveCount(0);
  await expect(page.locator('#wallet-entry')).toBeVisible();
  await expect(page.locator('#enter-walk')).toBeFocused();
});
