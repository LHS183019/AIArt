import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { PointerLockControls } from '@react-three/drei';
import { useFrame, useThree, type EventManager, type RootState } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { layout } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { useEarthHeaven } from '@/stores/useEarthHeaven';
import { findZoneAt } from './exhibitionZones';
import { getEntranceHeading, walk } from './walls';

const MOVEMENT_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
const WALK_METERS_PER_SECOND = 2.325;
const EXIT_RETREAT_METERS = 2;
const MOUSE_SPEED = 0.62;

export const computePointer: NonNullable<EventManager<HTMLElement>['compute']> = (event, state) => {
  if (document.pointerLockElement === state.gl.domElement) state.pointer.set(0, 0);
  else state.pointer.set(event.offsetX / state.size.width * 2 - 1, -(event.offsetY / state.size.height) * 2 + 1);
  state.raycaster.setFromCamera(state.pointer, state.camera);
};

export default function Roaming({ active, camera, overview, installationDragging, eyeDrop }: {
  active: boolean;
  camera: RootState['camera'];
  overview: RefObject<number>;
  installationDragging: RefObject<boolean>;
  eyeDrop: RefObject<number>;
}) {
  const controls = useRef<React.ComponentRef<typeof PointerLockControls>>(null);
  const keys = useRef(new Set<string>());
  const forward = useRef(new Vector3());
  const exitScreenPoint = useRef(new Vector3());
  const canvas = useThree((state) => state.gl.domElement);
  const getScene = useThree((state) => state.get);
  const setEvents = useThree((state) => state.setEvents);
  const [walkView] = useState(() => Object.assign(camera.clone(), { manual: true }));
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
      controls.current.pointerSpeed = walking ? MOUSE_SPEED : Number(operating && locked && !installationDragging.current);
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
      if (!locked && before.isPointerLocked && !before.isWalletOpen && useEarthHeaven.getState().active) {
        useEarthHeaven.getState().stop();
      }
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
      } else if (MOVEMENT_KEYS.has(event.code) && !getState().isDebugMode) {
        // Remember keys held during descent. Movement still waits for the walking view.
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
    if (!active || overview.current > 0 || useExhibitionStore.getState().activeInstallationId) return;

    const elapsed = Math.min(delta, 0.05);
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

    // Keep the horizon steady. Only the scroll installation changes eye height.
    walkView.position.copy(camera.position);
    walkView.position.y -= eyeDrop.current;
    walkView.quaternion.copy(camera.quaternion);
    walkView.projectionMatrix.copy(camera.projectionMatrix);
    walkView.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    walkView.updateMatrixWorld();
    if (getScene().camera !== walkView) getScene().set({ camera: walkView });

    // Track which exhibition unit the visitor is currently standing in for spatial curatorial whispers.
    const nextZone = findZoneAt(camera.position.x, camera.position.z)?.id ?? null;
    useExhibitionStore.getState().setCurrentZone(nextZone);
    if (!exit) return;

    const [exitX, exitZ] = exit.position;
    camera.updateMatrixWorld();
    const point = exitScreenPoint.current.set(exitX, exit.height / 2, exitZ).project(walkView);
    useExhibitionStore.getState().openExitPrompt({
      origin: Number.isFinite(point.x) && Number.isFinite(point.y)
        ? [MathUtils.clamp((point.x + 1) * 50, 0, 100), MathUtils.clamp((1 - point.y) * 50, 0, 100)]
        : [50, 50],
      // The exit opens to +Z. Step back along the inward normal.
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
