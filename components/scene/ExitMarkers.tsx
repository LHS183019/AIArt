import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, MathUtils, type Camera, type Mesh, type PlaneGeometry, type ShaderMaterial } from 'three';
import { distanceAlongWall, exitWalls } from './walls';
import { WALL_RIPPLE_ORDER } from './WallRipples';

const REVEAL_DISTANCE = 4.8;

const vertexShader = /* glsl */ `
  varying vec2 portalUv;
  void main() {
    portalUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float glow;
  varying vec2 portalUv;
  void main() {
    vec2 margin = min(portalUv, 1.0 - portalUv);
    float edge = 1.0 - smoothstep(0.0, 0.045, min(margin.x, margin.y));
    float haze = 0.19 + 0.36 * sin(portalUv.x * 3.141593) * sin(portalUv.y * 3.141593);
    gl_FragColor = vec4(vec3(1.36), (haze + 0.32 * edge) * glow);
  }
`;

function ExitWall({ wall, player, overview, environment }: {
  wall: (typeof exitWalls)[number]; player: Camera; overview: RefObject<number>; environment: RefObject<number>;
}) {
  const uniforms = useMemo(() => ({ glow: { value: 0 } }), []);
  const mesh = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);

  useFrame(() => {
    const gate = mesh.current;
    if (!gate) return;
    const { x, z } = player.position;
    const along = distanceAlongWall(x, z, wall);
    const distance = Math.hypot(x - wall.start[0] - along * wall.tangentX, z - wall.start[1]);
    const glow = (1 - MathUtils.smoothstep(distance, 0.65, REVEAL_DISTANCE)) *
      (1 - MathUtils.smoothstep(overview.current, 0.02, 0.36)) * environment.current;
    gate.visible = glow > 0;
    gate.material.uniforms.glow.value = glow;
  });

  const [x, z] = wall.exit.position;
  return (
    <mesh ref={mesh} name={wall.id} position={[x, wall.height / 2, z]} visible={false} renderOrder={WALL_RIPPLE_ORDER}>
      <planeGeometry args={[wall.length, wall.height]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
        side={DoubleSide} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export default function ExitMarkers({ player, overview, environment }: { player: Camera; overview: RefObject<number>; environment: RefObject<number> }) {
  return <group name="exit-markers">{exitWalls.map((wall) =>
    <ExitWall key={wall.id} wall={wall} player={player} overview={overview} environment={environment} />,
  )}</group>;
}
