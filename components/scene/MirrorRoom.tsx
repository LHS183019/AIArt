import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, MathUtils, SRGBColorSpace, type Camera, type Mesh, type MeshBasicMaterial, type PlaneGeometry } from 'three';
import { mirrorRoom as room } from './mirrorRoomLayout';
import { WALL_RIPPLE_ORDER } from './WallRipples';

type View = { player: Camera; overview: RefObject<number>; environment: RefObject<number> };

// The apertures and the converging lines at the back are drawn at the actual partition edges.
function panel(label?: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = label ? 1280 : 896;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(384, canvas.height / 2);
  if (label) {
    ctx.font = '44px "Songti SC", SimSun, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8d5bf';
    ctx.fillText(label, 0, -545);
    const edge = ctx.createLinearGradient(0, -490, 0, 640);
    edge.addColorStop(0, '#da9275');
    edge.addColorStop(1, '#553332');
    ctx.strokeStyle = edge;
    ctx.lineWidth = 4;
    ctx.strokeRect(-381, -490, 762, 1127);
    ctx.lineWidth = 1;
    ctx.strokeRect(-370, -479, 740, 1106);
  } else {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 406);
    glow.addColorStop(0, '#ff916c');
    glow.addColorStop(0.04, '#883427');
    glow.addColorStop(0.35, '#230e10');
    glow.addColorStop(1, '#050508');
    ctx.fillStyle = glow;
    ctx.fillRect(-384, -448, 768, 896);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 21; i++) {
      const size = 364 * Math.pow(0.86, i);
      ctx.strokeStyle = 'rgba(206,189,183,' + (0.65 - i * 0.025) + ')';
      ctx.strokeRect(-size, -size, 2 * size, 2 * size);
    }
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

function Panel({ view, x, z, width, height, angle = 0, label }: {
  view: View; x: number; z: number; width: number; height: number; angle?: number; label?: string;
}) {
  const ref = useRef<Mesh<PlaneGeometry, MeshBasicMaterial>>(null);
  const map = useMemo(() => panel(label), [label]);
  useEffect(() => () => map.dispose(), [map]);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const pos = view.player.position;
    const distance = Math.hypot(pos.x - x, pos.z - z);
    mesh.material.opacity = (1 - MathUtils.smoothstep(distance, 3, 6)) *
      (1 - MathUtils.smoothstep(view.overview.current, 0.02, 0.36)) * view.environment.current;
    mesh.visible = mesh.material.opacity > 0;
  });
  return (
    <mesh ref={ref} position={[x, height / 2, z]} rotation={[0, angle, 0]} renderOrder={WALL_RIPPLE_ORDER + 1}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export default function MirrorRoom(view: View) {
  return (
    <group name="mirror-room">
      <Panel view={view} x={room.entrance.x} z={room.south} width={room.entrance.width} height={2.45}
        label="08　过载的神视者" />
      <Panel view={view} x={room.west} z={room.exit.z} width={room.exit.width} height={2.45}
        angle={Math.PI / 2} label="06 神谕机　→　07 三体轨迹" />
      <Panel view={view} x={(room.east + room.west) / 2} z={room.north + 0.015}
        width={room.east - room.west} height={3} />
    </group>
  );
}
