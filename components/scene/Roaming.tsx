import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { PointerLockControls } from '@react-three/drei';
import { useFrame, useThree, type EventManager, type RootState } from '@react-three/fiber';
import { useReducedMotion } from 'framer-motion';
import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { layout } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { getEntranceHeading, walk } from './walls';

const MOVEMENT_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
const WALK_METERS_PER_SECOND = 2.8;
const EXIT_RETREAT_METERS = 2;
const STRIDE_LENGTH = 3.1;
const MOUSE_SPEED = 1;

export const computePointer: NonNullable<EventManager<HTMLElement>['compute']> = (event, state) => {
  if (document.pointerLockElement === state.gl.domElement) state.pointer.set(0, 0);
  else state.pointer.set(event.offsetX / state.size.width * 2 - 1, -(event.offsetY / state.size.height) * 2 + 1);
  state.raycaster.setFromCamera(state.pointer, state.camera);
};

export default function Roaming({ active, camera, overview, installationDragging }: {
  active: boolean;
  camera: RootState['camera'];
  overview: RefObject<number>;
  installationDragging: RefObject<boolean>;
}) {
  const controls = useRef<React.ComponentRef<typeof PointerLockControls>>(null);
  const keys = useRef(new Set<string>());
  const forward = useRef(new Vector3());
  const exitScreenPoint = useRef(new Vector3());
  const canvas = useThree((state) => state.gl.domElement);
  const getScene = useThree((state) => state.get);
  const setEvents = useThree((state) => state.setEvents);
  const reducedMotion = useReducedMotion();
  const [walkView] = useState(() => Object.assign(camera.clone(), { manual: true }));
  const gait = useRef({ phase: 0, amount: 0, lean: 0 });
  const turn = useRef(new Euler());
  const tilt = useRef(new Quaternion());
  const inputEnabled = useRef<boolean | null>(null);
  const releasePointer = useCallback(() => {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }, [canvas]);
  const clearInput = useCallback(() => {
    keys.current.clear();
    const store = useExhibitionStore.getState();
    if (store.isDebugMode) store.setDebugMode(false);
  }, []);
  const pause = useCallback(() => {
    clearInput();
    releasePointer();
  }, [clearInput, releasePointer]);
  const requestPointer = useCallback(() => {
    const { isDebugMode, isPopupOpen, isWalletOpen, isWalletClosing, activeInstallationId, installationPhase } = useExhibitionStore.getState();
    if (!active || !controls.current || document.pointerLockElement || !document.hasFocus() || document.hidden ||
      isDebugMode || isPopupOpen || (isWalletOpen && !isWalletClosing) ||
      (activeInstallationId && installationPhase !== 'leaving') || typeof canvas.requestPointerLock !== 'function') {
      useExhibitionStore.getState().setResumingWalk(false);
      return;
    }

    // Request within the user's click. Drei handles orientation and native lock events.
    try {
      canvas.requestPointerLock()?.catch(() => { clearInput(); useExhibitionStore.getState().setResumingWalk(false); });
    } catch {
      clearInput();
      useExhibitionStore.getState().setResumingWalk(false);
    }
  }, [active, canvas, clearInput]);
  const syncInteraction = useCallback(() => {
    const { isDebugMode, isPointerLocked, isPopupOpen, isWalletOpen, closingExhibitId, exitPrompt,
      activeInstallationId, installationPhase } = useExhibitionStore.getState();
    const locked = isPointerLocked && document.pointerLockElement === canvas;
    const focused = active && document.hasFocus() && !document.hidden && !isWalletOpen && !isPopupOpen;
    const walking = focused && locked && !isDebugMode && !closingExhibitId && !exitPrompt && !activeInstallationId && overview.current <= 0;
    const operating = focused && installationPhase === 'operating';
    inputEnabled.current = walking;
    if (controls.current) {
      controls.current.camera = operating ? getScene().camera : camera;
      controls.current.pointerSpeed = walking || (operating && locked && !installationDragging.current) ? MOUSE_SPEED : 0;
    }
    const enabled = walking || operating;
    if (getScene().events.enabled !== enabled) setEvents({ enabled });
  }, [active, camera, canvas, getScene, installationDragging, overview, setEvents]);

  useEffect(() => {
    if (!active) {
      // A lock request made just before navigation can finish after the route hides.
      releasePointer();
      document.addEventListener('pointerlockchange', releasePointer);
      return () => document.removeEventListener('pointerlockchange', releasePointer);
    }
    const moveKeys = keys.current;
    const { getState, subscribe } = useExhibitionStore;
    const hasSceneFocus = () => {
      const state = getState();
      return document.hasFocus() && !document.hidden && !state.isPopupOpen && (!state.isWalletOpen || state.isWalletClosing);
    };
    const syncPointer = () => {
      const locked = document.pointerLockElement === canvas;
      const before = getState();
      if (!locked || !hasSceneFocus()) pause();
      getState().setPointerLocked(locked);
      if (!locked && before.isPointerLocked && before.activeInstallationId) before.setInstallationPhase('leaving');
    };
    const onKeyDown = (event: KeyboardEvent) => {
      // A modal wallet owns Escape and normal DOM keyboard navigation.
      if (getState().isWalletOpen) return;
      if (getState().activeInstallationId) {
        if (event.code === 'Escape') {
          event.preventDefault();
          getState().setInstallationPhase('leaving');
        }
        return;
      }
      if (document.pointerLockElement !== canvas || !hasSceneFocus() || getState().closingExhibitId || getState().exitPrompt) return;
      if (event.code === 'Escape') {
        event.preventDefault();
        pause();
      } else if (event.code === 'Tab') {
        event.preventDefault();
        if (!event.repeat) {
          moveKeys.clear();
          getState().setDebugMode(true);
        }
      } else if (MOVEMENT_KEYS.has(event.code) && !getState().isDebugMode && overview.current <= 0) {
        event.preventDefault();
        if (!event.repeat) moveKeys.add(event.code);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      moveKeys.delete(event.code);
      if (event.code === 'Tab' && getState().isDebugMode) {
        event.preventDefault();
        getState().setDebugMode(false);
      }
    };
    const onVisibility = () => { if (document.hidden) pause(); };
    const unbindWalk = getState().registerWalkRequest(() => {
      if (!getState().exitPrompt) requestPointer();
    });
    const unsubscribe = subscribe((state, previous) => {
      if ((state.isPopupOpen && !previous.isPopupOpen) || (state.isWalletOpen && !previous.isWalletOpen) ||
        (state.exitPrompt && !previous.exitPrompt)) pause();
      if (state.activeInstallationId && !previous.activeInstallationId) clearInput();
      syncInteraction();
    });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', pause);
    // A part grabbed in this event batch freezes look before Drei handles mousemove.
    document.addEventListener('mousemove', syncInteraction, true);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('pointerlockchange', syncPointer);
    // Drei centers all rays when connected, including unlocked touch input.
    setEvents({ compute: computePointer });
    syncPointer();
    syncInteraction();
    return () => {
      unbindWalk();
      unsubscribe();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', pause);
      document.removeEventListener('mousemove', syncInteraction, true);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('pointerlockchange', syncPointer);
      pause();
      getState().setResumingWalk(false);
      inputEnabled.current = null;
      setEvents({ enabled: false });
    };
  }, [active, canvas, overview, pause, releasePointer, requestPointer, setEvents, syncInteraction]);

  useFrame((_, delta) => {
    syncInteraction();
    if (!active || overview.current > 0 || useExhibitionStore.getState().activeInstallationId) {
      gait.current.amount = 0;
      gait.current.lean = 0;
      gait.current.phase = 0;
      return;
    }

    const elapsed = Math.min(delta, 0.05);
    const { x, z } = camera.position;
    const direction = camera.getWorldDirection(forward.current).setY(0).normalize();
    const stride = WALK_METERS_PER_SECOND * elapsed;
    let exit;
    if (inputEnabled.current) {
      const forwardInput = Number(keys.current.has('KeyW')) - Number(keys.current.has('KeyS'));
      const rightInput = Number(keys.current.has('KeyD')) - Number(keys.current.has('KeyA'));
      const magnitude = Math.hypot(forwardInput, rightInput);
      if (magnitude) {
        const distance = stride / magnitude;
        exit = walk(camera.position, (direction.x * forwardInput - direction.z * rightInput) * distance,
          (direction.z * forwardInput + direction.x * rightInput) * distance);
      }
    }

    const movedX = camera.position.x - x;
    const movedZ = camera.position.z - z;
    const moved = Math.hypot(movedX, movedZ);
    const gaitState = gait.current;
    const enabled = inputEnabled.current && !reducedMotion && !exit && stride > 0;
    const pace = enabled ? Math.min(1, moved / stride) : 0;
    const lateral = enabled ? MathUtils.clamp((-movedX * direction.z + movedZ * direction.x) / stride, -1, 1) : 0;
    gaitState.phase = (gaitState.phase + moved * (2 * Math.PI / STRIDE_LENGTH)) % (2 * Math.PI);
    gaitState.amount = MathUtils.damp(gaitState.amount, pace, 13, elapsed);
    gaitState.lean = MathUtils.damp(gaitState.lean, lateral, 15, elapsed);

    // Two vertical steps per left-right cycle. Collision keeps using the unshifted player.
    const sway = Math.sin(gaitState.phase) * gaitState.amount;
    const step = Math.sin(2 * gaitState.phase) * gaitState.amount;
    walkView.position.copy(camera.position);
    walkView.quaternion.copy(camera.quaternion);
    if (!reducedMotion) {
      walkView.position.x -= direction.z * sway * 0.022;
      walkView.position.z += direction.x * sway * 0.022;
      walkView.position.y += step * 0.034;
      turn.current.set(step * 0.006, 0, -sway * 0.012 - gaitState.lean * 0.009);
      walkView.quaternion.multiply(tilt.current.setFromEuler(turn.current));
    }
    walkView.projectionMatrix.copy(camera.projectionMatrix);
    walkView.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    walkView.updateMatrixWorld();
    if (getScene().camera !== walkView) getScene().set({ camera: walkView });
    if (!exit) return;

    const [exitX, exitZ] = exit.position;
    camera.updateMatrixWorld();
    const point = exitScreenPoint.current.set(exitX, exit.height / 2, exitZ).project(walkView);
    useExhibitionStore.getState().openExitPrompt({
      origin: Number.isFinite(point.x) && Number.isFinite(point.y)
        ? [MathUtils.clamp((point.x + 1) * 50, 0, 100), MathUtils.clamp((1 - point.y) * 50, 0, 100)]
        : [50, 50],
      // Both floorplan exits open to +Z. Move back along the inward normal at either threshold.
      stay: () => {
        walk(camera.position, 0, -EXIT_RETREAT_METERS);
        if (navigator.userActivation?.isActive !== false) requestPointer();
      },
      leave: () => {
        camera.position.fromArray(layout.spawnPosition);
        camera.rotation.set(0, getEntranceHeading(), 0);
      },
    });
  }, -2);

  // Drei captures a fixed selector's nodes once. The store bridges the live route's
  // button click to pointer lock synchronously, including after it is replaced.
  return <PointerLockControls ref={controls} camera={camera} domElement={canvas}
    enabled={active} selector=":not(*)" minPolarAngle={0.15} maxPolarAngle={Math.PI - 0.15} />;
}
