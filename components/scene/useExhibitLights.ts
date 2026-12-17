import { useEffect, useRef, useState, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Camera } from 'three';
import { earthHeaven, exhibits } from '@/data';
import { useEarthHeaven } from '@/stores/useEarthHeaven';
import { useWallProjection } from '@/stores/useWallProjection';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { inMirrorRoom, mirrorRoom } from './mirrorRoomLayout';
import { nearestWallDistance } from './walls';

const REVEAL_DISTANCE = 10;
export const MAX_FLOAT_OFFSET = 0.09;

function phaseForId(id: string) {
  let seed = 0;
  for (const letter of id) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  return (seed % 8191) / 8191 * Math.PI * 2;
}

export default function useExhibitLights(player: Camera, overview: RefObject<number>, environment: RefObject<number>, installationOrb: RefObject<number>) {
  const [lights] = useState(() => exhibits.map((exhibit) => ({
    exhibit,
    phase: phaseForId(exhibit.id),
    position: new Vector3(...exhibit.position),
    visibility: 0,
    proximity: 0,
    brightness: 1,
    popupFade: 1,
    projecting: false,
    installationFade: 1,
  })));
  const direction = useRef(new Vector3());
  const time = useRef(0);
  const reducedMotion = useRef(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { reducedMotion.current = preference.matches; };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    time.current += step;
    const motion = reducedMotion.current || overview.current > 0 ? 0 : 1;
    const mapVisibility = MathUtils.smoothstep(overview.current, 0.16, 0.8);
    const { activeExhibitId, closingExhibitId, activeInstallationId } = useExhibitionStore.getState();
    const walkthroughId = useEarthHeaven.getState().active ? earthHeaven.exhibit.id : null;
    for (const light of lights) {
      const [x, y, z] = light.exhibit.position;
      const t = time.current;
      const phase = light.phase;
      light.position.set(
        x + motion * (0.035 * Math.sin(t * 0.66 + phase) + 0.012 * Math.sin(t * 1.01 + phase * 2)),
        y + motion * 0.055 * Math.sin(t * 0.88 + phase * 1.3),
        z + motion * 0.044 * Math.sin(t * 0.59 + phase * 1.9),
      );
      light.brightness = 1 + motion * (0.27 * Math.sin(t * 1.15 + phase) + 0.10 * Math.sin(t * 2.07 + phase * 2));

      const isPresenting = light.exhibit.id === activeExhibitId || light.exhibit.id === closingExhibitId || light.exhibit.id === walkthroughId;
      light.projecting = light.exhibit.id === useWallProjection.getState().playback?.exhibit.id;
      const targetFade = isPresenting || light.projecting ? 0 : 1;
      light.popupFade = motion && Math.abs(light.popupFade - targetFade) > 0.005
        ? MathUtils.damp(light.popupFade, targetFade, 5.5, step)
        : targetFade;
      light.installationFade = activeInstallationId === light.exhibit.id ? installationOrb.current : 1;

      const toLight = direction.current.subVectors(light.position, player.position);
      const distance = toLight.length();
      light.proximity = 1 - MathUtils.smoothstep(distance, 0.85, REVEAL_DISTANCE);
      const accessible = light.exhibit.id !== mirrorRoom.id || inMirrorRoom(player.position.x, player.position.z);
      const visible = accessible && light.proximity > 0 && (distance === 0 ||
        distance < nearestWallDistance(player.position, toLight.divideScalar(distance)));
      light.visibility = Math.max(visible ? light.proximity : 0, mapVisibility) * light.popupFade * light.installationFade * environment.current;
    }
  }, -1);

  return lights;
}

export type ExhibitLight = ReturnType<typeof useExhibitLights>[number];
