import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Vector3, type BufferGeometry, type Points, type ShaderMaterial } from 'three';
import { walls } from './walls';
import { WALL_RIPPLE_ORDER } from './WallRipples';

// A small part of the star field lifts away from the projection at each change
// of scene. The two curves share a tangent at the middle of the front wall.
const vertex = /* glsl */ `
  uniform vec3 leftWall, frontWall, rightWall;
  uniform float seconds, pixelRatio;
  varying float intensity;
  void main() {
    float time = seconds - position.x * 2.;
    float u = 1. - smoothstep(9.4, 12.8, time)
      + 2. * smoothstep(39., 47., time) - smoothstep(81., 86., time);
    vec3 mid = mix(leftWall, rightWall, .5);
    float h = u - 1.;
    vec3 p = mix(frontWall, mid, h*h) + .5 * h * (rightWall - leftWall);
    float angle = 6.283185 * position.y + u * 12.;
    float radius = sqrt(position.z) * (.06 + .44 * position.x);
    p.y += radius * sin(angle) + .22 * sin(u * 6.283185);
    p += (mid - frontWall) * (.12 + .43 * radius * cos(angle));
    vec4 view = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp((8. - 5. * position.z) / max(.35, -view.z), 1., 12.) * pixelRatio;
    intensity = (1. - position.x) * smoothstep(.12, .5, -view.z)
      * smoothstep(0., .3, u) * smoothstep(0., .3, 2. - u);
    if (seconds < 20. || seconds > 80.) intensity *= smoothstep(0., .32, abs(h));
  }
`;
const fragment = /* glsl */ `
  varying float intensity;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.;
    gl_FragColor = vec4(1.8, 1.35, .75, intensity * exp(-5. * d * d));
  }
`;

export default function CosmosPassage({ ids, startedAt }: { ids: string[]; startedAt: number }) {
  const points = useRef<Points<BufferGeometry, ShaderMaterial>>(null);
  const uniforms = useMemo(() => {
    const [leftWall, frontWall, rightWall] = ids.map(id => {
      const { start, end, height } = walls.find(w => w.id === id)!;
      return { value: new Vector3((start[0] + end[0]) / 2, height / 2, (start[1] + end[1]) / 2) };
    });
    return { leftWall, frontWall, rightWall, seconds: { value: 0 }, pixelRatio: { value: 1 } };
  }, [ids]);
  const grains = useMemo(() => {
    let seed = 4153;
    return Float32Array.from({ length: 900 * 3 }, () => (seed = seed * 16807 % 2147483647) / 2147483647);
  }, []);
  useFrame(({ gl }) => {
    if (!points.current) return;
    const t = (performance.now() - startedAt) / 1000;
    points.current.visible = (t > 9.4 && t < 14.8) || (t > 39 && t < 49) || (t > 81 && t < 88);
    const live = points.current.material.uniforms;
    live.seconds.value = t;
    live.pixelRatio.value = gl.getPixelRatio();
  });
  return <points ref={points} frustumCulled={false} renderOrder={WALL_RIPPLE_ORDER + 3}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[grains, 3]} />
    </bufferGeometry>
    <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}
      transparent depthWrite={false} toneMapped={false} blending={AdditiveBlending} />
  </points>;
}
