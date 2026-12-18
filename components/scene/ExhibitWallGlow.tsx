import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, DoubleSide, MathUtils, Vector3, type Camera, type Mesh, type PlaneGeometry, type ShaderMaterial } from 'three';
import { distanceAlongWall, walls } from './walls';
import { MAX_FLOAT_OFFSET, type ExhibitLight } from './useExhibitLights';
import { WALL_RIPPLE_ORDER } from './WallRipples';
import { muralCoverage, muralFadeGLSL } from './muralWallFade';

const LIGHT_RADIUS = 3;
const PATCH_RADIUS = LIGHT_RADIUS + MAX_FLOAT_OFFSET;

const vertexShader = /* glsl */ `
  varying vec3 surfacePosition;
  varying float patchU;

  void main() {
    patchU = uv.x;
    surfacePosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  ${muralFadeGLSL}
  uniform vec3 sourcePosition;
  uniform float radius;
  uniform float strength;
  varying vec3 surfacePosition;
  varying float patchU;

  void main() {
    float falloff = 1.0 - smoothstep(0.05, radius, distance(surfacePosition, sourcePosition));
    float phase = surfacePosition.y / 0.28 + 0.13 * sin(surfacePosition.x * 2.6 + surfacePosition.z * 1.4);
    float aa = max(fwidth(phase), 0.001);
    float bands = 1.0 - smoothstep(0.045, 0.045 + aa, abs(fract(phase + 0.5) - 0.5));
    gl_FragColor = vec4(vec3(1.35), falloff * (0.09 + 0.34 * bands) * strength * wallVisibility(patchU));
  }
`;

function wallPatches(lights: ExhibitLight[]) {
  return lights.flatMap((light) => {
    const [x, y, z] = light.exhibit.position;
    // Share the available brightness between nearby sources. Use one weight per
    // orb across all its wall patches, including the short segments at bends.
    const overlap = lights.reduce((sum, other) => {
      if (other === light || !other.exhibit.furnishing) return sum;
      const [ox, oy, oz] = other.exhibit.position;
      return sum + 1 - MathUtils.smoothstep(Math.hypot(ox-x, oy-y, oz-z), 0, LIGHT_RADIUS);
    }, 0);
    const gain = 1 / (1 + overlap);
    return walls.flatMap((wall) => {
      const [ax, az] = wall.start;
      const along = distanceAlongWall(x, z, wall);
      const xGap = x - ax - along * wall.tangentX;
      const zGap = z - az - along * wall.tangentZ;
      if (Math.hypot(xGap, zGap, y - MathUtils.clamp(y, 0, wall.height)) >= PATCH_RADIUS) return [];

      const first = Math.max(0, along - PATCH_RADIUS);
      const last = Math.min(wall.length, along + PATCH_RADIUS);
      const bottom = Math.max(0, y - PATCH_RADIUS);
      const top = Math.min(wall.height, y + PATCH_RADIUS);
      const center = (first + last) / 2;
      return [{
        light, wall, gain,
        coveredEnds: muralCoverage(wall, first / wall.length, last / wall.length),
        width: last - first,
        height: top - bottom,
        position: new Vector3(ax + center * wall.tangentX, (bottom + top) / 2, az + center * wall.tangentZ),
        rotation: -Math.atan2(wall.tangentZ, wall.tangentX),
      }];
    });
  });
}

function WallPatch({ patch, player, overview, environment, muralWallLight }: {
  patch: ReturnType<typeof wallPatches>[number]; player: Camera; overview: RefObject<number>; environment: RefObject<number>; muralWallLight: RefObject<number>;
}) {
  const mesh = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);
  const { light, wall } = patch;
  const uniforms = useMemo(() => ({
    sourcePosition: { value: light.position },
    radius: { value: LIGHT_RADIUS },
    coveredEnds: { value: patch.coveredEnds },
    muralWallLight: { value: 1 },
    strength: { value: 0 },
  }), [light, patch]);

  useFrame(() => {
    const surface = mesh.current;
    if (!surface) return;
    const [ax, az] = wall.start;
    const playerSide = (player.position.z - az) * wall.tangentX - (player.position.x - ax) * wall.tangentZ;
    const lightSide = (light.position.z - az) * wall.tangentX - (light.position.x - ax) * wall.tangentZ;
    const overviewFade = 1 - MathUtils.smoothstep(overview.current, 0.02, 0.36);
    const strength = playerSide * lightSide >= 0
      ? light.proximity * light.brightness * light.popupFade * light.installationFade * overviewFade * environment.current
      : 0;
    surface.visible = strength > 0.001;
    surface.material.uniforms.strength.value = strength * patch.gain;
    surface.material.uniforms.muralWallLight.value = muralWallLight.current;
  });

  return (
    <mesh ref={mesh} name={`glow-${light.exhibit.id}-${wall.id}`} visible={false}
      position={patch.position} rotation-y={patch.rotation} renderOrder={WALL_RIPPLE_ORDER + 1}>
      <planeGeometry args={[patch.width, patch.height]} />
      <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms}
        side={DoubleSide} blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false}
        polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
    </mesh>
  );
}

export default function ExhibitWallGlow({ player, overview, lights, environment, muralWallLight }: {
  player: Camera; overview: RefObject<number>; lights: ExhibitLight[]; environment: RefObject<number>; muralWallLight: RefObject<number>;
}) {
  const patches = useMemo(() => wallPatches(lights), [lights]);
  return <group name="exhibit-wall-glow">{patches.map((patch) =>
    <WallPatch key={`${patch.light.exhibit.id}:${patch.wall.id}`} patch={patch} player={player} overview={overview}
      environment={environment} muralWallLight={muralWallLight} />,
  )}</group>;
}
