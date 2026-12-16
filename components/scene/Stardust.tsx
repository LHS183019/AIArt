import { Points } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import type { ShaderMaterial } from 'three';
import { layout } from '@/data';

const COUNT = 1450;

const vertexShader = /* glsl */ `
  uniform float time;
  uniform float pixelRatio;
  varying float intensity;

  void main() {
    float seed = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
    float phase = seed * 6.283185;
    vec3 drift = position + 0.17 * vec3(
      sin(phase + time * 0.19),
      cos(phase + time * 0.13),
      sin(phase - time * 0.16)
    );
    vec4 view = modelViewMatrix * vec4(drift, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = pixelRatio * clamp((12.0 + 16.0 * seed) / max(-view.z, 1.0), 1.1, 3.8);
    float twinkle = 0.8 + 0.2 * sin(phase + time * (0.28 + 0.5 * seed));
    intensity = (0.12 + 0.43 * pow(seed, 2.0)) * twinkle;
  }
`;

const fragmentShader = /* glsl */ `
  varying float intensity;
  uniform float environment;

  void main() {
    float radius = length(gl_PointCoord - 0.5);
    float falloff = 1.0 - smoothstep(0.05, 0.5, radius);
    gl_FragColor = vec4(vec3(1.0), intensity * falloff * environment);
  }
`;

export default function Stardust({ environment }: { environment: RefObject<number> }) {
  const gl = useThree((state) => state.gl);
  const material = useRef<ShaderMaterial>(null);
  const positions = useMemo(() => {
    let seed = 74021;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const dust = new Float32Array(COUNT * 3);
    for (let i = 0; i < dust.length; i += 3) {
      dust[i] = (random() - 0.5) * layout.floorplanWidthMeters * 1.55;
      // Keep the whole drift above the gallery. Below the horizon the floor stays black.
      dust[i + 1] = 3.25 + random() * 10;
      dust[i + 2] = (random() - 0.5) * layout.floorplanDepthMeters * 3;
    }
    return dust;
  }, []);
  const uniforms = useMemo(() => ({ time: { value: 0 }, pixelRatio: { value: 1 }, environment: { value: 1 } }), []);

  useFrame(({ camera }, delta) => {
    const current = material.current?.uniforms;
    if (!current) return;
    current.time.value += Math.min(delta, 0.05);
    current.pixelRatio.value = gl.getPixelRatio();
    current.environment.value = camera.type === 'OrthographicCamera' ? 0 : environment.current;
  });

  return (
    <Points positions={positions} stride={3} frustumCulled={false} name="stardust">
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
        transparent depthWrite={false} toneMapped={false} />
    </Points>
  );
}
