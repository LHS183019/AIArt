import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree, type RootState, type ThreeEvent } from '@react-three/fiber';
import { useReducedMotion } from 'framer-motion';
import { Euler, MathUtils, PerspectiveCamera, Quaternion, Vector3, type Group, type Mesh, type MeshBasicMaterial, type PlaneGeometry } from 'three';
import { getExhibit } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import AtelierMachine from './AtelierMachine';

const CENTER = new Vector3(0, 1.57, 0.04);
const EXIT_ANCHOR = new Vector3(1.08, 3.15, 0.14);
const UP = new Vector3(0, 1, 0);
const RIGHT = new Vector3(1, 0, 0);
const FRONT_PITCH = MathUtils.degToRad(-10);
const BACKWARD = new Vector3(0, 0, 1).applyAxisAngle(RIGHT, FRONT_PITCH);
const FRAME_UP = UP.clone().applyAxisAngle(RIGHT, FRONT_PITCH);
// Fit the housing, globe, full lever stroke, and an extended card independently.
const BOUNDS = [
  [-0.57, 0, -0.47, 0.60, 2.28, 0.48],
  [-0.47, 2.19, -0.47, 0.47, 3.13, 0.47],
  [0.62, 1.39, 0.02, 1.42, 2.21, 0.18],
  [-0.24, 0.58, 0.46, 0.24, 0.70, 0.84],
] as const;
const CAMERA_FOV = 64;
const ENVIRONMENT_END = 0.46;
const MAX_YAW = Math.PI / 4;
const MAX_PITCH = Math.PI / 9;

function framingDistance(aspect: number, corner: Vector3) {
  const halfFov = Math.tan(MathUtils.degToRad(CAMERA_FOV) / 2);
  let distance = 0;
  for (const [minX, minY, minZ, maxX, maxY, maxZ] of BOUNDS) {
    for (const x of [minX, maxX]) {
      for (const y of [minY, maxY]) {
        for (const z of [minZ, maxZ]) {
          corner.set(x, y, z).sub(CENTER);
          const fitY = Math.abs(corner.dot(FRAME_UP)) / (halfFov * 0.88);
          const fitX = Math.abs(corner.x) / (halfFov * aspect * 0.87);
          distance = Math.max(distance, corner.dot(BACKWARD) + Math.max(fitX, fitY));
        }
      }
    }
  }
  return distance;
}

function pointerTurn(offset: number) {
  const position = MathUtils.clamp(offset, -1, 1);
  // Small turns around the controls, with the full sweep available at the edges.
  return position * (0.24 + 0.76 * position ** 4);
}

