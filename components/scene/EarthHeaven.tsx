'use client';

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { AdditiveBlending, MathUtils, SRGBColorSpace, TextureLoader, Vector2, type Camera, type Group, type Mesh, type MeshBasicMaterial, type ShaderMaterial } from 'three';
import { earthHeaven as config } from '@/data';
import { useEarthHeaven } from '@/stores/useEarthHeaven';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { WALL_RIPPLE_ORDER } from './WallRipples';

const wall = config.wall;
const wallOffset = 0.006;
const muralPosition: [number, number, number] = [
  (wall.start[0] + wall.end[0]) / 2 - (wall.end[1] - wall.start[1]) / wall.length * wallOffset,
  wall.bottom + wall.height / 2,
  (wall.start[1] + wall.end[1]) / 2 + (wall.end[0] - wall.start[0]) / wall.length * wallOffset,
];
const drawOrder = WALL_RIPPLE_ORDER + 2;
const route = config.stars.slice(0, -1).map(([x, z], index) => {
  const [nx, nz] = config.stars[index + 1];
  return { x, z, length: Math.hypot(nx - x, nz - z), rotation: -Math.atan2(nz - z, nx - x) };
});

const vertex = /* glsl */ `
  varying vec2 artUv;
  void main() {
    artUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const fragment = /* glsl */ `
  #define STAR_COUNT ${config.stars.length}
  uniform sampler2D scrollImage;
  uniform float scrollReveal[STAR_COUNT];
  uniform vec2 regions[STAR_COUNT];
  uniform float scrollPresence;
  varying vec2 artUv;

  void main() {
    float mask = 0.;
    for (int i = 0; i < STAR_COUNT; i++) {
      float left = smoothstep(regions[i].x - .012, regions[i].x + .012, artUv.x);
      float right = 1. - smoothstep(regions[i].y - .012, regions[i].y + .012, artUv.x);
      mask += left * right * scrollReveal[i];
    }
    vec4 art = texture2D(scrollImage, artUv);
    gl_FragColor = vec4(art.rgb, art.a * min(1., mask) * scrollPresence);
  }
`;

function Walkthrough({ player, environment }: { player: Camera; environment: RefObject<number> }) {
  const group = useRef<Group>(null);
  const mural = useRef<ShaderMaterial>(null);
  const nextStar = useRef(0);
  const finishTime = useRef(0);
  const previous = useRef(new Vector2(player.position.x, player.position.z));
  const stars = useRef<(Mesh | null)[]>([]);
  const trails = useRef<(Mesh | null)[]>([]);
  const texture = useLoader(TextureLoader, config.exhibit.content.url);
  const uniforms = useMemo(() => {
    texture.colorSpace = SRGBColorSpace;
    return {
      scrollImage: { value: texture },
      scrollReveal: { value: new Float32Array(config.stars.length) },
      regions: { value: config.revealAreas.map(([left, right]) => new Vector2(left, right)) },
      scrollPresence: { value: 1 },
    };
  }, [texture]);

  useFrame(({ gl, clock }, delta) => {
    const state = useExhibitionStore.getState();
    const walking = state.isPointerLocked && document.pointerLockElement === gl.domElement && document.hasFocus() &&
      !document.hidden && !state.isDebugMode && !state.isPopupOpen && !state.closingExhibitId &&
      !state.isWalletOpen && !state.exitPrompt && !state.activeInstallationId;
    const { x, z } = player.position;
    const dx = x - previous.current.x;
    const dz = z - previous.current.y;
    const movedSquared = dx * dx + dz * dz;
    const dt = walking ? Math.min(delta, 0.05) : 0;
    const target = config.stars[nextStar.current];
    if (walking && target && movedSquared > 0.000001) {
      // Measure the swept path of the collision-resolved player. View sway is separate.
      const [tx, tz] = target;
      const t = MathUtils.clamp(((tx - previous.current.x) * dx + (tz - previous.current.y) * dz) / movedSquared, 0, 1);
      const distance = Math.hypot(previous.current.x + t * dx - tx, previous.current.y + t * dz - tz);
      if (distance <= config.triggerRadius) nextStar.current++;
    }
    previous.current.set(x, z);

    const reveal = uniforms.scrollReveal.value;
    for (let i = 0; i < nextStar.current; i++) reveal[i] = Math.min(1, reveal[i] + dt / config.revealSeconds);
    if (reveal[reveal.length - 1] === 1) finishTime.current += dt;
    const fade = 1 - MathUtils.smoothstep(finishTime.current, config.holdSeconds, config.holdSeconds + config.fadeSeconds);
    if (fade === 0) {
      useEarthHeaven.getState().stop();
      return;
    }
    const visibility = fade * environment.current;
    if (group.current) group.current.visible = visibility > 0;
    if (mural.current) mural.current.uniforms.scrollPresence.value = visibility;
    stars.current.forEach((star, i) => {
      if (!star) return;
      star.visible = i <= nextStar.current;
      const material = star.material as MeshBasicMaterial;
      material.opacity = visibility * (i === nextStar.current ? 0.68 + 0.24 * Math.sin(clock.elapsedTime * 3) : 0.7);
    });
    trails.current.forEach((trail, i) => {
      if (!trail) return;
      const length = Math.min(1, reveal[i] * 4);
      trail.visible = length > 0;
      trail.scale.x = length;
      trail.position.x = route[i].length * length / 2;
      const material = trail.material as MeshBasicMaterial;
      material.opacity = visibility * 0.46;
    });
  });

  return (
    <group ref={group} name="earth-heaven">
      <mesh name="earth-heaven-mural" position={muralPosition} rotation-y={wall.rotation} renderOrder={drawOrder}>
        <planeGeometry args={[wall.width, wall.height]} />
        <shaderMaterial ref={mural} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}
          transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {config.stars.map(([x, z], i) => (
        <mesh key={i} ref={(mesh) => { stars.current[i] = mesh; }} name={'earth-heaven-star-' + (i + 1)}
          position={[x, 0.025, z]} rotation-x={-Math.PI / 2} visible={i === 0} renderOrder={drawOrder}>
          <circleGeometry args={[0.13, 32]} />
          <meshBasicMaterial color="#fff0c9" transparent opacity={0.8} depthWrite={false}
            blending={AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
      {route.map(({ x, z, length, rotation }, i) => (
        <group key={i} position={[x, 0.02, z]} rotation-y={rotation}>
          <mesh ref={(mesh) => { trails.current[i] = mesh; }} visible={false} renderOrder={drawOrder}>
            <boxGeometry args={[length, 0.012, 0.025]} />
            <meshBasicMaterial color="#f4e8c8" transparent depthWrite={false} blending={AdditiveBlending} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function EarthHeaven({ active, player, environment }: {
  active: boolean; player: Camera; environment: RefObject<number>;
}) {
  const running = useEarthHeaven((state) => state.active);
  useEffect(() => {
    if (!active) useEarthHeaven.getState().stop();
  }, [active]);
  return active && running ? <Walkthrough player={player} environment={environment} /> : null;
}

