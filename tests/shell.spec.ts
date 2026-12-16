import { expect, test, type Page } from '@playwright/test';
import { useExhibitionStore } from '../stores/useExhibitionStore';
import { exhibitionCopy } from '../content/exhibition';

async function navigateSection(page: Page, label: string) {
  await page.getByRole('link', { name: label, exact: true }).click();
  await expect(page.locator('.entrance')).not.toHaveAttribute('data-anchor-scrolling');
}

async function settleEntrance(page: Page, revealAll = false) {
  await page.evaluate(async (all) => {
    await document.fonts.ready;
    if (all) {
      for (const element of document.querySelectorAll('[data-reveal]')) {
        element.scrollIntoView({ block: 'center', behavior: 'instant' });
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      await new Promise(requestAnimationFrame);
    }
    await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
  }, revealAll);
}

test.beforeEach(async ({ page }) => {
  // Exercise the UI without entering real pointer lock in this content pass.
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.resolve();
  });
});

test('共享状态初始值与动作保持原子更新', () => {
  const initial = useExhibitionStore.getInitialState();
  expect(initial.activeExhibitId).toBeNull();
  expect(initial.isPopupOpen).toBe(false);
  expect(initial.isDebugMode).toBe(false);
  expect(initial.isPointerLocked).toBe(false);
  initial.openExhibit('test-id');
  expect(useExhibitionStore.getState()).toMatchObject({ activeExhibitId: 'test-id', isPopupOpen: true });
  initial.closeExhibit();
  expect(useExhibitionStore.getState()).toMatchObject({ activeExhibitId: null, isPopupOpen: false });
  initial.setDebugMode(true);
  initial.setPointerLocked(true);
  expect(useExhibitionStore.getState()).toMatchObject({ isDebugMode: true, isPointerLocked: true });
  useExhibitionStore.setState(initial);
});

test('首页、往返三次和浏览器历史保留同一个场景节点', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page).toHaveURL(/\/exhibition$/);
  await expect(page.locator('canvas')).toBeVisible({ timeout: 20000 });
  await page.locator('canvas').evaluate((el) => el.setAttribute('data-identity', 'retained'));
  const context = await page.locator('canvas').evaluateHandle((el) => el instanceof HTMLCanvasElement ? el.getContext('webgl2') : null);
  expect(await context.evaluate((ctx) => ctx !== null)).toBe(true);
  for (let index = 0; index < 3; index++) {
    await page.getByRole('link', { name: '返回首页' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(exhibitionCopy.name);
    await expect(page.locator('[data-scene-host]')).toBeHidden();
    await expect(page.locator('[data-scene-host]')).toHaveAttribute('data-active', 'false');
    await page.getByRole('link', { name: '进入展馆' }).click();
    await expect(page).toHaveURL(/\/exhibition$/);
    await expect(page.locator('[data-scene-host]')).toHaveAttribute('data-active', 'true');
    await expect(page.locator('canvas')).toHaveAttribute('data-identity', 'retained');
    expect(await context.evaluate((ctx) => ctx === document.querySelector('canvas')?.getContext('webgl2'))).toBe(true);
  }
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/exhibition$/);
  await expect(page.locator('canvas')).toHaveAttribute('data-identity', 'retained');
  expect(errors).toEqual([]);
});

test('实际安装的 React 路由转场调用浏览器 API', async ({ page }) => {
  await page.addInitScript(() => {
    if (document.startViewTransition) {
      document.startViewTransition = new Proxy(document.startViewTransition, {
        apply(target, thisArg, args) {
          document.documentElement.dataset.transitionCalls = String(Number(document.documentElement.dataset.transitionCalls || 0) + 1);
          return Reflect.apply(target, thisArg, args);
        },
      });
    }
  });
  await page.goto('/');
  await settleEntrance(page, true);
  await page.screenshot({ path: 'artifacts/entrance-current/home-cover.png' });
  await page.screenshot({ path: 'artifacts/entrance-current/home-desktop.png', fullPage: true });
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page).toHaveURL(/\/exhibition$/, { timeout: 20000 });
  await expect(page.locator('#enter-walk')).toBeVisible();
  await expect.poll(async () => Number(await page.locator('html').getAttribute('data-transition-calls'))).toBeGreaterThan(0);
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 20000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.screenshot({ path: 'artifacts/entrance-current/exhibition-desktop.png' });
});

