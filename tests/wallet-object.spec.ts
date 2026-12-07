import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

test('同机位拿起、翻开、抽卡、插回、合上；相机矩阵不变并录制', async ({ browser, baseURL }) => {
  test.setTimeout(90000);
  const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 800 } });
  await context.addInitScript(() => {
    // Observe actual GPU view-matrix uploads without exposing scene/store internals.
    const probe = { view: [] as number[], changes: 0, uploads: 0 };
    Object.defineProperty(window, '__walletCameraProbe', { value: probe });
    const names = new WeakMap<WebGLUniformLocation, string>();
    const proto = WebGL2RenderingContext.prototype;
    const locate = proto.getUniformLocation;
    proto.getUniformLocation = function(program, name) {
      const location = locate.call(this, program, name);
      // Stardust's Points object has an identity model transform, so its
      // modelViewMatrix is the actual exhibition camera view matrix. Three
      // optimizes unused standalone viewMatrix uniforms out of these shaders.
      if (location && name === 'modelViewMatrix' && this.getAttachedShaders(program)?.some((shader) => this.getShaderSource(shader)?.includes('float twinkle'))) {
        names.set(location, 'camera');
      }
      return location;
    };
    const upload = proto.uniformMatrix4fv;
    proto.uniformMatrix4fv = function(...args: Parameters<typeof upload>) {
      const [location, , data] = args;
      if (location && names.get(location) === 'camera') {
        const next = Array.from(data).slice(0, 16);
        if (Math.abs(next[12]) + Math.abs(next[13]) + Math.abs(next[14]) > 0.01) {
          probe.uploads++;
          if (probe.view.length && next.some((value, index) => Math.abs(value - probe.view[index]) > 0.00001)) probe.changes++;
          probe.view = next;
        }
      }
      return upload.apply(this, args);
    };
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  await page.evaluate(async () => {
    for (const [index, title] of ['观星', '观物', '感通', '造符', '边界'].entries()) {
      await new Promise<void>((resolve) => {
        const listener = (event: MessageEvent) => { if (event.data?.type === 'exhibition:ticket-result') { window.removeEventListener('message', listener); resolve(); } };
        window.addEventListener('message', listener);
        window.postMessage({ type: 'exhibition:ticket', ticket: { id: `object-recording-${index}`, title, issuedAt: '2026-12-07T10:00:00+08:00' } }, location.origin);
      });
    }
  });
  await page.locator('#enter-walk').click();
  await expect.poll(() => page.evaluate(() => document.pointerLockElement?.tagName)).toBe('CANVAS');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(650);
  await page.keyboard.up('KeyW');
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => document.pointerLockElement === null)).toBe(true);
  // Let the receipt clear before recording this one uninterrupted standing view.
  await expect(page.locator('.wallet-receipt')).toHaveCount(0, { timeout: 8000 });
  const readProbe = () => page.evaluate(() => (window as unknown as { __walletCameraProbe: { view: number[]; changes: number; uploads: number } }).__walletCameraProbe);
  const before = await readProbe();
  expect(before.uploads).toBeGreaterThan(0);
  const canvas = await page.locator('canvas').evaluateHandle((element) => element);
  await page.screenshot({ path: 'artifacts/ticket-wallet/object-before.png' });
  // CDP records real rendered frames and timestamps. Encoding happens outside
  // Chromium, avoiding the bundled recorder's context-close hang on Windows.
  const framesDir = 'artifacts/ticket-wallet/raw/object-frames';
  mkdirSync(framesDir, { recursive: true });
  const frames: { name: string; timestamp: number }[] = [];
  const cdp = await context.newCDPSession(page);
  cdp.on('Page.screencastFrame', (event: { data: string; sessionId: number; metadata: { timestamp?: number } }) => {
    const name = `frame-${String(frames.length).padStart(5, '0')}.jpeg`;
    writeFileSync(`${framesDir}/${name}`, Buffer.from(event.data, 'base64'));
    frames.push({ name, timestamp: event.metadata.timestamp ?? Date.now() / 1000 });
    void cdp.send('Page.screencastFrameAck', { sessionId: event.sessionId });
  });
  const start = Date.now();
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1280, maxHeight: 800, everyNthFrame: 1 });
  await page.waitForTimeout(800);
  await page.locator('#wallet-entry').click();
  await expect(page.locator('.ticket-wallet')).toHaveAttribute('data-phase', 'open');
  expect(await page.locator('.ticket-wallet').evaluate((element) => getComputedStyle(element).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  await expect(page.locator('.wallet-sheet, .wallet-header, .wallet-caption')).toHaveCount(0);
  const bounds = await page.locator('.wallet-object').boundingBox();
  expect(bounds!.width).toBeLessThan(1280 * 0.7);
  await page.screenshot({ path: 'artifacts/ticket-wallet/object-open.png' });
  await page.keyboard.down('KeyW');
  await page.mouse.move(90, 80);
  await page.waitForTimeout(800);
  await page.keyboard.up('KeyW');
  const card = page.getByRole('button', { name: '查看票卡：感通', exact: true });
  await card.click({ position: { x: 68, y: 25 } });
  await expect(page.getByRole('button', { name: '放回票卡：感通' })).toBeFocused();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'artifacts/ticket-wallet/object-card.png' });
  await page.getByRole('button', { name: '放回票卡：感通' }).click();
  await expect(page.locator('.ticket-card--expanded')).toHaveCount(0);
  await expect(card).toBeFocused();
  await page.waitForTimeout(650);
  await page.getByRole('button', { name: '合上票夹' }).click();
  await expect(page.locator('.ticket-wallet')).toHaveCount(0);
  await expect(page.locator('#enter-walk')).toBeFocused();
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'artifacts/ticket-wallet/object-after.png' });
  const after = await readProbe();
  expect(after.view).toEqual(before.view);
  expect(after.changes).toBe(before.changes);
  expect(await canvas.evaluate((element) => element === document.querySelector('canvas'))).toBe(true);
  expect(errors).toEqual([]);
  await cdp.send('Page.stopScreencast');
  expect(frames.length).toBeGreaterThan(20);
  writeFileSync(`${framesDir}/sequence.ffconcat`, 'ffconcat version 1.0\n' + frames.map((frame, index) => `file '${frame.name}'\nduration ${index + 1 < frames.length ? Math.max(0.008, frames[index + 1].timestamp - frame.timestamp) : 0.08}\n`).join('') + `file '${frames.at(-1)!.name}'\n`);
  writeFileSync('artifacts/ticket-wallet/recording-evidence.json', JSON.stringify({ frames: frames.length, duration: (Date.now() - start) / 1000, cameraBefore: before, cameraAfter: after }, null, 2));
  await context.close();
});
