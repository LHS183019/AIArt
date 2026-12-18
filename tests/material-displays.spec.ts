import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { exhibits } from '../data';
import { displayModels } from '../types';

test('物质想象展位都有本地图版，新增实物图附来源', () => {
  const stands = exhibits.filter(e => e.furnishing);
  expect(stands.map(e => e.furnishing?.model).sort()).toEqual([...displayModels].sort());
  for (const e of stands) {
    expect(e.type).toBe('image');
    expect(e.content.description).not.toMatch(/预留|待补|占位/);
    const images = e.display === 'book' ? e.content.pages : [e.content];
    for (const image of images) {
      expect(image.url).not.toContain('placeholder');
      const file = readFileSync(join('public', image.url));
      expect(file.length).toBeGreaterThan(0);
      if (image.url.endsWith('.jpg')) {
        expect(file.readUInt16BE()).toBe(0xffd8);
        const sources = 'sources' in image ? image.sources : e.sources;
        expect(sources?.length).toBeGreaterThan(0);
      }
    }
  }
});
