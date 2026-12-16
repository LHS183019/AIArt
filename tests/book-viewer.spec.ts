import { test, expect } from '@playwright/test';
import { exhibits, getExhibit } from '../data';

const BOOK_ID = 'unit3-02-abramelin';
const BOOK_TITLE = '阿布拉－梅林仪式与博莱斯金庄园的崩坏';

function bookRecord() {
  const book = getExhibit(BOOK_ID);
  if (!book || book.display !== 'book') throw new Error(`${BOOK_ID} must use the book display`);
  return book;
}

const PAGE_COUNT = bookRecord().content.pages.length;
const LAST_SPREAD = PAGE_COUNT - 2;

test('book 图册数据通过校验并包含多页与无障碍文本', () => {
  const book = bookRecord();
  expect(book.type).toBe('image');
  for (const exhibit of exhibits) {
    if (exhibit.display !== 'book') continue;
    expect(exhibit.type).toBe('image');
    expect(exhibit.content.pages.length).toBeGreaterThanOrEqual(2);
    for (const page of exhibit.content.pages) {
      expect(page.url).toMatch(/^\/images\/exhibits\//);
      expect(page.alt).toBeTruthy();
    }
  }
  expect(exhibits.filter((exhibit) => exhibit.display === 'book').length).toBeGreaterThanOrEqual(4);
});

test('book 图册：摊开左右两页、点击/按钮/键盘翻页，旧右页成为新左页并回到第一跨页', async ({ page }) => {
  test.skip(process.env.EXPECT_PREVIEW === '0', '开发预览入口只在开发服务器提供');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  await page.getByRole('button', { name: '预览图册', exact: true }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName(BOOK_TITLE);
  const viewer = page.locator('.book-viewer');
  const next = page.getByRole('button', { name: '下一页', exact: true });
  const previous = page.getByRole('button', { name: '上一页', exact: true });
  await expect(viewer).toHaveAttribute('data-book-pages', String(PAGE_COUNT));
  await expect(viewer).toHaveAttribute('data-book-page', '0');
  await expect(page.locator('.book-count')).toHaveText(`第 1–2 页 / 共 ${PAGE_COUNT} 页`);
  await expect(page.locator('.book-sheet')).toHaveCount(2);
  await expect(page.locator('.book-sheet--left img')).toHaveAttribute('alt', /1898 年英译本卷首插画/);
  await expect(page.locator('.book-sheet--right img')).toHaveAttribute('alt', /1898 年英译本题名页/);
  await expect.poll(() => page.locator('.book-sheet img').evaluateAll((images: HTMLImageElement[]) => images.every((img) => img.complete && img.naturalWidth > 0))).toBe(true);
  const firstRightSrc = await page.locator('.book-sheet--right img').getAttribute('src');
  await expect(previous).toBeDisabled();

  // 下一页按钮：翻页层真实挂载，动画期间 aria-busy；结束后旧右页成为新左页。
  await next.click();
  await expect(viewer).toHaveAttribute('data-book-turning', 'next');
  await expect(viewer).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('.book-leaf')).toHaveCount(1);
  await expect(page.locator('.book-leaf')).toHaveCSS('animation-name', 'book-leaf-forward');
  await expect(viewer).toHaveAttribute('data-book-turning', '', { timeout: 3000 });
  await expect(viewer).toHaveAttribute('data-book-page', '1');
  await expect(page.locator('.book-count')).toHaveText(`第 2–3 页 / 共 ${PAGE_COUNT} 页`);
  await expect(page.locator('.book-caption--left')).toContainText('题名页');
  await expect(page.locator('.book-caption--right')).toContainText('第一册首章');
  await expect(page.locator('.book-sheet--left img')).toHaveAttribute('src', firstRightSrc ?? '');
  await expect(page.locator('.book-sheet--right img')).toHaveAttribute('src', /03-first-chapter-1898\.jpg$/);

  // 方向键翻页。
  await page.keyboard.press('ArrowRight');
  await expect(viewer).toHaveAttribute('data-book-page', '2');
  await expect(viewer).toHaveAttribute('data-book-turning', '', { timeout: 3000 });
  await expect(page.locator('.book-count')).toHaveText(`第 3–4 页 / 共 ${PAGE_COUNT} 页`);
  await expect(page.locator('.book-sheet--left img')).toHaveAttribute('src', /03-first-chapter-1898\.jpg$/);

  // 点击页面右侧 = 下一页。
  let box = await page.locator('.book-stage').boundingBox();
  if (!box) throw new Error('book stage has no bounding box');
  await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.5);
  await expect(viewer).toHaveAttribute('data-book-page', '3');
  await expect(viewer).toHaveAttribute('data-book-turning', '', { timeout: 3000 });
  await expect(page.locator('.book-count')).toHaveText(`第 4–5 页 / 共 ${PAGE_COUNT} 页`);

  // 方向键左 + 点击页面左侧 = 上一页。
  await page.keyboard.press('ArrowLeft');
  await expect(viewer).toHaveAttribute('data-book-turning', 'previous');
  await expect(page.locator('.book-leaf')).toHaveCSS('animation-name', 'book-leaf-backward');
  await expect(viewer).toHaveAttribute('data-book-page', '2');
  await expect(viewer).toHaveAttribute('data-book-turning', '', { timeout: 3000 });
  box = await page.locator('.book-stage').boundingBox();
  if (!box) throw new Error('book stage has no bounding box');
  await page.mouse.click(box.x + box.width * 0.05, box.y + box.height * 0.5);
  await expect(viewer).toHaveAttribute('data-book-page', '1');
  await expect(viewer).toHaveAttribute('data-book-turning', '', { timeout: 3000 });
  await expect(page.locator('.book-count')).toHaveText(`第 2–3 页 / 共 ${PAGE_COUNT} 页`);

  // 到最后一跨页；下一页按钮禁用，再按右键不越界。
  for (let index = 1; index < LAST_SPREAD; index++) {
    await next.click();
    await expect(viewer).toHaveAttribute('data-book-turning', '', { timeout: 3000 });
  }
  await expect(viewer).toHaveAttribute('data-book-page', String(LAST_SPREAD));
  await expect(page.locator('.book-count')).toHaveText(`第 ${PAGE_COUNT - 1}–${PAGE_COUNT} 页 / 共 ${PAGE_COUNT} 页`);
  await expect(next).toBeDisabled();
  await expect(page.locator('.book-sheet')).toHaveCount(2);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  await expect(viewer).toHaveAttribute('data-book-page', String(LAST_SPREAD));
  await expect(page.locator('.book-count')).toHaveText(`第 ${PAGE_COUNT - 1}–${PAGE_COUNT} 页 / 共 ${PAGE_COUNT} 页`);

  // Esc 沿用弹窗关闭；再次打开时图册从第一跨页开始。
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#enter-walk')).toBeFocused();
  await page.getByRole('button', { name: '预览图册', exact: true }).click();
  await expect(dialog).toBeVisible();
  await expect(viewer).toHaveAttribute('data-book-page', '0');
  await expect(page.locator('.book-count')).toHaveText(`第 1–2 页 / 共 ${PAGE_COUNT} 页`);
});

