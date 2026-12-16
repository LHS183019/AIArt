import { Vector2 } from 'three';
import { earthHeaven } from '@/data';
import type { Wall } from '@/types';

// Wall UV runs from start to end. The adjoining segment feathers through its midpoint.
export function muralCoverage(wall: Wall, first = 0, last = 1) {
  const mural = earthHeaven.wall;
  if (mural.segments.includes(wall.id)) return new Vector2(1, 1);
  const joinsLeft = ([x, z]: Wall['start']) => Math.hypot(x - mural.start[0], z - mural.start[1]) < 0.001;
  if (joinsLeft(wall.end)) return new Vector2(first, last);
  if (joinsLeft(wall.start)) return new Vector2(1 - first, 1 - last);
  return new Vector2(0, 0);
}

export const muralFadeGLSL = /* glsl */ `
  uniform vec2 coveredEnds;
  uniform float muralWallLight;
  float wallVisibility(float u) {
    float covered = smoothstep(.40, .60, mix(coveredEnds.x, coveredEnds.y, u));
    return mix(1., muralWallLight, covered);
  }
`;
