import { Suspense, useEffect, useMemo, useRef, type ComponentRef, type RefObject } from 'react';
import { Line, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, MathUtils, Shape, ShapeGeometry, SRGBColorSpace, Vector3, type Camera, type GridHelper, type Group, type MeshBasicMaterial } from 'three';
import { layout } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { EXHIBITION_ZONES, ZONE_THRESHOLD_LINES } from './exhibitionZones';
import OverviewExhibitLabels from './OverviewExhibitLabels';
import { walls } from './walls';

const gridSize = 2 * Math.ceil(Math.max(layout.floorplanWidthMeters, layout.floorplanDepthMeters) / 2);
const wallFeet = walls.flatMap(({ start, end }) => [
  new Vector3(start[0], 0, start[1]), new Vector3(end[0], 0, end[1]),
]);
const wallTops = walls.flatMap(({ start, end, height }) => [
  new Vector3(start[0], height, start[1]), new Vector3(end[0], height, end[1]),
]);
const jambs = new Map<string, [Vector3, Vector3]>();
for (const { start, end, height } of walls) {
  for (const [x, z] of [start, end]) {
    jambs.set(`${x},${z},${height}`, [new Vector3(x, 0, z), new Vector3(x, height, z)]);
  }
}
const wallVerticals = Array.from(jambs.values()).flat();

const zoneThresholdPoints = ZONE_THRESHOLD_LINES.flatMap(([a, b]) => [
  new Vector3(a[0], 0.02, a[1]), new Vector3(b[0], 0.02, b[1]),
]);

function UnitZoneOverlays({ overview }: { overview: RefObject<number> }) {
  const materials = useRef<(MeshBasicMaterial | null)[]>([]);
  const thresholdLine = useRef<ComponentRef<typeof Line>>(null);

  const geometries = useMemo(() => EXHIBITION_ZONES.map((zone) => {
    const shape = new Shape();
    zone.polygon.forEach(([x, z], idx) => {
      if (idx === 0) shape.moveTo(x, z);
      else shape.lineTo(x, z);
    });
    shape.closePath();
    return new ShapeGeometry(shape);
  }), []);

  useEffect(() => () => { geometries.forEach((g) => g.dispose()); }, [geometries]);

  useFrame(() => {
    const alpha = MathUtils.smoothstep(overview.current, 0.35, 0.94);
    for (const mat of materials.current) {
      if (mat) mat.opacity = 0.20 * alpha;
    }
    if (thresholdLine.current) {
      thresholdLine.current.material.opacity = 0.65 * alpha;
    }
  });

  return (
    <group name="unit-zone-overlays">
      {EXHIBITION_ZONES.map((zone, idx) => (
        <mesh
          key={zone.id}
          name={`zone-fill-${zone.id}`}
          geometry={geometries[idx]}
          position-y={-0.02}
          rotation-x={Math.PI / 2}
          renderOrder={2}
        >
          <meshBasicMaterial
            ref={(el) => { materials.current[idx] = el; }}
            color={zone.fillColor}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
            side={DoubleSide}
          />
        </mesh>
      ))}
      <Line
        ref={thresholdLine}
        name="zone-thresholds"
        segments
        points={zoneThresholdPoints}
        color="#d8e0ec"
        lineWidth={1.3}
        dashed
        dashSize={0.38}
        gapSize={0.28}
        transparent
        opacity={0}
        depthWrite={false}
        toneMapped={false}
        renderOrder={4}
      />
    </group>
  );
}

function FloorplanImage({ overview }: { overview: RefObject<number> }) {
  const texture = useTexture(layout.floorplan);
  texture.colorSpace = SRGBColorSpace;
  const material = useRef<MeshBasicMaterial>(null);

  useFrame(() => {
    if (material.current) material.current.opacity = 0.32 * MathUtils.smoothstep(overview.current, 0.32, 0.9);
  });

  return (
    <mesh name="floorplan-texture" position-y={-0.04} rotation-x={-Math.PI / 2} renderOrder={1}>
      <planeGeometry args={[layout.floorplanWidthMeters, layout.floorplanDepthMeters]} />
      <meshBasicMaterial ref={material} map={texture} color="#929daa" transparent opacity={0}
        depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function PlayerMarker({ player }: { player: Camera }) {
  const marker = useRef<Group>(null);
  const direction = useRef(new Vector3());

  useFrame(() => {
    if (!marker.current) return;
    player.getWorldDirection(direction.current);
    marker.current.position.set(player.position.x, 0.08, player.position.z);
    marker.current.rotation.y = Math.atan2(-direction.current.x, -direction.current.z);
  });

  return (
    <group ref={marker} name="player-marker">
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.22, 24]} />
        <meshBasicMaterial color="#062a3d" toneMapped={false} />
      </mesh>
      <mesh position-y={0.01} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.147, 0.22, 24]} />
        <meshBasicMaterial color="#fcfcff" toneMapped={false} />
      </mesh>
      <Line points={[[-0.14, 0, -0.3], [0, 0, -0.54], [0.14, 0, -0.3]]} color="#ffffff" lineWidth={2} />
    </group>
  );
}

export default function DebugFloorplan({ player, overview }: { player: Camera; overview: RefObject<number> }) {
  const debug = useExhibitionStore(state => state.isDebugMode);
  const group = useRef<Group>(null);
  const grid = useRef<GridHelper>(null);
  const feet = useRef<ComponentRef<typeof Line>>(null);
  const tops = useRef<ComponentRef<typeof Line>>(null);
  const verticals = useRef<ComponentRef<typeof Line>>(null);

  useFrame(() => {
    const progress = overview.current;
    if (group.current) group.current.visible = progress > 0.015;
    if (grid.current) grid.current.material.opacity = 0.3 * MathUtils.smoothstep(progress, 0.21, 0.8);
    const wallOpacity = MathUtils.smoothstep(progress, 0.015, 0.33);
    if (feet.current) feet.current.material.opacity = 0.43 * wallOpacity;
    if (tops.current) tops.current.material.opacity = 0.83 * wallOpacity;
    if (verticals.current) verticals.current.material.opacity = 0.38 * wallOpacity;
  });

  return (
    <group ref={group} name="debug-floorplan" visible={false}>
      <Suspense fallback={null}><FloorplanImage overview={overview} /></Suspense>
      <UnitZoneOverlays overview={overview} />
      <gridHelper ref={grid} name="one-meter-grid" args={[gridSize, gridSize, '#8f9da8', '#67747f']} renderOrder={3}
        material-transparent material-opacity={0} material-depthWrite={false} />
      <Line ref={feet} name="wall-feet" segments points={wallFeet} color="white" lineWidth={1.4}
        transparent opacity={0} depthWrite={false} toneMapped={false} renderOrder={3} />
      <Line ref={verticals} name="wall-verticals" segments points={wallVerticals} color="white" lineWidth={1.15}
        transparent opacity={0} depthWrite={false} toneMapped={false} renderOrder={4} />
      <Line ref={tops} name="wall-tops" segments points={wallTops} color="white" lineWidth={1.65}
        transparent opacity={0} depthWrite={false} toneMapped={false} renderOrder={5} />
      <PlayerMarker player={player} />
      {debug && <OverviewExhibitLabels player={player} overview={overview} />}
    </group>
  );
}
