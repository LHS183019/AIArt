'use client';

import { Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Canvas, events, useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { layout } from '@/data';
import { useEarthHeaven } from '@/stores/useEarthHeaven';
import DebugFloorplan from './DebugFloorplan';
import Exhibits from './Exhibits';
import EarthHeaven from './EarthHeaven';
import ExhibitWallGlow from './ExhibitWallGlow';
import MirrorRoom from './MirrorRoom';
import ExitMarkers from './ExitMarkers';
import Installation from './Installation';
import Roaming, { computePointer } from './Roaming';
import Stardust from './Stardust';
import WallRipples from './WallRipples';
import WallProjection from './WallProjection';
import useExhibitLights from './useExhibitLights';
import useOverviewCamera from './useOverviewCamera';
import { getEntranceHeading } from './walls';

const cameraOptions = {
  position: layout.spawnPosition,
  rotation: [0, getEntranceHeading(), 0] as [number, number, number],
  fov: 64,
  near: 0.045,
  far: 100,
};

function Exhibition({ active }: { active: boolean }) {
  const get = useThree((state) => state.get);
  const [player] = useState(() => get().camera);
  const environment = useRef(1);
  const muralTransition = useRef(0);
  const eyeDrop = useRef(0);
  const overview = useOverviewCamera(active, player, eyeDrop);
  const muralWallLight = useRef(1);
  useLayoutEffect(() => {
    if (!active) {
      muralTransition.current = 0;
      eyeDrop.current = 0;
      muralWallLight.current = 1;
    }
  }, [active]);
  useFrame((_, delta) => {
    const step = Math.min(delta, 0.1) / 1.2;
    const showing = active && useEarthHeaven.getState().active;
    muralTransition.current = MathUtils.clamp(muralTransition.current + (showing ? step : -step), 0, 1);
    const presence = MathUtils.smoothstep(muralTransition.current, 0, 1);
    eyeDrop.current = 0.32 * presence;
    muralWallLight.current = 1 - presence;
  }, -2.25);
  const installationOrb = useRef(1);
  const installationDragging = useRef(false);
  const exhibitLights = useExhibitLights(player, overview, environment, installationOrb);

  return (
    <>
      <color attach="background" args={['#000']} />
      <Roaming active={active} camera={player} overview={overview} installationDragging={installationDragging} eyeDrop={eyeDrop} />
      <Installation active={active} player={player} environment={environment} installationOrb={installationOrb} partDragging={installationDragging} />
      <Stardust environment={environment} />
      <WallRipples player={player} overview={overview} environment={environment} muralWallLight={muralWallLight} />
      <WallProjection active={active} player={player} />
      <ExhibitWallGlow player={player} overview={overview} lights={exhibitLights} environment={environment} muralWallLight={muralWallLight} />
      <DebugFloorplan player={player} overview={overview} />
      <MirrorRoom player={player} overview={overview} environment={environment} />
      <ExitMarkers player={player} overview={overview} environment={environment} />
      <Suspense fallback={null}><Exhibits active={active} lights={exhibitLights} /></Suspense>
      <Suspense fallback={null}><EarthHeaven active={active} player={player} environment={environment} /></Suspense>
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.57} luminanceThreshold={0.43} luminanceSmoothing={0.24} mipmapBlur />
      </EffectComposer>
    </>
  );
}

export default function ExhibitionCanvas({ active }: { active: boolean }) {
  return (
    <Canvas camera={cameraOptions} frameloop={active ? 'always' : 'never'} dpr={[1, 1.5]}
      gl={{ antialias: true }} events={canvasEvents} style={{ touchAction: 'none' }}>
      <Exhibition active={active} />
    </Canvas>
  );
}

function canvasEvents(store: Parameters<typeof events>[0]) {
  return { ...events(store), enabled: false, compute: computePointer };
}