test('直接进入展馆，按钮选择器及开发预览弹窗', async ({ page }) => {
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toHaveText(/开始漫游/);
  await page.locator('#enter-walk').click();
  // The request is stubbed; a click must not pretend pointer lock succeeded.
  await expect(page.locator('#enter-walk')).toHaveText(/开始漫游/);
  const preview = page.getByRole('button', { name: '预览弹窗' });
  if (process.env.EXPECT_PREVIEW === '0') {
    await expect(preview).toHaveCount(0);
    return;
  }
  await preview.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: '关闭弹窗' })).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('弹窗预览');
  await expect.poll(() => page.getByRole('dialog').evaluate((node) => getComputedStyle(node).opacity)).toBe('1');
  await page.screenshot({ path: 'artifacts/exhibition-ui/popup-desktop.png' });
  await page.keyboard.press('Tab');
  await expect(page.locator('#enter-walk')).not.toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#enter-walk')).toBeFocused();
  await preview.click();
  await page.getByRole('button', { name: '关闭弹窗' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#enter-walk')).toBeFocused();
});

test('历史离开展馆会清除弹窗，返回后可重新打开', async ({ page }) => {
  test.skip(process.env.EXPECT_PREVIEW === '0', 'Production has no development preview');
  await page.goto('/');
  await page.getByRole('link', { name: '进入展馆' }).click();
  await page.getByRole('button', { name: '预览弹窗' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goForward();
  await expect(page.locator('#enter-walk')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('无 View Transition API 时导航可用', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(document, 'startViewTransition', { value: undefined, configurable: true }); });
  await page.goto('/');
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page.locator('#enter-walk')).toBeVisible();
  await page.getByRole('link', { name: '返回首页' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(exhibitionCopy.name);
});

test('移动端与减少动态效果仍可导航', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await settleEntrance(page, true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const trailerBounds = await page.locator('.promo-video').boundingBox();
  expect(trailerBounds).not.toBeNull();
  expect(trailerBounds!.x + trailerBounds!.width).toBeLessThanOrEqual(390);
  const memberBounds = await page.locator('.member-detail').evaluateAll((details) => details.map((detail) => ({ left: detail.getBoundingClientRect().left, right: detail.getBoundingClientRect().right })));
  expect(memberBounds.every((bounds) => bounds.left >= 0 && bounds.right <= 390)).toBe(true);
  await page.screenshot({ path: 'artifacts/entrance-current/home-mobile.png', fullPage: true });
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page.locator('#enter-walk')).toBeVisible();
  await page.getByRole('link', { name: '返回首页' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(exhibitionCopy.name);
});

test('正式中英展名、三个单元与测试宣传片在两页一致', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(exhibitionCopy.title);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(exhibitionCopy.name);
  await expect(page.locator('.cover-english')).toHaveText(exhibitionCopy.englishName);
  for (const unit of exhibitionCopy.units) await expect(page.getByRole('heading', { name: unit.title, exact: true })).toBeVisible();
  await navigateSection(page, '宣传视频');
  await expect(page.locator('.promo-video')).toBeVisible();
  await expect(page.locator('.promo-video')).toHaveAttribute('src', '/videos/video_test.mp4');
  await expect(page.locator('.film-caption')).toContainText('测试片');
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page).toHaveTitle(exhibitionCopy.title);
  await expect(page.locator('#exhibition-title')).toHaveText(exhibitionCopy.name);
  await expect(page.locator('.walk-english')).toHaveText(exhibitionCopy.englishName);
});

test('浏览顺序为主视觉、视频、单元、团队，移除冗余引言并保留成员资料', async ({ page }) => {
  await page.goto('/');
  expect(await page.locator('main.entrance > section').evaluateAll((sections) => sections.map((section) => section.getAttribute('aria-labelledby')))).toEqual(['home-title', 'trailer-title', 'units-title', 'team-title']);
  await expect(page.locator('.entrance-cover')).not.toContainText(exhibitionCopy.introduction);
  await expect(page.locator('.design-introduction')).toHaveCount(0);
  for (const text of ['沉浸式云观展', '展厅设计理念', '自由探索，无需按单元顺序参观', '建议使用电脑与鼠标']) {
    await expect(page.locator('main.entrance')).not.toContainText(text);
  }
  await navigateSection(page, '团队介绍');
  await expect(page.locator('.team-introduction')).toContainText('北京大学');
  await expect(page.locator('.team-introduction')).toContainText('视觉艺术与计算美学');
  await expect(page.locator('.member-name')).toHaveText(['郑周涵予', '赵晨希', '许诗雅', '郑嘉涵', '侯逸坤', '曹渏诺']);
  await expect(page.locator('.member-detail')).toHaveText(['组长25级 · 信科', '24级 · 新传', '24级 · 信科', '24级 · 信科', '25级 · 信科', '25级 · 信科']);
});

test('测试视频能够实际播放，离开首页后暂停，返回仍可操作', async ({ page }) => {
  await page.goto('/');
  await navigateSection(page, '宣传视频');
  const video = page.locator('.promo-video');
  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate((el) => el instanceof HTMLVideoElement ? el.readyState : 0)).toBeGreaterThanOrEqual(2);
  const retainedVideo = await video.elementHandle();
  expect(retainedVideo).not.toBeNull();
  // Muting permits automated playback; the audience still uses native controls.
  await video.evaluate(async (el) => { if (el instanceof HTMLVideoElement) { el.muted = true; await el.play(); } });
  await expect.poll(() => video.evaluate((el) => el instanceof HTMLVideoElement ? el.currentTime : 0)).toBeGreaterThan(0);
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page).toHaveURL(/\/exhibition$/);
  expect(await retainedVideo!.evaluate((el) => el instanceof HTMLVideoElement && el.paused)).toBe(true);
  await page.getByRole('link', { name: '返回首页' }).click();
  await expect(page).toHaveURL(/\/$/);
  await navigateSection(page, '宣传视频');
  await expect(page.locator('.promo-video')).toBeVisible();
  await expect(page.locator('.promo-video')).toHaveAttribute('controls', '');
});

