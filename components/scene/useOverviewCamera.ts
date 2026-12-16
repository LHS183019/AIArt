import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree, type RootState } from '@react-three/fiber';
import { MathUtils, OrthographicCamera, Quaternion, Vector3 } from 'three';
import { layout } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';

const OVERHEAD_HEIGHT = 32;
const NORTH = new Vector3(0, 0, -1);
const WORLD_UP = new Vector3(0, 1, 0);
const CENTER = new Vector3();
const SPRING_RATE = 3.8;

export default function useOverviewCamera(active: boolean, player: RootState['camera'], eyeDrop: RefObject<number>) {
  const size = useThree((state) => state.size);
  const get = useThree((state) => state.get);
  const set = useThree((state) => state.set);
  const amount = useRef(0);
  const velocity = useRef(0);
  const [cameras] = useState(() => {
    const overhead = new OrthographicCamera();
    overhead.position.set(0, OVERHEAD_HEIGHT, 0);
    overhead.up.copy(NORTH);
    overhead.lookAt(CENTER);
    const observer = Object.assign(new OrthographicCamera(), { manual: true });
    return { overhead, observer, localLook: new Quaternion(), groundAim: new Vector3(), aim: new Vector3() };
  });
  const reducedMotion = useRef(false);

  useLayoutEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { reducedMotion.current = preference.matches; };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  useLayoutEffect(() => {
    if (!size.width || !size.height) return;
    const aspect = size.width / size.height;
    const halfHeight = Math.max(layout.floorplanDepthMeters / 2, layout.floorplanWidthMeters / (2 * aspect)) * 1.12;
    const { overhead } = cameras;
    overhead.left = -halfHeight * aspect;
    overhead.right = halfHeight * aspect;
    overhead.bottom = -halfHeight;
    overhead.top = halfHeight;
    overhead.updateProjectionMatrix();
    if ('aspect' in player) {
      player.aspect = aspect;
      player.updateProjectionMatrix();
    }
  }, [cameras, player, size.height, size.width]);

  useLayoutEffect(() => {
    if (active) return;
    amount.current = 0;
    velocity.current = 0;
    if (get().camera !== player) set({ camera: player });
  }, [active, get, player, set]);

  useFrame((state, delta) => {
    const { isDebugMode, isPointerLocked, isPopupOpen, activeInstallationId } = useExhibitionStore.getState();
    if (activeInstallationId) {
      amount.current = 0;
      velocity.current = 0;
      return;
    }
    const target = Number(active && isDebugMode && isPointerLocked && !isPopupOpen);
    if (!active || reducedMotion.current || !isPointerLocked || isPopupOpen) {
      amount.current = target;
      velocity.current = 0;
    } else if (amount.current !== target || velocity.current !== 0) {
      // Critically damped motion preserves velocity when Tab is released mid-rise.
      const elapsed = Math.min(delta, 0.06);
      const offset = amount.current - target;
      const slope = velocity.current + SPRING_RATE * offset;
      const decay = Math.exp(-SPRING_RATE * elapsed);
      amount.current = target + (offset + slope * elapsed) * decay;
      velocity.current = (velocity.current - SPRING_RATE * slope * elapsed) * decay;
      if (Math.abs(amount.current - target) < 0.001 && Math.abs(velocity.current) < 0.008) {
        amount.current = target;
        velocity.current = 0;
      }
    }

    const progress = MathUtils.clamp(amount.current, 0, 1);
    if (progress === 0) {
      if (state.camera === cameras.observer) set({ camera: player });
      return;
    }

    const { overhead, observer, localLook, groundAim, aim } = cameras;
    const drift = MathUtils.smoothstep(progress, 0.26, 1);
    observer.position.lerpVectors(player.position, overhead.position, drift);
    observer.position.y = MathUtils.lerp(player.position.y - eyeDrop.current, overhead.position.y, progress);

    player.getWorldDirection(groundAim);
    groundAim.setY(0).normalize().multiplyScalar(3.2).add(player.position).setY(0);
    aim.lerpVectors(groundAim, CENTER, drift);
    const northAlignment = MathUtils.smoothstep(progress, 0.47, 0.95);
    if (northAlignment < 1) {
      observer.up.copy(WORLD_UP);
      observer.lookAt(aim);
      localLook.copy(observer.quaternion);
    }
    observer.up.copy(NORTH);
    observer.lookAt(aim);
    if (northAlignment < 1) observer.quaternion.slerp(localLook, 1 - northAlignment);
    observer.quaternion.slerp(player.quaternion, 1 - MathUtils.smoothstep(progress, 0.01, 0.45));

    // The homogeneous scale of a projection matrix does not change its image.
    // Normalize perspective W at the final floor distance before blending so the
    // framing converges continuously to the orthographic camera's exact bounds.
    const perspective = player.projectionMatrix.elements;
    const orthographic = overhead.projectionMatrix.elements;
    const projectionMix = MathUtils.smoothstep(progress, 0.35, 1);
    for (let index = 0; index < 16; index++) {
      observer.projectionMatrix.elements[index] = MathUtils.lerp(perspective[index] / OVERHEAD_HEIGHT, orthographic[index], projectionMix);
    }
    observer.projectionMatrixInverse.copy(observer.projectionMatrix).invert();
    observer.updateMatrixWorld();
    if (state.camera !== observer) set({ camera: observer });
  }, -3);

  return amount;
}
