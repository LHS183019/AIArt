'use client';

import { Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { Vector3 } from 'three';
import { exhibits, layout } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';

const RADIUS = 0.3;

// Wall segments define both collisions and sight lines. Ignore intersections behind
// the ray or outside the finite wall and its height.
function nearestWallDistance(origin: Vector3, direction: Vector3): number {
  let nearest = Infinity;
  for (const wall of layout.walls) {
    const [ax, az] = wall.start;
    const sx = wall.end[0] - ax;
    const sz = wall.end[1] - az;
    const determinant = direction.x * sz - direction.z * sx;
    if (Math.abs(determinant) < 1e-9) continue;
    const dx = ax - origin.x;
    const dz = az - origin.z;
    const distance = (dx * sz - dz * sx) / determinant;
    const along = (dx * direction.z - dz * direction.x) / determinant;
    const y = origin.y + distance * direction.y;
    if (distance >= 0 && along >= 0 && along <= 1 && y >= 0 && y <= wall.height) nearest = Math.min(nearest, distance);
  }
  return nearest;
}

export default function Exhibits({ active = true }: { active?: boolean }) {
  const debug = useExhibitionStore((state) => state.isDebugMode);
  const select = (event: ThreeEvent<MouseEvent>, id: string) => {
    const state = useExhibitionStore.getState();
    const canvas = event.nativeEvent.target;
    if (!active || event.button !== 0 || !document.hasFocus() || document.hidden ||
        document.pointerLockElement !== canvas || !state.isPointerLocked || state.isPopupOpen || state.isDebugMode || state.exitPrompt) return;
    // R3F delivers intersections nearest first. Stop propagation even when a wall
    // blocks the nearest sphere, so no hidden exhibit behind it can be opened.
    event.stopPropagation();
    if (event.distance < nearestWallDistance(event.ray.origin, event.ray.direction)) state.openExhibit(id);
  };

  return <group name="exhibits">{exhibits.map((exhibit) => (
    <group key={exhibit.id} name={`exhibit-${exhibit.id}`} position={exhibit.position}>
      <mesh onClick={(event) => select(event, exhibit.id)}><sphereGeometry args={[RADIUS, 24, 16]} /><meshBasicMaterial color={[2.3, 2.3, 2.3]} toneMapped={false} /></mesh>
      {debug && <Html position={[0, 0.5, 0]} center style={{ color: 'white', whiteSpace: 'nowrap', pointerEvents: 'none', textShadow: '0 1px 4px black', fontSize: '12px' }}>
        <span data-exhibit-label={exhibit.id}>{exhibit.title}</span>
      </Html>}
    </group>
  ))}</group>;
}
