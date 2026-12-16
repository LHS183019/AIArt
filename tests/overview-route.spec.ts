import { expect, test } from '@playwright/test';
import { exhibits, layout } from '../data';
import { overviewRoute } from '../components/scene/overviewRoute';
import { exitWalls, walk, walls } from '../components/scene/walls';
import type { Position2 } from '../types';

test('地图为所有展品和出口提供可实际行走的路线', () => {
  const [x, , z] = layout.spawnPosition;
  const targets: Position2[] = exhibits.map(({ position: [x, , z] }) => [x, z]);
  for (const { position: [x, z] } of layout.exits) targets.push([x, z - 0.45]);
  for (const destination of targets) {
    const path = overviewRoute([x, z], destination);
    expect(path.at(-1), String(destination)).toEqual(destination);
    const player = { x, z };
    for (const [u, v] of path) {
      expect(walk(player, u - player.x, v - player.z)).toBeUndefined();
      expect(player.x).toBeCloseTo(u, 3);
      expect(player.z).toBeCloseTo(v, 3);
    }
  }
});

test('出口光面两侧贴合墙端，走近触发离馆', () => {
  for (const exit of exitWalls) {
    for (const [x, z] of [exit.start, exit.end]) {
      expect(walls.some(w => w.height === exit.height && [w.start, w.end].some(
        ([u, v]) => Math.hypot(x - u, z - v) < 0.001,
      ))).toBe(true);
    }
    const [x, z] = exit.exit.position;
    expect(walk({ x, z: z - 1 }, 0, 1)?.id).toBe(exit.id);
  }
});
