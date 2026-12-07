import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { PointerLockControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3, type Camera } from 'three';
import { layout } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { getEntranceHeading, walk } from './walls';

const MOVEMENT_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
const WALK_METERS_PER_SECOND = 2.8;
const EXIT_RETREAT_METERS = 2;

export default function Roaming({ active, camera, overview }: {
  active: boolean;
  camera: Camera;
  overview: RefObject<number>;
}) {
  const controls = useRef<React.ComponentRef<typeof PointerLockControls>>(null);
  const keys = useRef(new Set<string>());
  const forward = useRef(new Vector3());
  const exitScreenPoint = useRef(new Vector3());
  const canvas = useThree((state) => state.gl.domElement);
  const getScene = useThree((state) => state.get);
  const setEvents = useThree((state) => state.setEvents);
  const installationActive = useExhibitionStore((state) => state.activeInstallationId !== null);
  const installationLeaving = useExhibitionStore((state) => state.installationPhase === 'leaving');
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
    const walking = active && isPointerLocked && !isDebugMode && !isPopupOpen && !isWalletOpen && !closingExhibitId && !exitPrompt && !activeInstallationId &&
      overview.current <= 0 && document.pointerLockElement === canvas;
    if (inputEnabled.current !== walking) {
      inputEnabled.current = walking;
      if (controls.current) controls.current.pointerSpeed = walking ? 1 : 0;
    }
    const enabled = walking || (active && !isWalletOpen && !isPopupOpen && installationPhase === 'operating' && !document.pointerLockElement);
    if (getScene().events.enabled !== enabled) setEvents({ enabled });
  }, [active, canvas, getScene, overview, setEvents]);

  useEffect(() => {
    if (!active) {
      // A lock request made just before navigation can finish after the route hides.
      releasePointer();
      document.addEventListener('pointerlockchange', releasePointer);
      return () => document.removeEventListener('pointerlockchange', releasePointer);
    }
    const moveKeys = keys.current;
    const { getState, subscribe } = useExhibitionStore;
    const hasWalkFocus = () => {
      const state = getState();
      return document.hasFocus() && !document.hidden && !state.isPopupOpen && (!state.isWalletOpen || state.isWalletClosing) &&
        (!state.activeInstallationId || state.installationPhase === 'leaving');
    };
    const syncPointer = () => {
      const locked = document.pointerLockElement === canvas;
      if (!locked || !hasWalkFocus()) pause();
      getState().setPointerLocked(locked);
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
      if (document.pointerLockElement !== canvas || !hasWalkFocus() || getState().closingExhibitId || getState().exitPrompt) return;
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
        (state.exitPrompt && !previous.exitPrompt) || (state.activeInstallationId && !previous.activeInstallationId)) pause();
      syncInteraction();
    });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('pointerlockchange', syncPointer);
    syncPointer();
    syncInteraction();
    return () => {
      unbindWalk();
      unsubscribe();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', pause);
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
    if (!inputEnabled.current || document.hidden || !document.hasFocus()) return;

    const forwardInput = Number(keys.current.has('KeyW')) - Number(keys.current.has('KeyS'));
    const rightInput = Number(keys.current.has('KeyD')) - Number(keys.current.has('KeyA'));
    if (!forwardInput && !rightInput) return;

    const direction = camera.getWorldDirection(forward.current);
    direction.y = 0;
    direction.normalize();
    const distance = WALK_METERS_PER_SECOND * Math.min(delta, 0.05) / Math.hypot(forwardInput, rightInput);
    const dx = (direction.x * forwardInput - direction.z * rightInput) * distance;
    const dz = (direction.z * forwardInput + direction.x * rightInput) * distance;
    const exit = walk(camera.position, dx, dz);
    if (!exit) return;

    const [x, z] = exit.position;
    camera.updateMatrixWorld();
    const point = exitScreenPoint.current.set(x, exit.height / 2, z).project(camera);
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
    enabled={active && (!installationActive || installationLeaving)} selector=":not(*)" minPolarAngle={0.15} maxPolarAngle={Math.PI - 0.15} />;
}
