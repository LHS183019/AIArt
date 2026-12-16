import { MathUtils } from 'three';

// Fractions of the scroll reveal. The line arrives before the destination fades in.
const arrival = 0.5;
const ready = 0.75;

export function linkProgress(reveal: number) {
  return MathUtils.smoothstep(reveal, 0, arrival);
}

export function starPresence(index: number, reveal: Float32Array) {
  return index === 0 ? 1 : MathUtils.smoothstep(reveal[index - 1], arrival, ready);
}
