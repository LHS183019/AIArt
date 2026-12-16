'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { createMachine } from '@/public/mini-games/game-01/machine-model.js';
import { createAtelierAudio } from '@/public/mini-games/game-01/atelier-audio.js';
import { createSession, stages, type TalismanPhase } from '@/public/mini-games/game-01/talisman.js';
import { receiveTakenAtelierCard } from '@/lib/atelierCard';
import { useExhibitionStore } from '@/stores/useExhibitionStore';

type Part = 'confirm' | 'choice' | 'lever';
type Grab = {
  part: Part;
  id: number;
  x: number;
  y: number;
  travel: number;
  pending: number;
  locked: boolean;
};
type Atelier = {
  model: ReturnType<typeof createMachine>;
  audio: ReturnType<typeof createAtelierAudio>;
  session: ReturnType<typeof createSession>;
};
const SEAL_SECONDS = 4.4;
const PRINT_SECONDS = 1.6;
const DIAL_TICK = 26;
const PULL_DISTANCE = 110;
const PULL_THRESHOLD = 90;

const PARTS = [
  { part: 'confirm', position: [-0.34, 1.93, 0.48], radius: 0.14 },
  { part: 'choice', position: [-0.34, 1.6, 0.48], radius: 0.14 },
  { part: 'lever', position: [0.82, 2.05, -0.11], radius: 0.16 },
] as const;

