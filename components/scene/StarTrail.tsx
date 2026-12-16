import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type Mesh, ShaderMaterial } from 'three';
import { earthHeaven as config } from '@/data';
import { WALL_RIPPLE_ORDER } from './WallRipples';
import StarTrailDust from './StarTrailDust';
import { linkProgress, starPresence } from './trailTiming';

const order = WALL_RIPPLE_ORDER + 2;
const trailWidth = 0.86;
const route = config.stars.slice(1).map(([x, z], i) => {
  const [sx, sz] = config.stars[i];
  return { x: (x + sx) / 2, z: (z + sz) / 2, length: Math.hypot(x - sx, z - sz), yaw: -Math.atan2(z - sz, x - sx) };
});

const vertex = /* glsl */ `
  varying vec2 coord;
  void main() {
    coord = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const star = /* glsl */ `
  varying vec2 coord;
  uniform float time, target, presence, hit;
  void main() {
    vec2 p = coord * 2. - 1.;
    float r = length(p) * 1.6;
    float pulse = .9 + target * .1 * sin(time * 2.3);
    float halo = exp(-13.*r) * .21 * pulse;
    float core = exp(-r*r*870.) * .84;
    float rays = exp(-abs(p.x)*90. - abs(p.y)*13.) + exp(-abs(p.y)*90. - abs(p.x)*13.);
    float light = (core + rays*.26 + halo) * (1. - smoothstep(.26,.53,r));
    vec3 tint = mix(vec3(1.25,1.13,.94),vec3(1.32),clamp(core+rays,0.,1.));
    float ripple = exp(-abs(r-.93*hit)*37.) * (1.-hit) * .105;
    gl_FragColor = vec4(tint, (light*(.48+.39*target)+ripple) * presence);
  }
`;

const trail = /* glsl */ `
  varying vec2 coord;
  uniform float time, extent, progress, presence, seed;
  void main() {
    float along = coord.x * extent;
    float across = (coord.y - .5) * ${trailWidth};
    float reveal = progress * extent;
    float head = 1. - smoothstep(reveal - .18, reveal + .035, along);
    float capLength = min(.15, extent * .4);
    float caps = smoothstep(0., capLength, along) * smoothstep(0., capLength, extent - along);
    float drift = sin(along * 6. - time * .9 + seed) * .009 * caps;
    float distanceToLine = abs(across - drift);
    float core = exp(-distanceToLine * 280.) * .38;
    float halo = exp(-distanceToLine * 42.) * .095 + exp(-distanceToLine * 15.) * .025;
    float edge = 1. - smoothstep(.19, .37, distanceToLine);
    vec3 tint = mix(vec3(1.22, 1.14, 1.02), vec3(1.3), clamp(2. * core, 0., 1.));
    float spark = exp(-abs(along - reveal + .09) * 17. - distanceToLine * 24.) * .46 * (1. - smoothstep(.8,1.,progress));
    gl_FragColor = vec4(tint, (core + halo + spark) * edge * caps * head * presence);
  }
`;

/** Star hits stay in the walkthrough controller; these meshes only visualize its progress. */
export default function StarTrail({ next, reveal, presence, time, reduced }: {
  next: RefObject<number>; reveal: Float32Array; presence: RefObject<number>; time: RefObject<number>; reduced: RefObject<boolean>;
}) {
  const stars = useRef<(Mesh | null)[]>([]);
  const links = useRef<(Mesh | null)[]>([]);
  const reach = useMemo(() => new Float32Array(config.stars.length), []);
  const uniforms = useMemo(() => ({
    stars: config.stars.map(() => ({ time: { value: 0 }, presence: { value: 1 }, target: { value: 1 },
      hit: { value: 1 } })),
    links: route.map((segment,i) => ({ time: { value: 0 }, presence: { value: 1 }, progress: { value: 0 },
      extent: { value: segment.length }, seed: { value: (i+1)*13.37 } })),
  }), []);
  useFrame(() => {
    stars.current.forEach((node,i) => {
      if (!node || !(node.material instanceof ShaderMaterial)) return;
      const opacity = starPresence(i, reveal);
      node.visible = opacity > 0;
      const u = node.material.uniforms;
      u.presence.value = presence.current * opacity;
      u.time.value = time.current;
      u.target.value = Number(i === next.current);
      u.hit.value = !reduced.current && i < next.current ? Math.min(1, reveal[i] * 2.25) : 1;
    });
    links.current.forEach((node,i) => {
      if (!node || !(node.material instanceof ShaderMaterial)) return;
      node.visible = reveal[i] > 0;
      const u = node.material.uniforms;
      reach[i] = linkProgress(reveal[i]);
      u.progress.value = reach[i];
      u.time.value = time.current;
      u.presence.value = presence.current;
    });
  });
  return <>
    <StarTrailDust next={next} reveal={reveal} reach={reach} time={time} presence={presence} order={order} />
    {config.stars.map(([x,z],i) => (
      <mesh key={i} ref={node => { stars.current[i] = node; }} name={`earth-heaven-star-${i+1}`}
        position={[x,.028,z]} rotation-x={-Math.PI/2} visible={i===0} renderOrder={order+1}>
        <planeGeometry args={[1.152,1.152]} />
        <shaderMaterial vertexShader={vertex} fragmentShader={star} uniforms={uniforms.stars[i]}
          transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    ))}
    {route.map((segment,i) => (
      <group key={i} position={[segment.x,.018,segment.z]} rotation-y={segment.yaw}>
        <mesh ref={node => { links.current[i] = node; }} name={`earth-heaven-link-${i+1}`}
          rotation-x={-Math.PI/2} visible={false} renderOrder={order}>
          <planeGeometry args={[segment.length, trailWidth]} />
          <shaderMaterial vertexShader={vertex} fragmentShader={trail} uniforms={uniforms.links[i]}
            transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </mesh>
      </group>
    ))}
  </>;
}
