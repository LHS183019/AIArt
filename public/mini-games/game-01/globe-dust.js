import { screenInks, stages } from './talisman.js';

// Rate of rotation, inclination of the orbit, vertical spread, and shimmer.
// These are artistic interpretations of the workshop's seven materials.
const motion = {
  M01: [.24, .28, .87, .15], M02: [.43, .74, .60, .31],
  M03: [.64, 1.14, .24, .24], M04: [.49, .34, .22, .85],
  M05: [.72, .90, .39, .55], M06: [1.21, .63, .87, .94],
  M07: [.34, 1.38, .48, .65],
};

export function createGlobeDust(THREE) {
  const count = 360;
  const geometry = new THREE.BufferGeometry();
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    seeds[i*3] = i * 2.399963;
    seeds[i*3+1] = (i * 97 % count) / count;
    seeds[i*3+2] = (i * 37 % count) / count;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), .37);
  const paper = new THREE.Color(), ink = new THREE.Color();
  const settings = new THREE.Vector4();
  const uniforms = {
    paper: { value: new THREE.Color() }, ink: { value: new THREE.Color() },
    flow: { value: new THREE.Vector4() }, angle: { value: 0 }, power: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `
      uniform vec3 paper, ink;
      uniform vec4 flow;
      uniform float angle, power;
      varying vec3 tint;
      void main() {
        float u = position.y, v = position.z;
        float phase = position.x + angle * (.65 + .7*v);
        float r = .12 + .206 * sqrt(u);
        float h = (v - .5)*2.*flow.z;
        float band = step(.54, fract(position.x * .41));
        float tilt = flow.y * (2.*band - 1.);
        vec3 p = r * vec3(cos(phase)*sqrt(1.-h*h), h, sin(phase)*sqrt(1.-h*h));
        p.xy = mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xy;
        vec4 view = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix * view;
        float pulse = .5 + .5*sin(phase*3. + angle*2.);
        float twinkle = mix(.64, pulse, flow.w);
        gl_PointSize = clamp((.027 + .026*twinkle)*projectionMatrix[1][1]*200./max(.2,-view.z), 2., 10.);
        tint = mix(paper,ink,band) * (.48+twinkle) * power;
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main() {
        vec2 p = gl_PointCoord*2.-1.;
        float rr = dot(p,p);
        gl_FragColor = vec4(tint,exp(-rr*6.)+.16*exp(-rr*2.));
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'atelier-globe-dust';
  points.raycast = () => {};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let initial = true;
  function select({paperColor, sigilMaterial}) {
    const color = stages[0].options.find(option => option.id === paperColor);
    paper.set(color.detail).multiplyScalar(1.55 / Math.max(paper.r, paper.g, paper.b));
    ink.set(screenInks[sigilMaterial]).multiplyScalar(1.65);
    settings.fromArray(motion[sigilMaterial]);
    if (initial || reduced.matches) {
      uniforms.paper.value.copy(paper);
      uniforms.ink.value.copy(ink);
      uniforms.flow.value.copy(settings);
      initial = false;
    }
  }
  function update(dt, speed) {
    const blend = 1 - Math.exp(-dt * 8);
    uniforms.paper.value.lerp(paper, blend);
    uniforms.ink.value.lerp(ink, blend);
    uniforms.flow.value.lerp(settings, blend);
    if (!reduced.matches) uniforms.angle.value += Math.min(.08, dt) * speed * uniforms.flow.value.x;
    uniforms.power.value = material.opacity;
  }
  return { points, select, update };
}
