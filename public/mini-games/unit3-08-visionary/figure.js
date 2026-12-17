export const MIRROR_DELAY = 1.6;
import * as T from '../game-01/three.module.js';
import { vertex, fragment } from './shader.js';
const V = T.Vector3,
  Y = new V(0, 1, 0);
const mat = new T.Matrix4(),
  q = new T.Quaternion();
function shape(profile, fold = 0) {
  const steps = 24,
    points = [],
    uv = [],
    index = [];
  for (let i = 0; i < profile.length; i++) {
    const [y, w, d, z = 0] = profile[i];
    for (let j = 0; j <= steps; j++) {
      const a = (j / steps) * Math.PI * 2;
      const f = 1 + fold * (Math.sin(a * 8 + y * 3) + 0.4 * Math.sin(a * 5 - y));
      points.push(w * Math.sin(a) * f, y, z + d * Math.cos(a) * f);
      uv.push(j / steps, y);
      if (j > 0 && i > 0) {
        const k = i * (steps + 1) + j;
        index.push(k - steps - 2, k - steps - 1, k, k - steps - 2, k, k - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export function company(scene) {
  const meshes = [];
  function part(profile, face = 0, fold = 0) {
    const g = shape(profile, fold);
    g.setAttribute('shade', new T.InstancedBufferAttribute(new Float32Array(260), 1));
    const m = new T.InstancedMesh(
      g,
      new T.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: { face: { value: face } },
        side: T.DoubleSide,
      }),
      260,
    );
    m.frustumCulled = false;
    scene.add(m);
    meshes.push(m);
    return m;
  }
  // Profiles run from hem to shoulder, heel to toe, and chin to crown.
  const coat = part(
    [
      [0.58, 0, 0],
      [0.59, 0.245, 0.169, -0.038],
      [0.75, 0.217, 0.16, -0.022],
      [0.98, 0.168, 0.133],
      [1.17, 0.154, 0.113],
      [1.34, 0.202, 0.139],
      [1.46, 0.229, 0.115],
      [1.51, 0.2, 0.092],
      [1.555, 0.081, 0.08],
      [1.56, 0, 0],
    ],
    0,
    0.036,
  );
  const head = part(
    [
      [0, 0, 0, 0.062],
      [0.012, 0.049, 0.053, 0.058],
      [0.064, 0.081, 0.095, 0.026],
      [0.135, 0.095, 0.112, 0.006],
      [0.184, 0.093, 0.11],
      [0.224, 0.079, 0.094],
      [0.253, 0.042, 0.055],
      [0.26, 0, 0],
    ],
    1,
  );
  const collar = part([
    [-0.04, 0.103, 0.098],
    [0.09, 0.083, 0.083],
    [0.102, 0.053, 0.053],
    [0.11, 0, 0],
  ]);
  const arm = part(
    [
      [-0.09, 0, 0],
      [0, 0.058, 0.058],
      [0.34, 0.062, 0.065],
      [0.7, 0.077, 0.075],
      [0.92, 0.076, 0.075],
      [1.13, 0.051, 0.051],
      [1.2, 0, 0],
    ],
    0,
    0.037,
  );
  const forearm = part(
    [
      [-0.02, 0, 0],
      [0, 0.05, 0.053],
      [0.39, 0.055, 0.06],
      [0.8, 0.066, 0.068],
      [1.1, 0.046, 0.05],
      [1.2, 0, 0],
    ],
    0,
    0.036,
  );
  const hand = part(
    [
      [-0.15, 0, 0],
      [-0.128, 0.015, 0.029, 0.008],
      [-0.05, 0.026, 0.044],
      [0, 0.024, 0.031],
      [0.05, 0, 0],
    ],
    0.6,
  );
  const thigh = part([
    [-0.12, 0, 0],
    [0.02, 0.063, 0.066],
    [0.48, 0.082, 0.094],
    [0.89, 0.09, 0.091],
    [1.13, 0, 0],
  ]);
  const calf = part([
    [-0.06, 0, 0],
    [0.02, 0.049, 0.052],
    [0.36, 0.055, 0.065],
    [0.71, 0.069, 0.076],
    [1, 0.062, 0.062],
    [1.14, 0, 0],
  ]);
  const boot = part([
    [0, 0, 0],
    [0.008, 0.055, 0.142, 0.05],
    [0.051, 0.057, 0.147, 0.05],
    [0.083, 0.056, 0.1, 0.02],
    [0.14, 0.051, 0.06],
    [0.17, 0, 0],
  ]);
  let base, opacity;
  function place(mesh, p, rot, scale) {
    mat.compose(p, rot, scale).premultiply(base);
    mesh.setMatrixAt(mesh.count, mat);
    mesh.geometry.attributes.shade.setX(mesh.count++, opacity);
  }
  function joint(mesh, p, angle = 0) {
    place(mesh, p, q.setFromAxisAngle(Y, angle), new V(1, 1, 1));
  }
  function segment(mesh, lo, hi) {
    const axis = hi.clone().sub(lo),
      l = axis.length();
    place(mesh, lo, q.setFromUnitVectors(Y, axis.normalize()), new V(1, l, 1));
  }
  function person(p, matrix, fade, time) {
    base = matrix;
    opacity = fade;
    const { stride, pace } = p;
    const bob = -0.025 * Math.cos(2 * stride) * pace + 0.005 * Math.sin(time * 1.9);
    const turn = 0.089 * Math.sin(stride) * pace;
    joint(coat, new V(0, bob, 0.012 * pace), turn);
    joint(collar, new V(0, 1.508 + bob, 0.024), turn);
    joint(head, new V(0, 1.559 + bob, 0.049 + 0.022 * pace), -0.095 * Math.sin(time * 0.69) - turn * 0.45);
    for (const s of [-1, 1]) {
      const swing = s * Math.sin(stride) * pace,
        lift = Math.max(0, s * Math.cos(stride)) * pace;
      const hip = new V(s * 0.096, 0.929 + bob, 0);
      const foot = new V(s * 0.111, lift * 0.095, 0.305 * swing + s * 0.043);
      const ankle = foot.clone().add(new V(0, 0.098, 0));
      const knee = hip.clone().lerp(ankle, 0.5);
      // Solve two equal length links around the hip-ankle midpoint.
      const leg = ankle.clone().sub(hip);
      const bend = Math.sqrt(Math.max(0.0004, 0.446 ** 2 - leg.lengthSq() * 0.25));
      knee.addScaledVector(new V(0, leg.z, -leg.y).normalize(), bend);
      segment(thigh, knee, hip);
      segment(calf, ankle, knee);
      joint(boot, foot, s * 0.085);
      const shoulder = new V(s * 0.209, 1.433 + bob, -turn * s * 0.14);
      const elbow = new V(s * 0.257, 1.142 + bob + 0.04 * swing * swing, -0.084 - 0.163 * swing);
      const wrist = new V(s * 0.269, 0.88 + bob + 0.09 * swing * swing, 0.02 - 0.29 * swing);
      segment(arm, elbow, shoulder);
      segment(forearm, wrist, elbow);
      joint(hand, wrist);
    }
  }
  return function update(sample, time, aspect, lens, camera, soft) {
    for (const m of meshes) m.count = 0;
    for (let row = 0; row < 9; row++) {
      const sign = row % 2 ? -1 : 1;
      for (let col = -4; col <= 4; col++) {
        const sx = col % 2 ? -1 : 1;
        const lag = MIRROR_DELAY * row;
        const p = sample(lag);
        const x = col * 8 + sx * p.x,
          z = -row * 8 + sign * p.z;
        if (Math.abs(x - camera) > ((6.9 - z) * aspect) / lens + 0.55) continue;
        for (const vertical of [1, -1]) {
          if (vertical === -1 && (row > 2 || Math.abs(col) > 1)) continue;
          const reflect = new T.Matrix4()
            .makeScale(sx, vertical, sign)
            .multiply(new T.Matrix4().makeRotationY(p.yaw));
          reflect.setPosition(x, 0, z);
          const fade = Math.exp(-0.095 * row - 0.115 * Math.abs(col));
          person(p, reflect, fade, time - lag);
        }
      }
    }
    for (const m of meshes) {
      m.instanceMatrix.needsUpdate = true;
      m.geometry.attributes.shade.needsUpdate = true;
    }
  };
}
