import { expect, test } from '@playwright/test';
import { useExhibitionStore } from '../stores/useExhibitionStore';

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
  await expect(page.locator('[data-scene-placeholder]')).toHaveCount(0);
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page).toHaveURL(/\/exhibition$/);
  await page.locator('[data-scene-placeholder]').evaluate((el) => el.setAttribute('data-identity', 'retained'));
  for (let index = 0; index < 3; index++) {
    await page.getByRole('link', { name: '返回首页' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('让边界消失');
    await expect(page.locator('[data-scene-host]')).toBeHidden();
    await expect(page.locator('[data-scene-placeholder]')).toHaveAttribute('data-active', 'false');
    await page.getByRole('link', { name: '进入展馆' }).click();
    await expect(page).toHaveURL(/\/exhibition$/);
    await expect(page.locator('[data-scene-placeholder]')).toHaveAttribute('data-active', 'true');
    await expect(page.locator('[data-scene-placeholder]')).toHaveAttribute('data-identity', 'retained');
  }
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/exhibition$/);
  await expect(page.locator('[data-scene-placeholder]')).toHaveAttribute('data-identity', 'retained');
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
  await page.screenshot({ path: 'test-results/home-desktop.png' });
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page.locator('#enter-walk')).toBeVisible();
  await expect.poll(async () => Number(await page.locator('html').getAttribute('data-transition-calls'))).toBeGreaterThan(0);
  await page.screenshot({ path: 'test-results/exhibition-desktop.png' });
});

test('直接进入展馆，按钮选择器及开发预览弹窗', async ({ page }) => {
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toHaveText(/开始漫游/);
  await page.locator('#enter-walk').click();
  await expect(page.locator('#enter-walk')).toHaveText(/继续漫游/);
  const preview = page.getByRole('button', { name: '预览弹窗' });
  if (process.env.EXPECT_PREVIEW === '0') {
    await expect(preview).toHaveCount(0);
    return;
  }
  await preview.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: '关闭弹窗' })).toBeFocused();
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
  await expect(page.getByRole('heading', { level: 1 })).toContainText('让边界消失');
});

test('移动端与减少动态效果仍可导航', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/home-mobile.png' });
  await page.getByRole('link', { name: '进入展馆' }).click();
  await expect(page.locator('#enter-walk')).toBeVisible();
  await page.getByRole('link', { name: '返回首页' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('让边界消失');
});
