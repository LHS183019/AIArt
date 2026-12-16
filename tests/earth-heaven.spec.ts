import { expect, test } from '@playwright/test';
import { earthHeaven } from '../data';
import { linkProgress, starPresence } from '../components/scene/trailTiming';

test('地户·天门只在连线抵达后渐显下一颗星', () => {
  const reveal = new Float32Array(earthHeaven.stars.length);
  expect(starPresence(0, reveal)).toBe(1);
  for (let i = 1; i < reveal.length; i++) {
    let previous = 0;
    let sawFade = false;
    for (let frame = 0; frame <= 100; frame++) {
      reveal[i - 1] = frame / 100;
      const opacity = starPresence(i, reveal);
      if (linkProgress(reveal[i - 1]) < 1) expect(opacity).toBe(0);
      if (opacity > 0 && opacity < 1) sawFade = true;
      expect(opacity).toBeGreaterThanOrEqual(previous);
      previous = opacity;
    }
    expect(sawFade).toBe(true);
    expect(previous).toBe(1);
  }
});
