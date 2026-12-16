import { layout } from '@/data';
import type { Position2 } from '@/types';
import { distanceAlongWall, exitWalls, PLAYER_RADIUS, walls } from './walls';

const step = 0.15;
const cols = Math.ceil(layout.floorplanWidthMeters / step) + 1;
const rows = Math.ceil(layout.floorplanDepthMeters / step) + 1;
const x0 = -layout.floorplanWidthMeters / 2;
const z0 = -layout.floorplanDepthMeters / 2;
const cell = (x: number, z: number) => Math.round((z - z0) / step) * cols + Math.round((x - x0) / step);
const position = (i: number): Position2 => [x0 + i % cols * step, z0 + Math.floor(i / cols) * step];

// Build once, only when a visitor asks for a route. Reserve clearance for the
// player's body and the diagonal from a cell centre to its corner.
function makeGrid() {
  const grid = new Uint8Array(cols * rows);
  const clearance = PLAYER_RADIUS + step / Math.SQRT2;
  for (const wall of [...walls, ...exitWalls]) {
    const [ax, az] = wall.start;
    const [bx, bz] = wall.end;
    const left = Math.max(0, Math.floor((Math.min(ax, bx) - clearance - x0) / step));
    const right = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + clearance - x0) / step));
    const top = Math.max(0, Math.floor((Math.min(az, bz) - clearance - z0) / step));
    const bottom = Math.min(rows - 1, Math.ceil((Math.max(az, bz) + clearance - z0) / step));
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const i = row * cols + col;
        const [x, z] = position(i);
        const along = distanceAlongWall(x, z, wall);
        if (Math.hypot(x - ax - along * wall.tangentX, z - az - along * wall.tangentZ) < clearance) grid[i] = 1;
      }
    }
  }
  return grid;
}

let blocked: Uint8Array | undefined;

export function overviewRoute(from: Position2, to: Position2): Position2[] {
  const grid = blocked ??= makeGrid();
  // A player against a wall or a destination right on the threshold can
  // occupy the clearance band. Join it to the closest interior cell.
  function snap(point: Position2) {
    const center = cell(...point);
    let best = -1;
    let nearest = 0.5;
    for (let dz = -3; dz <= 3; dz++) {
      for (let dx = -3; dx <= 3; dx++) {
        const i = center + dz * cols + dx;
        if (grid[i] !== 0) continue;
        const [x, z] = position(i);
        const distance = Math.hypot(x - point[0], z - point[1]);
        if (distance < nearest) { best = i; nearest = distance; }
      }
    }
    return best;
  }

  const start = snap(from);
  const goal = snap(to);
  if (start < 0 || goal < 0) return [];
  const previous = new Int32Array(grid.length).fill(-1);
  const queue = new Int32Array(grid.length);
  queue[0] = previous[start] = start;
  const offsets = [-1, 1, -cols, cols];
  let tail = 1;
  for (let head = 0; head < tail && previous[goal] < 0; head++) {
    const i = queue[head];
    for (const offset of offsets) {
      const next = i + offset;
      if (grid[next] !== 0 || previous[next] !== -1 || Math.abs(next % cols - i % cols) > 1) continue;
      previous[next] = i;
      queue[tail++] = next;
    }
  }
  if (previous[goal] < 0) return [];

  // Remove stair steps only where the whole shortcut stays clear of walls.
  function clear([x, z]: Position2, [u, v]: Position2) {
    const count = Math.ceil(Math.hypot(u - x, v - z) / (step / 3));
    for (let j = 1; j < count; j++) {
      if (grid[cell(x + (u - x) * j / count, z + (v - z) * j / count)]) return false;
    }
    return true;
  }
  const route: Position2[] = [from, position(start)];
  for (let i = start; i !== goal;) {
    let next = goal;
    while (previous[next] !== i && !clear(position(i), position(next))) next = previous[next];
    route.push(position(next));
    i = next;
  }
  route.push(to);
  return route;
}
