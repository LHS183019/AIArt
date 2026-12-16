import { layout } from '@/data';
import type { ExhibitionExit, Wall } from '@/types';
import type { Vector3 } from 'three';

function measureWall(wall: Wall) {
  const dx = wall.end[0] - wall.start[0];
  const dz = wall.end[1] - wall.start[1];
  const length = Math.hypot(dx, dz);
  return { ...wall, length, tangentX: dx / length, tangentZ: dz / length };
}

type WallSegment = ReturnType<typeof measureWall>;
export const walls = layout.walls.map(measureWall);
export const exitWalls = layout.exits.map((exit) => {
  const [x, z] = exit.position;
  return {
    ...measureWall({ id: exit.id, start: [x - exit.width / 2, z], end: [x + exit.width / 2, z], height: exit.height }),
    exit,
  };
});
const collisionWalls: (WallSegment & { exit?: ExhibitionExit })[] = [...walls, ...exitWalls];

export function distanceAlongWall(x: number, z: number, wall: WallSegment) {
  const along = (x - wall.start[0]) * wall.tangentX + (z - wall.start[1]) * wall.tangentZ;
  return Math.max(0, Math.min(wall.length, along));
}

export function nearestWallDistance(origin: Vector3, direction: Vector3): number {
  let nearest = Infinity;
  for (const wall of collisionWalls) {
    const [ax, az] = wall.start;
    const determinant = direction.x * wall.tangentZ - direction.z * wall.tangentX;
    if (Math.abs(determinant) < 1e-9) continue;
    const dx = ax - origin.x;
    const dz = az - origin.z;
    const distance = (dx * wall.tangentZ - dz * wall.tangentX) / determinant;
    if (distance < 0 || distance >= nearest) continue;
    const along = (dx * direction.z - dz * direction.x) / determinant;
    const y = origin.y + distance * direction.y;
    if (along >= 0 && along <= wall.length && y >= 0 && y <= wall.height) nearest = distance;
  }
  return nearest;
}

export const PLAYER_RADIUS = 0.24;
const CONTACT_EPSILON = 0.0001;

export function walk(position: { x: number; z: number }, dx: number, dz: number): ExhibitionExit | undefined {
  // Substeps shorter than the radius keep even long frames from tunnelling through a wall.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (PLAYER_RADIUS / 2)));
  for (let step = 0; step < steps; step++) {
    let x = position.x + dx / steps;
    let z = position.z + dz / steps;
    let touchedExit: ExhibitionExit | undefined;

    // Resolve the circle against segment capsules, including the rounded ends at door jambs.
    // Projecting out along contact normals preserves movement along the wall.
    for (let pass = 0; pass < 4; pass++) {
      let touching = false;
      for (const wall of collisionWalls) {
        const along = distanceAlongWall(x, z, wall);
        const offsetX = x - (wall.start[0] + along * wall.tangentX);
        const offsetZ = z - (wall.start[1] + along * wall.tangentZ);
        const distance = Math.hypot(offsetX, offsetZ);
        if (distance >= PLAYER_RADIUS) continue;
        if (wall.exit) touchedExit = wall.exit;
        if (distance < CONTACT_EPSILON) return touchedExit;

        const push = (PLAYER_RADIUS + CONTACT_EPSILON - distance) / distance;
        x += offsetX * push;
        z += offsetZ * push;
        touching = true;
      }
      if (!touching) {
        position.x = x;
        position.z = z;
        break;
      }
    }
    if (touchedExit) return touchedExit;
  }
}

export function getEntranceHeading() {
  const firstJamb = (walls.find((wall) => wall.id === 'wall-054-upper') ?? walls.find((wall) => wall.id === 'wall-054'))?.end;
  const secondJamb = walls.find((wall) => wall.id === 'wall-054b')?.start;
  if (!firstJamb || !secondJamb) return 0;

  const [x, , z] = layout.spawnPosition;
  const gateX = (firstJamb[0] + secondJamb[0]) / 2;
  const gateZ = (firstJamb[1] + secondJamb[1]) / 2;
  return Math.atan2(x - gateX, z - gateZ);
}
