import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, LinearFilter, MeshBasicMaterial, SRGBColorSpace, VideoTexture, type Camera } from 'three';
import { stopProjection, useWallProjection } from '@/stores/useWallProjection';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { COSMOS_SECONDS, createCosmos } from './bodyCosmos';
import CosmosPassage from './CosmosPassage';
import { walls } from './walls';
import { WALL_RIPPLE_ORDER } from './WallRipples';

function projectionSurface(ids: string[]) {
  const faces = ids.map(id => walls.find(wall => wall.id === id)!);
  const width = faces.reduce((sum, wall) => sum + wall.length, 0);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let offset = 0;
  for (const { start: [x, z], end: [ex, ez], height, length } of faces) {
    const i = positions.length / 3;
    positions.push(x, 0, z, ex, 0, ez, ex, height, ez, x, height, z);
    const left = offset / width;
    offset += length;
    const right = offset / width;
    uvs.push(left, 0, right, 0, right, 1, left, 1);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

type Playback = NonNullable<ReturnType<typeof useWallProjection.getState>['playback']>;

function Screen({ playback, ids, player }: { playback: Playback; ids: string[]; player: Camera }) {
  const { video, soundtrack } = playback;
  const geometry = useMemo(() => projectionSurface(ids), [ids]);
  // The two recordings belong to the standing and seated figures respectively.
  const sources = useMemo(() => video ? [] : [ids[0], ids[2]].map(id => {
    const { start, end } = walls.find(w => w.id === id)!;
    return { x: (start[0] + end[0]) / 2, z: (start[1] + end[1]) / 2 };
  }), [ids, video]);
  const balance = useRef([0, 0]);
  const artwork = useRef<ReturnType<typeof createCosmos> | null>(null);
  const overview = useExhibitionStore(s => s.isDebugMode);
  const material = useRef<MeshBasicMaterial>(null);
  const lastFrame = useRef(-1);
  useLayoutEffect(() => {
    const screen = material.current!;
    if (!video) {
      artwork.current = createCosmos(ids.map(id => {
        const wall = walls.find(w => w.id === id)!;
        return wall.length / wall.height;
      }));
      artwork.current.draw(0);
    }
    const texture = video ? new VideoTexture(video) : new CanvasTexture(artwork.current!.canvas);
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    texture.colorSpace = SRGBColorSpace;
    screen.map = texture;
    screen.needsUpdate = true;
    lastFrame.current = -1;
    return () => {
      screen.map = null;
      artwork.current = null;
      texture.dispose();
    };
  }, [video, ids]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((_, dt) => {
    const [x, y, z] = playback.exhibit.position;
    const distance = Math.hypot(player.position.x - x, player.position.y - y, player.position.z - z);
    const time = (performance.now() - playback.startedAt) / 1000;
    // Roaming normally renders through a separate camera with walking sway.
    player.updateMatrixWorld();
    const right = player.matrixWorld.elements;
    sources.forEach((source, i) => {
      const dx = source.x - player.position.x, dz = source.z - player.position.z;
      // Keep both channels audible. Ease the sound back to centre as the figure dissolves.
      const weight = i === 0 ? 1 : Math.min(1, Math.max(0, (88 - time) / 8));
      balance.current[i] = 0.46 * weight * (dx * right[0] + dz * right[2]) / Math.max(0.65, Math.hypot(dx, dz));
    });
    const audioFinished = soundtrack?.update(distance, time, balance.current);
    if (!material.current?.map) return;
    if (!video) {
      if (time >= COSMOS_SECONDS) return stopProjection();
      material.current.opacity = Math.min(1, time / 0.8, (COSMOS_SECONDS - time) / 1.4);
      const frame = Math.floor(time * 30);
      if (!overview && lastFrame.current !== frame) {
        artwork.current?.draw(time);
        material.current.map.needsUpdate = true;
        lastFrame.current = frame;
      }
      return;
    }
    const finished = audioFinished ?? video.ended;
    if (video.readyState < 2) return;
    const frame = video.getVideoPlaybackQuality?.().totalVideoFrames || video.currentTime;
    // A detached video can decode without firing requestVideoFrameCallback.
    if (frame !== lastFrame.current) {
      material.current.map.needsUpdate = true;
      lastFrame.current = frame;
    }

    const step = dt / 0.65;
    const opacity = material.current.opacity;
    material.current.opacity = finished ? Math.max(0, opacity - step) : Math.min(1, opacity + step);
    if (finished && material.current.opacity === 0) stopProjection();
  });
  return <mesh name={video ? 'panoramic-video' : 'body-cosmos'} visible={!overview} geometry={geometry} renderOrder={WALL_RIPPLE_ORDER + 2}>
    <meshBasicMaterial ref={material} opacity={0} transparent depthWrite={false}
      polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} toneMapped={false} />
    {!video && <CosmosPassage ids={ids} startedAt={playback.startedAt} />}
  </mesh>;
}

export default function WallProjection({ active, player }: { active: boolean; player: Camera }) {
  const playback = useWallProjection(s => s.playback);
  useEffect(() => {
    if (!active) return;
    const unlock = () => { if (!document.pointerLockElement) stopProjection(); };
    document.addEventListener('pointerlockchange', unlock);
    return () => {
      document.removeEventListener('pointerlockchange', unlock);
      stopProjection();
    };
  }, [active]);
  return active && playback?.exhibit.projectionWalls
    ? <Screen key={playback.exhibit.id} playback={playback} ids={playback.exhibit.projectionWalls} player={player} /> : null;
}
