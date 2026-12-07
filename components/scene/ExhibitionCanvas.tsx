'use client';

import { Suspense, useRef, useState } from 'react';
import { Canvas, events, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { layout } from '@/data';
import DebugFloorplan from './DebugFloorplan';
import Exhibits from './Exhibits';
import EarthHeaven from './EarthHeaven';
import ExhibitWallGlow from './ExhibitWallGlow';
import ExitMarkers from './ExitMarkers';
import Installation from './Installation';
import Roaming, { computePointer } from './Roaming';
import Stardust from './Stardust';
import WallRipples from './WallRipples';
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
  const overview = useOverviewCamera(active, player);
  const environment = useRef(1);
  const installationOrb = useRef(1);
  const installationDragging = useRef(false);
  const exhibitLights = useExhibitLights(player, overview, environment, installationOrb);

  return (
    <>
      <color attach="background" args={['#000']} />
      <Roaming active={active} camera={player} overview={overview} installationDragging={installationDragging} />
      <Installation active={active} player={player} environment={environment} installationOrb={installationOrb} partDragging={installationDragging} />
      <Stardust environment={environment} />
      <WallRipples player={player} overview={overview} environment={environment} />
      <ExhibitWallGlow player={player} overview={overview} lights={exhibitLights} environment={environment} />
      <DebugFloorplan player={player} overview={overview} />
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