export default function Installation({ active, player, environment, installationOrb }: {
  active: boolean; player: RootState['camera']; environment: RefObject<number>; installationOrb: RefObject<number>;
}) {
  const id = useExhibitionStore((state) => state.activeInstallationId);
  const phase = useExhibitionStore((state) => state.installationPhase);
  const exhibit = id ? getExhibit(id) : undefined;
  const reducedMotion = useReducedMotion();
  const get = useThree((state) => state.get);
  const canvas = useThree((state) => state.gl.domElement);
  const machine = useRef<Group>(null);
  const veil = useRef<Mesh<PlaneGeometry, MeshBasicMaterial>>(null);
  const progress = useRef(0);
  const orbReturn = useRef(0);
  const session = useRef<string | null>(null);
  const partDragging = useRef(false);
  const touchLook = useRef<{ id: number; x: number; y: number } | null>(null);
  const angles = useRef({ yaw: 0, pitch: 0 });
  const [rig] = useState(() => ({
    camera: new PerspectiveCamera(CAMERA_FOV, 1, 0.04, 100),
    from: new Vector3(), rotation: new Quaternion(), originalLook: new Euler(0, 0, 0, 'YXZ'),
    look: new Euler(0, 0, 0, 'YXZ'),
    corner: new Vector3(), offset: new Vector3(), anchor: new Vector3(),
  }));

  const onPartDrag = useCallback((dragging: boolean) => { partDragging.current = dragging; }, []);

  useEffect(() => {
    if (!active || phase !== 'operating') return;
    const lookWithMouse = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.buttons || partDragging.current || touchLook.current ||
        useExhibitionStore.getState().isWalletOpen || document.pointerLockElement || !document.hasFocus()) return;
      const { left, top, width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const x = (event.clientX - left) / width * 2 - 1;
      const y = 1 - (event.clientY - top) / height * 2;
      angles.current.yaw = -MAX_YAW * pointerTurn(x);
      angles.current.pitch = MAX_PITCH * pointerTurn(y);
    };
    canvas.addEventListener('pointermove', lookWithMouse);
    return () => canvas.removeEventListener('pointermove', lookWithMouse);
  }, [active, canvas, phase]);

  useLayoutEffect(() => {
    if (active) return;
    environment.current = 1;
    installationOrb.current = 1;
    progress.current = 0;
    orbReturn.current = 0;
    session.current = null;
    const state = get();
    if (state.camera === rig.camera) state.set({ camera: player });
  }, [active, environment, get, installationOrb, player, rig]);

  useFrame((state, delta) => {
    const store = useExhibitionStore.getState();
    const current = store.activeInstallationId && getExhibit(store.activeInstallationId);
    if (!active || !current) {
      environment.current = 1;
      installationOrb.current = 1;
      progress.current = 0;
      orbReturn.current = 0;
      session.current = null;
      if (state.camera === rig.camera) state.set({ camera: player });
      return;
    }
    if (store.isWalletOpen) {
      touchLook.current = null;
      partDragging.current = false;
      return;
    }

    if (session.current !== current.id) {
      session.current = current.id;
      rig.from.copy(player.position);
      rig.rotation.copy(player.quaternion);
      rig.originalLook.setFromQuaternion(rig.rotation);
      angles.current = { yaw: 0, pitch: 0 };
      touchLook.current = null;
      partDragging.current = false;
    }

    const leaving = store.installationPhase === 'leaving';
    const step = Math.min(delta, 0.055);
    const change = step / (leaving ? 0.82 : 0.86);
    progress.current = reducedMotion ? Number(!leaving) : MathUtils.clamp(progress.current + (leaving ? -change : change), 0, 1);
    const amount = progress.current;
    if (leaving && amount === 0) {
      orbReturn.current = reducedMotion ? 1 : Math.min(1, orbReturn.current + step / 0.34);
    }
    environment.current = 1 - MathUtils.smoothstep(amount, 0, ENVIRONMENT_END);
    installationOrb.current = leaving ? MathUtils.smoothstep(orbReturn.current, 0, 1) : 1;
    const machineAlpha = MathUtils.smoothstep(amount, ENVIRONMENT_END, 1);

    if (leaving && orbReturn.current === 1) {
      player.position.copy(rig.from);
      player.quaternion.copy(rig.rotation);
      player.updateMatrixWorld();
      state.set({ camera: player });
      store.exitInstallation();
      if (!document.pointerLockElement) {
        requestAnimationFrame(() => document.getElementById('enter-walk')?.focus({ preventScroll: true }));
      }
      return;
    }

    const aspect = Math.max(state.size.width / Math.max(state.size.height, 1), 0.1);
    const machineYaw = rig.originalLook.y;
    const model = machine.current;
    if (model) {
      // Set the machine directly ahead and below the saved eye position.
      const distance = framingDistance(aspect, rig.corner);
      rig.offset.copy(BACKWARD).multiplyScalar(-distance).sub(CENTER).applyAxisAngle(UP, machineYaw);
      model.position.copy(rig.from).add(rig.offset);
      model.rotation.y = machineYaw;
      model.visible = machineAlpha > 0;
    }

    rig.camera.position.copy(rig.from);
    if (machineAlpha > 0) {
      rig.camera.quaternion.setFromEuler(rig.look.set(FRONT_PITCH + angles.current.pitch, machineYaw + angles.current.yaw, 0));
    } else rig.camera.quaternion.copy(rig.rotation);
    if (rig.camera.aspect !== aspect) {
      rig.camera.aspect = aspect;
      rig.camera.updateProjectionMatrix();
    }
    rig.camera.updateMatrixWorld();
    if (veil.current) {
      veil.current.visible = machineAlpha > 0 && machineAlpha < 1;
      veil.current.position.copy(rig.camera.position).add(rig.offset.set(0, 0, -0.15).applyQuaternion(rig.camera.quaternion));
      veil.current.quaternion.copy(rig.camera.quaternion);
      veil.current.scale.set(aspect, 1, 1);
      veil.current.material.opacity = 1 - machineAlpha;
    }
    if (model && store.installationPhase === 'operating') {
      const button = document.getElementById('installation-exit');
      if (button) {
        const point = model.localToWorld(rig.anchor.copy(EXIT_ANCHOR)).project(rig.camera);
        button.style.left = `${MathUtils.clamp((point.x + 1) * state.size.width / 2, 28, state.size.width - 28)}px`;
        button.style.top = `${MathUtils.clamp((1 - point.y) * state.size.height / 2, 28, state.size.height - 28)}px`;
      }
    }
    if (state.camera !== rig.camera) state.set({ camera: rig.camera });
    if (amount === 1 && store.installationPhase === 'entering') store.setInstallationPhase('operating');
  }, -2.5);

  const interactive = phase === 'operating';
  const startTouchLook = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive || event.pointerType !== 'touch' || partDragging.current || touchLook.current) return;
    event.stopPropagation();
    (event.target as Element).setPointerCapture(event.pointerId);
    touchLook.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const moveTouchLook = (event: ThreeEvent<PointerEvent>) => {
    const gesture = touchLook.current;
    if (!interactive || !gesture || gesture.id !== event.pointerId || partDragging.current) return;
    event.stopPropagation();
    angles.current.yaw = MathUtils.clamp(angles.current.yaw - (event.clientX - gesture.x) * 0.006, -MAX_YAW, MAX_YAW);
    angles.current.pitch = MathUtils.clamp(angles.current.pitch + (event.clientY - gesture.y) * 0.004, -MAX_PITCH, MAX_PITCH);
    gesture.x = event.clientX;
    gesture.y = event.clientY;
  };
  const endTouchLook = (event: ThreeEvent<PointerEvent>) => {
    if (touchLook.current?.id !== event.pointerId) return;
    touchLook.current = null;
    (event.target as Element).releasePointerCapture(event.pointerId);
  };

  if (!active || exhibit?.display !== 'scene') return null;
  return (
    <>
    <group ref={machine} name="atelier-installation" visible={false}>
      <ambientLight intensity={1.32} />
      <directionalLight position={[-3, 5, 4]} intensity={2.2} />
      <AtelierMachine interactive={interactive} onDragChange={onPartDrag} />
      <mesh position-z={-0.9} onPointerDown={startTouchLook} onPointerMove={moveTouchLook}
        onPointerUp={endTouchLook} onPointerCancel={endTouchLook}>
        <planeGeometry args={[80, 80]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
    </group>
    <mesh ref={veil} name="atelier-transition-veil" visible={false} renderOrder={1000} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color="#000" transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </mesh>
    </>
  );
}
