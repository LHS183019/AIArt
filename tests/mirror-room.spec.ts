import { expect, test } from '@playwright/test';
import { exhibits } from '../data';
import { mirrorRoom, inMirrorRoom } from '../components/scene/mirrorRoomLayout';
import { overviewRoute } from '../components/scene/overviewRoute';
import { walk } from '../components/scene/walls';
import type { Position2 } from '../types';

function point(number: number): Position2 {
  const exhibit = exhibits.find(item => item.id.startsWith('unit3-0' + number + '-'));
  if (!exhibit) throw new Error('Missing exhibit ' + number);
  const [x, , z] = exhibit.position;
  return [x, z];
}

test('第三单元绕行通道和 05 → 08 → 06 → 07 均能按地图走通', () => {
  for (const [from, to] of [[3, 4], [4, 5], [5, 8], [8, 6], [6, 7]]) {
    const start = point(from);
    const end = point(to);
    const path = overviewRoute(start, end);
    expect(path.at(-1)).toEqual(end);
    const player = { x: start[0], z: start[1] };
    for (const [x, z] of path) {
      expect(walk(player, x - player.x, z - player.z)).toBeUndefined();
      expect(player.x).toBeCloseTo(x, 3);
      expect(player.z).toBeCloseTo(z, 3);
    }
  }
});

test('08 光球在室内，南门可入、西门可出、北隔墙不可穿越', () => {
  const { entrance, exit, west, south, north } = mirrorRoom;
  expect(inMirrorRoom(...point(8))).toBe(true);
  const player = { x: entrance.x, z: south + 0.5 };
  expect(inMirrorRoom(player.x, player.z)).toBe(false);
  walk(player, 0, exit.z - player.z);
  expect(inMirrorRoom(player.x, player.z)).toBe(true);
  walk(player, west - 0.5 - player.x, 0);
  expect(player.x).toBeCloseTo(west - 0.5);
  expect(inMirrorRoom(player.x, player.z)).toBe(false);
  const blocked = { x: entrance.x, z: exit.z };
  walk(blocked, 0, north - 0.5 - blocked.z);
  expect(blocked.z).toBeGreaterThan(north);
});