export default function AtelierMachine({ interactive, onDragChange }: {
  interactive: boolean;
  onDragChange: (dragging: boolean) => void;
}) {
  const [atelier, setAtelier] = useState<Atelier | null>(null);
  const [{ phase, label }, setPanel] = useState<{ phase: TalismanPhase; label: string }>({ phase: 'idle', label: '' });
  const [notice, setNotice] = useState('');
  const motion = useRef(false);
  const elapsed = useRef(0);
  const drag = useRef<Grab | null>(null);
  const controls = useRef<THREE.Group>(null);
  const [aim] = useState(() => new THREE.Raycaster());
  const [pull, setPull] = useState<'idle' | 'pulling' | 'ready'>('idle');
  const lever = useRef(0);
  useEffect(() => {
    if (notice !== '已收入票夹。') return;
    const timer = window.setTimeout(() => setNotice(''), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const model = createMachine(THREE);
    const audio = createAtelierAudio();
    const session = createSession();
    model.sync(session);
    setAtelier({ model, audio, session });
    setPanel({ phase: session.phase, label: '' });
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => { motion.current = !preference.matches; };
    syncMotion();
    preference.addEventListener('change', syncMotion);
    return () => {
      preference.removeEventListener('change', syncMotion);
      onDragChange(false);
      audio.dispose();
      model.dispose();
    };
  }, [onDragChange]);

  useEffect(() => {
    if (interactive || !atelier) return;
    drag.current = null;
    lever.current = 0;
    setPull('idle');
    onDragChange(false);
    atelier.model.setLever(0);
    atelier.audio.pause();
  }, [atelier, interactive, onDragChange]);

  const refresh = useCallback(() => {
    if (!atelier) return;
    const { session, model } = atelier;
    model.sync(session);
    const stage = stages.find(item => item.phase === session.phase);
    const choice = stage?.options.find(item => item.id === session.selection[stage.key]);
    setPanel({ phase: session.phase, label: stage && choice ? stage.title + ' · ' + choice.name : '' });
  }, [atelier]);

  const changeSelection = useCallback((action: 'turn' | 'stage', delta: number) => {
    if (!interactive || !atelier) return;
    const { session, audio } = atelier;
    if (session.phase === 'sealing' || session.phase === 'printing' || session.phase === 'complete') return;
    audio.unlock();
    setNotice('');
    if (action === 'turn') session.turn(delta);
    else session.stepStage(delta);
    audio.feedback(action);
    refresh();
  }, [atelier, interactive, refresh]);

  const seal = useCallback(() => {
    if (!interactive || !atelier) return;
    const { session, audio } = atelier;
    const result = session.seal();
    if (!result) return;
    elapsed.current = 0;
    setNotice('');
    audio.unlock();
    audio.play();
    refresh();
  }, [atelier, interactive, refresh]);

  const take = useCallback(() => {
    if (!interactive || !atelier || atelier.session.phase !== 'complete') return;
    const result = atelier.session.result;
    if (!result) return;
    try {
      const receipt = receiveTakenAtelierCard(result);
      if (!receipt.persisted) {
        setNotice('印记尚未保存。请再取一次。');
        return;
      }
      atelier.model.setCard(0);
      atelier.session.reset();
      setNotice('已收入票夹。');
      refresh();
    } catch {
      setNotice('印记尚未保存。请再取一次。');
    }
  }, [atelier, interactive, refresh]);

  useEffect(() => {
    if (!interactive || !atelier) return;
    const keydown = (event: KeyboardEvent) => {
      if (event.repeat || event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        changeSelection('turn', event.key === 'ArrowRight' ? 1 : -1);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        changeSelection('stage', -1);
      } else if (event.code === 'Space') {
        event.preventDefault();
        seal();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (atelier.session.phase === 'complete') take();
        else changeSelection('stage', 1);
      } else if (event.key.toLowerCase() === 'm') {
        atelier.audio.toggleMute();
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [atelier, changeSelection, interactive, seal, take]);

  useFrame(({ camera, gl, pointer }, delta) => {
    if (!interactive || !atelier) return;
    const { model, session } = atelier;
    model.update(delta);
    const locked = document.pointerLockElement === gl.domElement;
    if (locked) {
      camera.getWorldPosition(aim.ray.origin);
      camera.getWorldDirection(aim.ray.direction);
    } else aim.setFromCamera(pointer, camera);
    const hit = controls.current && aim.intersectObjects(controls.current.children, false).length > 0;
    const cursor = drag.current ? 'grabbing' : hit ? 'grab' : null;
    if (cursor !== useExhibitionStore.getState().installationCursor) {
      useExhibitionStore.setState({ installationCursor: cursor });
    }
    if (drag.current?.part !== 'lever' && lever.current > 0) {
      lever.current = motion.current ? Math.max(0, lever.current - delta * 3.2) : 0;
      model.setLever(lever.current);
    }
    if (session.phase !== 'sealing' && session.phase !== 'printing') return;

    elapsed.current += delta;
    const time = elapsed.current;
    if (session.phase === 'sealing') {
      model.setRitual(motion.current ? Math.min(1, time / SEAL_SECONDS) : 0);
      if (time >= SEAL_SECONDS) {
        model.setRitual(0);
        session.print();
        refresh();
      }
    }
    if (session.phase === 'printing') {
      const feed = Math.min(1, (time - SEAL_SECONDS) / PRINT_SECONDS);
      if (motion.current || feed === 1) model.setCard(feed);
      if (feed === 1) {
        session.finish();
        atelier.audio.feedback('ready');
        refresh();
      }
    }
  });

  function start(event: ThreeEvent<PointerEvent>, part: Part) {
    if (!interactive || !atelier || event.button !== 0 || drag.current) return;
    const current = atelier.session.phase;
    if (current === 'sealing' || current === 'printing' || current === 'complete') return;
    event.stopPropagation();
    atelier.audio.unlock();
    if (part === 'lever') {
      setNotice('');
      setPull('pulling');
    }
    const locked = document.pointerLockElement === event.nativeEvent.target;
    if (!locked) (event.target as Element).setPointerCapture(event.pointerId);
    drag.current = { part, id: event.pointerId, x: event.clientX, y: event.clientY, travel: 0, pending: 0, locked };
    onDragChange(true);
  }

  function move(event: ThreeEvent<PointerEvent>) {
    const grab = drag.current;
    if (!atelier || !grab || grab.id !== event.pointerId) return;
    event.stopPropagation();
    const dx = grab.locked ? event.nativeEvent.movementX : event.clientX - grab.x;
    const dy = grab.locked ? event.nativeEvent.movementY : event.clientY - grab.y;
    grab.x = event.clientX;
    grab.y = event.clientY;
    if (grab.part === 'lever') {
      const latched = grab.travel >= PULL_THRESHOLD;
      grab.travel = THREE.MathUtils.clamp(grab.travel + dy, 0, PULL_DISTANCE);
      lever.current = grab.travel / PULL_DISTANCE;
      atelier.model.setLever(lever.current);
      if (latched !== (grab.travel >= PULL_THRESHOLD)) {
        if (!latched) atelier.audio.feedback('latch');
        setPull(latched ? 'pulling' : 'ready');
      }
      return;
    }
    grab.travel += Math.abs(dx);
    grab.pending += dx;
    const turns = Math.trunc(grab.pending / DIAL_TICK);
    if (turns) {
      changeSelection(grab.part === 'confirm' ? 'stage' : 'turn', turns);
      grab.pending -= turns * DIAL_TICK;
    }
  }

  function end(event: ThreeEvent<PointerEvent>, commit: boolean) {
    const grab = drag.current;
    if (!atelier || !grab || grab.id !== event.pointerId) return;
    event.stopPropagation();
    drag.current = null;
    const target = event.target as Element;
    if (!grab.locked && target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
    onDragChange(false);
    if (grab.part === 'lever') {
      setPull('idle');
      if (commit && grab.travel >= PULL_THRESHOLD) seal();
    } else if (commit && grab.travel < 8) {
      changeSelection(grab.part === 'confirm' ? 'stage' : 'turn', 1);
    }
  }

  if (!atelier) return null;
  const working = phase === 'sealing' || phase === 'printing';
  const complete = phase === 'complete';
  const guide = notice || (complete ? '点击取印' : working ? '' :
    pull === 'ready' ? '松手出印' : pull === 'pulling' ? '继续下拉' :
    label ? label + '\n上钮换项 · 下钮调节\n左拖逆转 · 下拉出印' :
    '上钮换项 · 下钮调节\n点击或右拖顺转，左拖逆转\n下拉出印');
  const guidePosition: THREE.Vector3Tuple = pull !== 'idle' ? [1.22, 1.77, 0.28]
    : complete || notice ? [0.87, 1.03, 0.64] : [-1.16, 1.18, 0.54];

  return (
    <group name="atelier-instrument">
      <primitive object={atelier.model.group} />
      {interactive && <group ref={controls}>
        {!working && !complete && PARTS.map(({ part, position, radius }) => (
          <mesh key={part} name={'atelier-' + part} position={position}
            onPointerDown={(event) => start(event, part)} onPointerMove={move}
            onPointerUp={(event) => end(event, true)} onPointerCancel={(event) => end(event, false)}>
            <sphereGeometry args={[radius, 16, 12]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
        ))}
        {complete && (
          <mesh name="atelier-take-card" position={atelier.model.card.position} rotation-x={atelier.model.card.rotation.x}
            onClick={(event) => { event.stopPropagation(); take(); }}>
            <boxGeometry args={[0.48, 0.10, 0.44]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
        )}
        {guide && (
          <Html center position={guidePosition} distanceFactor={3.6} style={{ pointerEvents: 'none' }}>
            <div role="status" style={{ whiteSpace: 'pre-line', width: 192, color: '#d2cbbd', textShadow: '0 1px 4px #000', font: '15px/1.55 serif', textAlign: 'center' }}>
              <div>{guide}</div>
            </div>
          </Html>
        )}
      </group>}
    </group>
  );
}