test('book 图册：手机不横向溢出，减少动态时直接换页而不挂翻页层', async ({ page }) => {
  test.skip(process.env.EXPECT_PREVIEW === '0', '开发预览入口只在开发服务器提供');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/exhibition');
  await expect(page.locator('#enter-walk')).toBeEnabled({ timeout: 30000 });
  await page.getByRole('button', { name: '预览图册', exact: true }).click();
  const viewer = page.locator('.book-viewer');
  await expect(viewer).toHaveAttribute('data-book-page', '0');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const stage = await page.locator('.book-stage').boundingBox();
  const windowBox = await page.locator('.book-window').boundingBox();
  if (!stage || !windowBox) throw new Error('book stage has no bounding box');
  expect(stage.x).toBeGreaterThanOrEqual(0);
  expect(stage.x + stage.width).toBeLessThanOrEqual(390);
  expect(windowBox.x + windowBox.width).toBeLessThanOrEqual(stage.x + stage.width);

  await page.keyboard.press('ArrowRight');
  await expect(viewer).toHaveAttribute('data-book-page', '1');
  await expect(viewer).toHaveAttribute('data-book-turning', '');
  await expect(page.locator('.book-leaf')).toHaveCount(0);
  await expect(page.locator('.book-count')).toHaveText(`第 2–3 页 / 共 ${PAGE_COUNT} 页`);
  await expect(page.locator('.book-sheet')).toHaveCount(2);
});
