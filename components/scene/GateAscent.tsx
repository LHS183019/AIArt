import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Vector3, type BufferGeometry, type Points, type ShaderMaterial } from 'three';
import { earthHeaven } from '@/data';

const vertex = /* glsl */ `
  uniform vec3 foot, gate;
  uniform float time, dpr, strength;
  varying float brightness;
  void main() {
    // Travel away from the viewer while rising, keeping the arc in view from the last star.
    float life = (time - position.x * 1.35) / 2.55;
    float t = clamp(life, 0., 1.);
    float u = t*t*(3. - 2.*t);
    vec3 pos = mix(foot, gate, u);
    pos.y = mix(foot.y, gate.y, sin(u*1.570796));
    float angle = 6.283185 * (position.y + 1.4*t);
    float spread = sin(t*3.141593) * (.018 + .13 * position.z * position.z);
    pos += vec3(cos(angle), .46*sin(angle), sin(angle)) * spread;
    pos.x += .14*sin(6.283185*u);
    vec4 view = modelViewMatrix * vec4(pos,1.);
    gl_Position = projectionMatrix * view;
    // Leave room around each pinpoint for a soft halo, even below the scene bloom threshold.
    float size = clamp((3. + 6.*position.z) / max(.5,-view.z), 2., 6.);
    gl_PointSize = size * 3.5 * dpr;
    // Let the sparks dissolve into the painted light before their paths converge.
    brightness = strength * smoothstep(0.,.12,t) * (1.-smoothstep(.56,.94,t))
      * smoothstep(.1,.45,-view.z) * (.25+.75*position.z);
  }
`;
const fragment = /* glsl */ `
  varying float brightness;
  void main() {
    vec2 p = 2.*gl_PointCoord-1.;
    float r2 = dot(p,p);
    vec3 core = vec3(1.65,1.48,1.15) * exp(-85.*r2);
    vec3 glow = vec3(1.,.73,.39) * (.19*exp(-17.*r2) + .056*exp(-5.*r2));
    gl_FragColor = vec4(core + glow, brightness * (1. - smoothstep(.7,1.,r2)));
  }
`;

export default function GateAscent({ destination, flight, presence, reduced, order }: {
  destination: [number,number,number]; flight: RefObject<number>;
  presence: RefObject<number>; reduced: RefObject<boolean>; order: number;
}) {
  const ref = useRef<Points<BufferGeometry, ShaderMaterial>>(null);
  const uniforms = useMemo(() => {
    const [x,z] = earthHeaven.stars[earthHeaven.stars.length - 1];
    return { foot: { value: new Vector3(x,.035,z) }, gate: { value: new Vector3(...destination) },
      time: { value: 0 }, dpr: { value: 1 }, strength: { value: 0 } };
  }, [destination]);
  const grains = useMemo(() => {
    let seed = 7289;
    return Float32Array.from({ length: 360*3 }, () => (seed = seed*16807 % 2147483647) / 2147483647);
  }, []);
  useFrame(({gl}) => {
    const cloud = ref.current;
    if (!cloud) return;
    const time = flight.current;
    cloud.visible = !reduced.current && time > 0 && time < 3.9;
    const live = cloud.material.uniforms;
    live.time.value = time;
    live.dpr.value = gl.getPixelRatio();
    live.strength.value = presence.current;
  });
  return <points name="earth-heaven-ascent" ref={ref} frustumCulled={false} renderOrder={order}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[grains,3]} /></bufferGeometry>
    <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}
      transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
  </points>;
}
