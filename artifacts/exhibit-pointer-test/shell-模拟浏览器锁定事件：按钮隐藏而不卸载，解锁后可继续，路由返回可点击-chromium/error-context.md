# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: shell.spec.ts >> 模拟浏览器锁定事件：按钮隐藏而不卸载，解锁后可继续，路由返回可点击
- Location: tests\shell.spec.ts:306:1

# Error details

```
Error: expect(locator).toBeEnabled() failed

Locator:  locator('#enter-walk')
Expected: enabled
Received: disabled
Timeout:  20000ms

Call log:
  - Expect "toBeEnabled" locator('#enter-walk') with timeout 20000ms
  - waiting for locator('#enter-walk')
    43 × locator resolved to <button disabled id="enter-walk" class="primary-link">开始漫游</button>
       - unexpected value "disabled"

```

```yaml
- button "开始漫游" [disabled]
```

# Test source

```ts
  213 |   await navigateSection(page, '宣传视频');
  214 |   await expect(page.locator('.promo-video')).toBeVisible();
  215 |   await expect(page.locator('.promo-video')).toHaveAttribute('controls', '');
  216 | });
  217 | 
  218 | test('本地艺术字体加载，滚动触发渐显与视差，动态偏好可即时关闭', async ({ page }) => {
  219 |   await page.goto('/');
  220 |   await expect(page.locator('.entrance')).toHaveClass(/motion-ready/);
  221 |   await page.evaluate(async () => { await document.fonts.ready; });
  222 |   const fonts = await page.evaluate(() => [...document.fonts].filter((font) => font.family.startsWith('Exhibition')).map((font) => ({ family: font.family, status: font.status })));
  223 |   expect(fonts).toHaveLength(3);
  224 |   expect(fonts.every((font) => font.status === 'loaded')).toBe(true);
  225 |   const heading = page.locator('#observe-title');
  226 |   await expect(heading).not.toHaveClass(/is-revealed/);
  227 |   const before = await heading.evaluate((el) => getComputedStyle(el).transform);
  228 |   await heading.scrollIntoViewIfNeeded();
  229 |   await expect(heading).toHaveClass(/is-revealed/);
  230 |   await expect.poll(() => heading.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  231 |   await expect.poll(() => heading.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before);
  232 |   await page.emulateMedia({ reducedMotion: 'reduce' });
  233 |   await expect(page.locator('.entrance')).not.toHaveClass(/motion-ready/);
  234 |   await expect.poll(() => heading.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  235 | });
  236 | 
  237 | test('导航平滑经过中间位置、准确到达并可被滚轮打断', async ({ page }) => {
  238 |   await page.goto('/');
  239 |   await settleEntrance(page);
  240 |   await page.getByRole('link', { name: '团队介绍', exact: true }).click();
  241 |   const samples = await page.evaluate(async () => {
  242 |     const values: number[] = [];
  243 |     const started = performance.now();
  244 |     while (document.querySelector('.entrance')?.hasAttribute('data-anchor-scrolling') && performance.now() - started < 3000) {
  245 |       values.push(scrollY);
  246 |       await new Promise(requestAnimationFrame);
  247 |     }
  248 |     values.push(scrollY);
  249 |     return values;
  250 |   });
  251 |   expect(new Set(samples.map(Math.round)).size).toBeGreaterThan(3);
  252 |   expect(samples.every((value, index) => index === 0 || value >= samples[index - 1])).toBe(true);
  253 |   await expect(page).toHaveURL(/#team$/);
  254 |   expect(await page.evaluate(() => document.activeElement?.id)).toBe('team');
  255 |   const error = await page.locator('#team').evaluate((target) => {
  256 |     const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  257 |     const expected = Math.max(0, Math.min(target.getBoundingClientRect().top + scrollY - margin, document.documentElement.scrollHeight - innerHeight));
  258 |     return Math.abs(scrollY - expected);
  259 |   });
  260 |   expect(error).toBeLessThan(2);
  261 |   await page.getByRole('link', { name: '回到入口' }).click();
  262 |   await expect(page.locator('.entrance')).toHaveAttribute('data-anchor-scrolling', 'true');
  263 |   await page.mouse.wheel(0, 120);
  264 |   await expect(page.locator('.entrance')).not.toHaveAttribute('data-anchor-scrolling');
  265 |   await page.emulateMedia({ reducedMotion: 'reduce' });
  266 |   await navigateSection(page, '三个单元');
  267 |   expect(await page.evaluate(() => document.activeElement?.id)).toBe('units');
  268 | });
  269 | 
  270 | test('快速改选导航到新目标，无 JavaScript 时锚点仍可访问', async ({ page, browser }) => {
  271 |   await page.goto('/');
  272 |   await settleEntrance(page);
  273 |   // The two real DOM clicks share a task, exercising cancellation before a frame.
  274 |   await page.evaluate(() => {
  275 |     document.querySelector<HTMLAnchorElement>('a[href="#team"]')?.click();
  276 |     document.querySelector<HTMLAnchorElement>('a[href="#trailer"]')?.click();
  277 |   });
  278 |   await expect(page.locator('.entrance')).not.toHaveAttribute('data-anchor-scrolling');
  279 |   await expect(page).toHaveURL(/#trailer$/);
  280 |   expect(await page.evaluate(() => document.activeElement?.id)).toBe('trailer');
  281 |   const context = await browser.newContext({ javaScriptEnabled: false, baseURL: process.env.TEST_BASE_URL || 'http://127.0.0.1:3000' });
  282 |   const fallback = await context.newPage();
  283 |   await fallback.goto('/');
  284 |   await fallback.getByRole('link', { name: '团队介绍', exact: true }).click();
  285 |   await expect(fallback).toHaveURL(/#team$/);
  286 |   await expect(fallback.locator('#team')).toBeInViewport();
  287 |   await context.close();
  288 | });
  289 | 
  290 | test('漫游请求同步交给场景，清理旧注册不影响新处理器', () => {
  291 |   const store = useExhibitionStore.getState();
  292 |   const calls: string[] = [];
  293 |   const cleanupOld = store.registerWalkRequest(() => calls.push('old'));
  294 |   store.requestWalk();
  295 |   expect(calls).toEqual(['old']);
  296 |   const cleanupNew = store.registerWalkRequest(() => calls.push('new'));
  297 |   cleanupOld();
  298 |   store.requestWalk();
  299 |   expect(calls).toEqual(['old', 'new']);
  300 |   cleanupNew();
  301 |   store.requestWalk();
  302 |   expect(calls).toEqual(['old', 'new']);
  303 |   expect(useExhibitionStore.getState().isPointerLocked).toBe(false);
  304 | });
  305 | 
  306 | test('模拟浏览器锁定事件：按钮隐藏而不卸载，解锁后可继续，路由返回可点击', async ({ page }) => {
  307 |   // DOM lifecycle test only; real pointer lock is reserved for scene integration.
  308 |   await page.addInitScript(() => {
  309 |     Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => document.documentElement.dataset.mockLocked === 'true' ? document.querySelector('canvas') : null });
  310 |   });
  311 |   await page.goto('/exhibition');
  312 |   const button = page.locator('#enter-walk');
> 313 |   await expect(button).toBeEnabled({ timeout: 20000 });
      |                        ^ Error: expect(locator).toBeEnabled() failed
  314 |   await button.evaluate((el) => el.setAttribute('data-button-identity', 'retained'));
  315 |   await page.evaluate(() => {
  316 |     document.documentElement.dataset.mockLocked = 'true';
  317 |     document.dispatchEvent(new Event('pointerlockchange'));
  318 |   });
  319 |   await expect(button).toBeHidden();
  320 |   await expect(button).toHaveCount(1);
  321 |   await page.evaluate(() => {
  322 |     document.documentElement.dataset.mockLocked = 'false';
  323 |     document.dispatchEvent(new Event('pointerlockchange'));
  324 |   });
  325 |   await expect(button).toHaveText(/继续漫游/);
  326 |   await expect(button).toHaveAttribute('data-button-identity', 'retained');
  327 |   await button.click();
  328 |   await expect(button).toBeEnabled();
  329 |   await page.getByRole('link', { name: '返回首页' }).click();
  330 |   await expect(page).toHaveURL(/\/$/);
  331 |   await page.getByRole('link', { name: '进入展馆' }).click();
  332 |   await expect(page).toHaveURL(/\/exhibition$/);
  333 |   await button.click();
  334 |   await expect(button).toBeEnabled();
  335 | });
  336 | 
```