test('本地艺术字体加载，滚动触发渐显与视差，动态偏好可即时关闭', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.entrance')).toHaveClass(/motion-ready/);
  await page.evaluate(async () => { await document.fonts.ready; });
  const fonts = await page.evaluate(() => [...document.fonts].filter((font) => font.family.startsWith('Exhibition')).map((font) => ({ family: font.family, status: font.status })));
  expect(fonts).toHaveLength(3);
  expect(fonts.every((font) => font.status === 'loaded')).toBe(true);
  const heading = page.locator('#observe-title');
  await expect(heading).not.toHaveClass(/is-revealed/);
  const before = await heading.evaluate((el) => getComputedStyle(el).transform);
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toHaveClass(/is-revealed/);
  await expect.poll(() => heading.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  await expect.poll(() => heading.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.entrance')).not.toHaveClass(/motion-ready/);
  await expect.poll(() => heading.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
});

test('第二单元两行在视口中心靠拢、上下两侧对称拉开，第三单元反白后完整可读', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.entrance')).toHaveClass(/motion-ready/);
  const lines = page.locator('#intervene-title span');
  await expect(lines).toHaveCount(2);
  const title = page.locator('#intervene-title');
  await title.evaluate(node => node.scrollIntoView({ block: 'center' }));
  await expect(title).toHaveClass(/is-revealed/);
  await title.evaluate(async node => {
    await document.fonts.ready;
    await Promise.all(node.getAnimations().map(animation => animation.finished));
  });
  const gapAt = (fraction: number) => title.evaluate(async (node, y) => {
    const rect = node.getBoundingClientRect();
    window.scrollBy({ top: rect.top + rect.height / 2 - innerHeight * y, behavior: 'instant' });
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const [first, second] = node.querySelectorAll('span');
    return second.getBoundingClientRect().left - first.getBoundingClientRect().left;
  }, fraction);
  const lower = await gapAt(.8);
  const middle = await gapAt(.5);
  const upper = await gapAt(.2);
  expect(middle).toBeGreaterThan(0);
  expect(lower - middle).toBeGreaterThan(20);
  expect(Math.abs(upper - lower)).toBeLessThan(2);
  expect(Math.abs(await gapAt(.5) - middle)).toBeLessThan(2);
  await lines.last().hover();
  await expect(page.locator('.ink-ripple').first()).toBeAttached();
  const last = page.locator('.chapter-unravel');
  await last.evaluate(node => node.scrollIntoView({ block: 'center' }));
  await expect(last).toHaveClass(/is-revealed/);
  await expect.poll(() => last.evaluate(node => getComputedStyle(node).clipPath)).toContain('150%');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(last).toHaveCSS('clip-path', 'none');
  await expect(page.locator('.ink-ripple')).toHaveCount(0);
});

test('导航平滑经过中间位置、准确到达并可被滚轮打断', async ({ page }) => {
  await page.goto('/');
  await settleEntrance(page);
  await page.getByRole('link', { name: '团队介绍', exact: true }).click();
  const samples = await page.evaluate(async () => {
    const values: number[] = [];
    const started = performance.now();
    while (document.querySelector('.entrance')?.hasAttribute('data-anchor-scrolling') && performance.now() - started < 3000) {
      values.push(scrollY);
      await new Promise(requestAnimationFrame);
    }
    values.push(scrollY);
    return values;
  });
  expect(new Set(samples.map(Math.round)).size).toBeGreaterThan(3);
  expect(samples.every((value, index) => index === 0 || value >= samples[index - 1])).toBe(true);
  await expect(page).toHaveURL(/#team$/);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('team');
  const error = await page.locator('#team').evaluate((target) => {
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const expected = Math.max(0, Math.min(target.getBoundingClientRect().top + scrollY - margin, document.documentElement.scrollHeight - innerHeight));
    return Math.abs(scrollY - expected);
  });
  expect(error).toBeLessThan(2);
  await page.getByRole('link', { name: '回到入口' }).click();
  await expect(page.locator('.entrance')).toHaveAttribute('data-anchor-scrolling', 'true');
  await page.mouse.wheel(0, 120);
  await expect(page.locator('.entrance')).not.toHaveAttribute('data-anchor-scrolling');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await navigateSection(page, '三个单元');
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('units');
});

test('快速改选导航到新目标，无 JavaScript 时锚点仍可访问', async ({ page, browser }) => {
  await page.goto('/');
  await settleEntrance(page);
  // The two real DOM clicks share a task, exercising cancellation before a frame.
  await page.evaluate(() => {
    document.querySelector<HTMLAnchorElement>('a[href="#team"]')?.click();
    document.querySelector<HTMLAnchorElement>('a[href="#trailer"]')?.click();
  });
  await expect(page.locator('.entrance')).not.toHaveAttribute('data-anchor-scrolling');
  await expect(page).toHaveURL(/#trailer$/);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('trailer');
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: process.env.TEST_BASE_URL || 'http://127.0.0.1:3000' });
  const fallback = await context.newPage();
  await fallback.goto('/');
  await fallback.getByRole('link', { name: '团队介绍', exact: true }).click();
  await expect(fallback).toHaveURL(/#team$/);
  await expect(fallback.locator('#team')).toBeInViewport();
  await context.close();
});

test('漫游请求同步交给场景，清理旧注册不影响新处理器', () => {
  const store = useExhibitionStore.getState();
  const calls: string[] = [];
  const cleanupOld = store.registerWalkRequest(() => calls.push('old'));
  store.requestWalk();
  expect(calls).toEqual(['old']);
  const cleanupNew = store.registerWalkRequest(() => calls.push('new'));
  cleanupOld();
  store.requestWalk();
  expect(calls).toEqual(['old', 'new']);
  cleanupNew();
  store.requestWalk();
  expect(calls).toEqual(['old', 'new']);
  expect(useExhibitionStore.getState().isPointerLocked).toBe(false);
});

test('模拟浏览器锁定事件：按钮隐藏而不卸载，解锁后可继续，路由返回可点击', async ({ page }) => {
  // DOM lifecycle test only; real pointer lock is reserved for scene integration.
  await page.addInitScript(() => {
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => document.documentElement.dataset.mockLocked === 'true' ? document.querySelector('canvas') : null });
  });
  await page.goto('/exhibition');
  const button = page.locator('#enter-walk');
  await expect(button).toBeEnabled({ timeout: 20000 });
  await button.evaluate((el) => el.setAttribute('data-button-identity', 'retained'));
  await page.evaluate(() => {
    document.documentElement.dataset.mockLocked = 'true';
    document.dispatchEvent(new Event('pointerlockchange'));
  });
  await expect(button).toBeHidden();
  await expect(button).toHaveCount(1);
  await expect(page.locator('.exhibition-header')).toBeHidden();
  await expect(page.locator('.crosshair')).toBeVisible();
  await expect(page.locator('.walk-help')).toHaveCount(0);
  await page.evaluate(() => {
    document.documentElement.dataset.mockLocked = 'false';
    document.dispatchEvent(new Event('pointerlockchange'));
  });
  await expect(button).toHaveText(/继续漫游/);
  await expect(page.locator('.exhibition-title')).toBeVisible();
  await expect(page.locator('.walk-english')).toBeVisible();
  await expect(button).toHaveAttribute('data-button-identity', 'retained');
  await button.click();
  await expect(button).toBeEnabled();
  await page.getByRole('link', { name: '返回首页' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page).toHaveURL(/\/exhibition$/);
  await button.click();
  await expect(button).toBeEnabled();
});

test('直接进馆加载共享字体，操作说明可展开，手机布局完整', async ({ page }) => {
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 20000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  expect(await page.locator('.exhibition-title-main').evaluate((node) => getComputedStyle(node).fontFamily)).toContain('Exhibition Brush');
  expect(await page.evaluate(() => [...document.fonts].some((font) => font.family === 'Exhibition Brush' && font.status === 'loaded'))).toBe(true);
  await expect(page.locator('.walk-units')).toHaveCount(0);
  await expect(page.locator('main.exhibition-overlay')).not.toContainText('从任意一束光开始');
  await page.screenshot({ path: 'artifacts/exhibition-ui/paused-desktop.png' });
  await page.getByText('操作说明', { exact: true }).click();
  await expect(page.locator('.walk-help dl')).toBeVisible();
  await expect(page.locator('.walk-help dl')).toContainText('点击光球查看展品');
  await page.screenshot({ path: 'artifacts/exhibition-ui/help-desktop.png' });
  await page.getByText('操作说明', { exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const titleBounds = await page.locator('.exhibition-title').boundingBox();
  expect(titleBounds!.x + titleBounds!.width).toBeLessThanOrEqual(390);
  await expect(page.locator('#enter-walk')).toBeInViewport();
  await page.screenshot({ path: 'artifacts/exhibition-ui/paused-mobile.png' });
});
