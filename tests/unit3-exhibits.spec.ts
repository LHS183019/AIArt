import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { getExhibit } from '../data';

const unit3 = [
  { id: 'unit3-01-pardes', title: '引子：四人进入 Pardes 与“容器的破碎”', display: 'popup', pages: 0, position: [12.481, 1.5, -0.871] },
  { id: 'unit3-02-abramelin', title: '阿布拉－梅林仪式与博莱斯金庄园的崩坏', display: 'book', pages: 9, position: [16.356, 1.5, -3.179] },
  { id: 'unit3-03-wain-cats', title: '韦恩分形猫：八张组画', display: 'book', pages: 8, position: [20.951, 1.5, -1.871] },
  { id: 'unit3-04-dee-mirror', title: '迪伊镜与《以诺克语手稿》', display: 'book', pages: 3, position: [20.998, 1.5, 3.259] },
  { id: 'unit3-05-voynich', title: '伏尼契手稿（Voynich Manuscript）', display: 'book', pages: 2, position: [19.599, 1.5, 5.46] },
] as const;

test('第三单元前五件展品已按布局图落位，四件使用 book 多页图册', () => {
  for (const record of unit3) {
    const exhibit = getExhibit(record.id);
    expect(exhibit).toBeDefined();
    if (!exhibit) continue;
    expect(exhibit.title).toBe(record.title);
    expect(exhibit.display).toBe(record.display);
    expect(exhibit.position).toEqual(record.position);
    expect(exhibit.type).toBe('image');
    if (exhibit.display === 'book') {
      expect(exhibit.content.pages.length).toBe(record.pages);
      expect(exhibit.content.pages.every((page) => page.alt && page.caption)).toBe(true);
    }
  }
});

test('第三单元展品的每个图片 URL 都有实际静态文件', () => {
  const publicRoot = join(process.cwd(), 'public');
  const assertExists = (url: string) => {
    const file = join(publicRoot, url.replace(/^\//, ''));
    expect(existsSync(file), `missing public file: ${url}`).toBe(true);
  };
  for (const record of unit3) {
    const exhibit = getExhibit(record.id);
    if (!exhibit) continue;
    if (exhibit.display === 'book') {
      for (const page of exhibit.content.pages) assertExists(page.url);
    } else {
      assertExists(exhibit.content.url);
    }
  }
});

test('韦恩分形猫使用 AIArt 文档附件裁出的 8 张图，并按行优先顺序排列', () => {
  const exhibit = getExhibit('unit3-03-wain-cats');
  if (!exhibit || exhibit.display !== 'book') throw new Error('unit3-03-wain-cats must be a book');
  expect(exhibit.content.pages.map((page) => page.url.split('/').pop())).toEqual([
    '01.jpg', '02.jpg', '03.jpg', '04.jpg', '05.jpg', '06.jpg', '07.jpg', '08.jpg',
  ]);
  expect(exhibit.content.pages.map((page) => page.caption)).toEqual([
    '第一行第 1 张', '第一行第 2 张', '第一行第 3 张', '第一行第 4 张',
    '第二行第 1 张', '第二行第 2 张', '第二行第 3 张', '第二行第 4 张',
  ]);
});
