import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type ShaderMaterial } from 'three';
import { earthHeaven } from '@/data';
import { starPresence } from './trailTiming';

// Each particle is anchored at a route segment. Only its small drifting offset
// changes on the GPU, so pausing or replaying the encounter needs no new buffers.
function buildCloud() {
  const positions: number[] = [];
  const vectors: number[] = [];
  const grains: number[] = [];
  let seed = 411;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function scatter(x:number, z:number, dx:number, dz:number, section:number, count:number) {
    for (let i = 0; i < count; i++) {
      positions.push(x, .032 + .115 * random() ** 2, z);
      vectors.push(dx,dz);
      grains.push(section,random(),random(),random());
    }
  }
  const [sx,sz] = earthHeaven.stars[0];
  // A short ascending thread is visible even when the next step is below eye level.
  scatter(0,0,0,0,-2,9);
  scatter(sx,sz,0,0,-1,10);
  earthHeaven.stars.slice(1).forEach(([x,z],i) => {
    const [ax,az] = earthHeaven.stars[i];
    scatter(ax,az,x-ax,z-az,i,Math.ceil(Math.hypot(x-ax,z-az)*14));
  });
  return { positions: new Float32Array(positions), vectors: new Float32Array(vectors), grains: new Float32Array(grains) };
}

const vertex = /* glsl */ `
  attribute vec2 pathVector;
  attribute vec4 grain;
  uniform float reach[${earthHeaven.stars.length}];
  uniform float time, presence, pixelRatio;
  uniform vec2 destination;
  uniform float guiding;
  varying float light;
  void main() {
    vec3 pos = position;
    float angle = grain.y*6.28318;
    float alpha = 1.;
    if (grain.x < -1.5) {
      float h = fract(grain.z + time * (.24 + .13 * grain.w));
      float theta = angle + 7. * h;
      pos.xz = destination + vec2(cos(theta),sin(theta)) * (.015 + .095*h) * grain.w;
      pos.y = .035 + h * .48;
      alpha = guiding * smoothstep(0., .12, h) * (1. - smoothstep(.52, 1., h));
    } else if (grain.x < 0.) {
      angle += time*(.06+.05*grain.w);
      float radius = sqrt(grain.z);
      pos.xz += vec2(cos(angle),sin(angle)) * radius * .79;
      alpha = 1. - smoothstep(.5, 1., radius);
    } else {
      float len = length(pathVector);
      float along = fract(grain.y + time*(.04+.045*grain.w)/len);
      vec2 normal = vec2(-pathVector.y,pathVector.x)/len;
      // Triangular density concentrates grains near the light and thins both sides.
      float spread = grain.z < .5 ? sqrt(2. * grain.z) - 1. : 1. - sqrt(2. * (1. - grain.z));
      float across = spread * .76 + .055 * sin(angle + time * .38);
      pos.xz += along*pathVector + across*normal;
      float head = reach[int(grain.x)];
      float endTaper = smoothstep(0., .17, along * len) * smoothstep(0., .17, (1. - along) * len);
      float sideTaper = 1. - smoothstep(.12, .72, abs(across));
      alpha = (1. - smoothstep(head * len - .20, head * len + .02, along * len)) * endTaper * sideTaper;
    }
    pos.y += .009*sin(angle+time*.58);
    vec4 view = modelViewMatrix*vec4(pos,1.);
    gl_Position = projectionMatrix*view;
    gl_PointSize = clamp((2.8 + 2.4 * grain.w) / max(.5, -view.z), 1., 3.3) * pixelRatio;
    light = alpha * presence * (.15 + .32 * grain.w);
  }
`;

const fragment = /* glsl */ `
  varying float light;
  void main() {
    float radius = length(gl_PointCoord-.5)*2.;
    float falloff = exp(-radius*radius*3.) * (1.-smoothstep(.65,1.,radius));
    gl_FragColor = vec4(vec3(1.25,1.23,1.19),falloff*light);
  }
`;

export default function StarTrailDust({ next, reveal, reach, time, presence, order }: {
  next: RefObject<number>; reach: Float32Array;
  reveal: Float32Array; time: RefObject<number>; presence: RefObject<number>; order: number;
}) {
  const material = useRef<ShaderMaterial>(null);
  const cloud = useMemo(buildCloud, []);
  const uniforms = useMemo(() => ({
    destination: { value: new Float32Array(2) }, guiding: { value: 0 },
    reach: { value: reach }, time: { value: 0 }, presence: { value: 1 }, pixelRatio: { value: 1 },
  }), [reach]);
  useFrame(({ gl }) => {
    if (!material.current) return;
    const live = material.current.uniforms;
    const point = earthHeaven.stars[next.current];
    if (point) live.destination.value.set(point);
    live.guiding.value = point ? starPresence(next.current, reveal) : 0;
    live.time.value = time.current;
    live.presence.value = presence.current;
    live.pixelRatio.value = gl.getPixelRatio();
  });
  return <points name="earth-heaven-galaxy-dust" frustumCulled={false} renderOrder={order}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[cloud.positions,3]} />
      <bufferAttribute attach="attributes-pathVector" args={[cloud.vectors,2]} />
      <bufferAttribute attach="attributes-grain" args={[cloud.grains,4]} />
    </bufferGeometry>
    <shaderMaterial ref={material} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms}
      transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
  </points>;
}
