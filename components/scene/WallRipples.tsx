import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, MathUtils, type Camera, type Mesh, type ShaderMaterial } from 'three';
import { distanceAlongWall, walls } from './walls';
import { muralCoverage, muralFadeGLSL } from './muralWallFade';
import { mirrorRoom } from './mirrorRoomLayout';
import { earthHeaven } from '@/data';

const REVEAL_DISTANCE = 5.6;
// The transparent render queue keeps this depth mask after the other scene visuals.
const WALL_MASK_ORDER = 6;
export const WALL_RIPPLE_ORDER = WALL_MASK_ORDER + 1;

const wallMaskPositions = new Float32Array(walls.flatMap(({ start: [ax, az], end: [bx, bz], height }) => [
  ax, 0, az, bx, 0, bz, bx, height, bz,
  ax, 0, az, bx, height, bz, ax, height, az,
]));

const vertexShader = /* glsl */ `
  varying vec2 wallUv;

  void main() {
    wallUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  ${muralFadeGLSL}
  uniform float span;
  uniform float height;
  uniform float contact;
  uniform float proximity;
  uniform float time;
  varying vec2 wallUv;

  float stroke(float distanceToLine, float width) {
    float antialias = max(fwidth(distanceToLine), 0.001);
    return 1.0 - smoothstep(width, width + antialias, abs(distanceToLine));
  }

  float periodicStroke(float phase, float width) {
    float antialias = max(0.5 * fwidth(phase), 0.001);
    float distanceToLine = abs(fract(phase + 0.5) - 0.5);
    return (1.0 - smoothstep(max(0.0, width - antialias), width + antialias, distanceToLine))
      * min(1.0, width / antialias);
  }

  void main() {
    vec2 meters = wallUv * vec2(span, height);
    float offset = meters.x - contact;
    float reach = 1.0 - smoothstep(1.4, 4.7, abs(offset));
    float wave = 0.12 * sin(offset * 2.4 - time * 1.7 + meters.y * 1.9);
    wave += 0.035 * sin(offset * 5.6 + time * 0.8);
    float bands = periodicStroke((meters.y + wave) / 0.32, 0.033);
    float ring = periodicStroke(length(vec2(offset, meters.y - height * 0.47)) * 0.72 - time * 0.36 + 0.5, 0.026);
    float edge = min(min(meters.x, span - meters.x), min(meters.y, height - meters.y));
    float outline = stroke(edge, 0.013);
    float intensity = (0.54 * bands + 0.24 * ring + 0.69 * outline) * proximity * reach;
    gl_FragColor = vec4(vec3(2.2), min(intensity, 0.88) * wallVisibility(wallUv.x));
  }
`;

function Ripple({ wall, player, overview, environment, muralWallLight }: {
  wall: (typeof walls)[number]; player: Camera; overview: RefObject<number>; environment: RefObject<number>; muralWallLight: RefObject<number>;
}) {
  const mesh = useRef<Mesh>(null);
  const material = useRef<ShaderMaterial>(null);
  const bordersTrail = useMemo(() => earthHeaven.stars.some(([x, z]) => {
    const along = distanceAlongWall(x, z, wall);
    return Math.hypot(x - wall.start[0] - along * wall.tangentX, z - wall.start[1] - along * wall.tangentZ) < 2;
  }), [wall]);
  const uniforms = useMemo(() => ({
    span: { value: wall.length },
    coveredEnds: { value: muralCoverage(wall) },
    muralWallLight: { value: 1 },
    height: { value: wall.height },
    contact: { value: 0 },
    proximity: { value: 0 },
    time: { value: 0 },
  }), [wall]);

  useFrame((_, delta) => {
    const ripple = mesh.current;
    const current = material.current?.uniforms;
    if (!ripple || !current) return;
    const { x, z } = player.position;
    const contact = distanceAlongWall(x, z, wall);
    const distance = Math.hypot(
      x - (wall.start[0] + contact * wall.tangentX),
      z - (wall.start[1] + contact * wall.tangentZ),
    );
    const fade = (1 - MathUtils.smoothstep(overview.current, 0.02, 0.36)) * environment.current;
    ripple.visible = distance < REVEAL_DISTANCE && fade > 0;
    current.time.value += Math.min(delta, 0.05);
    if (!ripple.visible) return;
    // Keep a readable collision boundary when the visitor strays off the path.
    const quiet = bordersTrail ? (1 - muralWallLight.current) * MathUtils.smoothstep(distance, 0.28, 0.92) : 0;
    current.proximity.value = (1 - MathUtils.smoothstep(distance, 0.45, REVEAL_DISTANCE)) * fade * (1 - 0.87 * quiet);
    // Keep the mirror room dim, including only its stretch of the shared east wall.
    const east = wall.start[0] === mirrorRoom.east && wall.end[0] === mirrorRoom.east;
    const zOnWall = wall.start[1] + contact * wall.tangentZ;
    if (wall.id.startsWith('mirror-') || (east && zOnWall >= mirrorRoom.north && zOnWall <= mirrorRoom.south)) {
      current.proximity.value *= 0.055;
    }
    current.contact.value = contact;
    current.muralWallLight.value = muralWallLight.current;
  });

  return (
    <mesh ref={mesh} visible={false} renderOrder={WALL_RIPPLE_ORDER}
      position={[(wall.start[0] + wall.end[0]) / 2, wall.height / 2, (wall.start[1] + wall.end[1]) / 2]}
      rotation={[0, -Math.atan2(wall.tangentZ, wall.tangentX), 0]}>
      <planeGeometry args={[wall.length, wall.height]} />
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
        side={DoubleSide} transparent depthWrite={false} toneMapped={false}
        polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
    </mesh>
  );
}

export default function WallRipples({ player, overview, environment, muralWallLight }: { player: Camera; overview: RefObject<number>; environment: RefObject<number>; muralWallLight: RefObject<number> }) {
  const depthMask = useRef<Mesh>(null);
  useFrame(() => {
    if (depthMask.current) depthMask.current.visible = overview.current < 0.36 && environment.current > 0;
  });

  return (
    <group name="wall-ripples">
      <mesh ref={depthMask} name="wall-depth-mask" visible={false} renderOrder={WALL_MASK_ORDER}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[wallMaskPositions, 3]} />
        </bufferGeometry>
        <meshBasicMaterial colorWrite={false} side={DoubleSide} transparent />
      </mesh>
      {walls.map((wall) => <Ripple key={wall.id} wall={wall} player={player} overview={overview}
        environment={environment} muralWallLight={muralWallLight} />)}
    </group>
  );
}
