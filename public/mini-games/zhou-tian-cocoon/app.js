import * as THREE from './three.module.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');
const cardImgEl = document.getElementById('card-image');
const meaningEl = document.getElementById('meaning');
const walletStatusEl = document.getElementById('wallet-status');
const toggleWeaveBtn = document.getElementById('toggle-weave');
const clearWeaveBtn = document.getElementById('clear-weave');
const toggleViewBtn = document.getElementById('toggle-view');
const imprintBtn = document.getElementById('imprint');
const muteBtn = document.getElementById('mute');
const againBtn = document.getElementById('again');
const centerPromptEl = document.getElementById('center-prompt');
const tipEl = document.getElementById('tip');

// =========================================================================
// 1. DARK OCCULT SOUNDSCAPE (Sub-bass beating + dissonant ghost + silk hiss)
// =========================================================================
function createOccultAudio() {
  let ctx = null;
  let master = null;
  let filter = null;
  let noiseGain = null;
  let droneGain = null;
  let muted = false;
  let started = false;

  function ensureStarted() {
    if (started || muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();

    master = ctx.createGain();
    master.gain.value = 0.045;
    master.connect(ctx.destination);

    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    filter.Q.value = 2.4;
    filter.connect(master);

    droneGain = ctx.createGain();
    droneGain.gain.value = 0.7;
    droneGain.connect(filter);

    // Slow unsettling beating sub-bass + cold dissonant ghost overtones
    const freqs = [
      { f: 44.0,  t: 'sine',     g: 0.55 },
      { f: 45.15, t: 'sine',     g: 0.45 },
      { f: 88.0,  t: 'triangle', g: 0.16 },
      { f: 131.8, t: 'sine',     g: 0.08 },
      { f: 139.7, t: 'sine',     g: 0.07 } // minor 2nd tension
    ];
    for (const item of freqs) {
      const osc = ctx.createOscillator();
      osc.type = item.t;
      osc.frequency.value = item.f;
      const g = ctx.createGain();
      g.gain.value = item.g;
      osc.connect(g);
      g.connect(droneGain);
      osc.start();
    }

    // Dry silk-fiber / analog film whisper noise
    const bufLen = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1450;
    band.Q.value = 3.2;

    noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.06;
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(master);
    noise.start();

    started = true;
  }

  function unlock() {
    if (!started) ensureStarted();
    if (ctx && ctx.state === 'suspended' && !muted) ctx.resume();
  }

  function setTension(amount) {
    if (!ctx || !filter || !noiseGain || muted) return;
    const now = ctx.currentTime;
    filter.frequency.setTargetAtTime(220 + amount * 520, now, 0.12);
    noiseGain.gain.setTargetAtTime(0.05 + amount * 0.22, now, 0.12);
  }

  function transitionTone(entering) {
    if (muted) return;
    unlock();
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const fStart = entering ? 110 : 233.08;
    const fEnd = entering ? 233.08 : 98;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(fEnd, now + 1.4);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.22, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 2.3);
  }

  function etchPing() {
    if (muted) return;
    unlock();
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    [311.13, 440.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.16, now + i * 0.06 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 1.3);
      osc.connect(g);
      g.connect(master);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 1.35);
    });
  }

  function pluck(step = 0) {
    if (muted) return;
    unlock();
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const scale = [261.63, 293.66, 311.13, 392.0, 415.3, 523.25, 587.33];
    const freq = scale[step % scale.length];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + 0.9);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.11, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 1.0);
  }

  function toggleMute() {
    muted = !muted;
    muteBtn.textContent = muted ? '声景：关' : '声景：开';
    muteBtn.setAttribute('aria-pressed', String(muted));
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.045, ctx.currentTime, 0.08);
    } else if (!muted) {
      ensureStarted();
    }
  }

  function dispose() {
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return { unlock, setTension, transitionTone, etchPing, pluck, toggleMute, dispose };
}

const audio = createOccultAudio();

// =========================================================================
// 2. RENDERER & SCENE
// =========================================================================
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x020202, 0.022);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x020202, 1);
renderer.domElement.className = 'webgl';
document.body.prepend(renderer.domElement);

const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 160);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

// Sharp monochrome pinhole glare texture (strictly bone-white on black)
function createPinholeTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rad.addColorStop(0.0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.14, 'rgba(242,240,235,0.88)');
  rad.addColorStop(0.36, 'rgba(215,212,205,0.22)');
  rad.addColorStop(1.0, 'rgba(0,0,0,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);

  // Subtle stark cross diffraction spike
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(64, 14); g.lineTo(64, 114);
  g.moveTo(14, 64); g.lineTo(114, 64);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}
const pinholeTex = createPinholeTexture();

// Simple deterministic pseudo-noise for organic fiber displacement
function organicNoise(x, y, z) {
  return (
    Math.sin(x * 1.15 + Math.cos(y * 1.37)) * 0.45 +
    Math.cos(y * 1.43 + Math.sin(z * 1.21)) * 0.35 +
    Math.sin(z * 1.61 - Math.cos(x * 1.09)) * 0.25
  );
}

// =========================================================================
// 3. EXTERIOR: VISCOUS MYCELIUM / SILK COCOON (Inspired by Reference 1)
// =========================================================================
const exteriorGroup = new THREE.Group();
scene.add(exteriorGroup);

// 3A. Soft feathered dark-abyss core (transparent at rim -> dense pitch-black at center)
const darkCoreGeo = new THREE.SphereGeometry(3.85, 48, 36);
const darkCoreMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    uFade: { value: 1.0 }
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vViewDir = normalize(-mvPos.xyz);
      gl_Position = projectionMatrix * mvPos;
    }
  `,
  fragmentShader: `
    uniform float uFade;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
      // 0 at silhouette rim -> smooth velvety black at center
      float alpha = pow(ndv, 1.75) * 0.92 * uFade;
      gl_FragColor = vec4(0.008, 0.008, 0.008, alpha);
    }
  `
});
const darkCoreMesh = new THREE.Mesh(darkCoreGeo, darkCoreMat);
darkCoreMesh.renderOrder = 1;
exteriorGroup.add(darkCoreMesh);

// 3B. Viscous Tangled Cocoon Filaments + Outward Mycelium Tendrils
const strandPositions = [];
const strandSeeds = [];
const strandWeights = [];

function addOrganicStrand(pts, weight) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    strandPositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const seed = (i / pts.length) * 6.283;
    strandSeeds.push(seed, seed + 0.2);
    strandWeights.push(weight, weight);
  }
}

// 210 tightly wound, tangled silk fibers wrapping the cocoon surface (R ~ 3.6..4.5)
for (let s = 0; s < 210; s++) {
  const pts = [];
  const baseR = 3.65 + Math.random() * 0.85;
  const tiltX = (Math.random() - 0.5) * Math.PI;
  const tiltY = (Math.random() - 0.5) * Math.PI;
  const tiltZ = (Math.random() - 0.5) * Math.PI;
  const euler = new THREE.Euler(tiltX, tiltY, tiltZ);
  const startA = Math.random() * Math.PI * 2;
  const arcLen = Math.PI * (0.9 + Math.random() * 1.5);
  const segs = 28;
  const phase = Math.random() * 10;

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = startA + u * arcLen;
    const wobble = Math.sin(u * 9.0 + phase) * 0.22;
    const v = new THREE.Vector3(
      Math.cos(a) * baseR,
      wobble * 1.6,
      Math.sin(a) * baseR
    ).applyEuler(euler);
    const n = organicNoise(v.x * 0.55, v.y * 0.55, v.z * 0.55);
    v.multiplyScalar(1 + n * 0.085);
    pts.push(v);
  }
  addOrganicStrand(pts, 0.35 + Math.random() * 0.55);
}

// 110 viscous outward mycelium web-tendrils stretching from the cocoon into the dark void
for (let t = 0; t < 110; t++) {
  const pts = [];
  const theta = Math.random() * Math.PI * 2;
  // Bias slightly toward a sprawling equatorial/lower web sheet like Ref 1
  const phi = Math.PI * (0.28 + Math.random() * 0.52);
  const dir = new THREE.Vector3(
    Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta)
  );
  const tangent = new THREE.Vector3(-dir.z, (Math.random() - 0.5) * 0.6, dir.x).normalize();
  const len = 4.5 + Math.random() * 8.5;
  const segs = 18;
  const curlSign = Math.random() < 0.5 ? 1 : -1;
  const phase = Math.random() * 6.28;

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const r = 3.8 + u * len;
    const spread = Math.sin(u * Math.PI * 1.4 + phase) * (0.6 + u * 2.1) * curlSign;
    const droop = -u * u * 1.4;
    const p = dir.clone().multiplyScalar(r)
      .addScaledVector(tangent, spread);
    p.y += droop + organicNoise(p.x * 0.4, p.y * 0.4, p.z * 0.4) * 0.65;
    pts.push(p);
  }
  addOrganicStrand(pts, 0.16 + Math.random() * 0.34);
}

const extFibersGeo = new THREE.BufferGeometry();
extFibersGeo.setAttribute('position', new THREE.Float32BufferAttribute(strandPositions, 3));
extFibersGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(strandSeeds, 1));
extFibersGeo.setAttribute('aWeight', new THREE.Float32BufferAttribute(strandWeights, 1));

const extFibersMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uFade: { value: 1 },
    uBreath: { value: 0 },
    uMouseWorld: { value: new THREE.Vector3(999, 999, 999) },
    uPull: { value: 0 }
  },
  vertexShader: `
    attribute float aSeed;
    attribute float aWeight;
    uniform float uTime;
    uniform float uBreath;
    uniform vec3 uMouseWorld;
    uniform float uPull;
    varying float vAlpha;
    varying float vDist;
    void main() {
      vec3 p = position;
      float baseDist = length(p);
      // Organic biological breathing: core swells/contracts & ripples outward into tendrils with phase lag
      float lagBreath = sin(uTime * 1.05 - 0.55 - max(0.0, baseDist - 3.6) * 0.32);
      float breathDisp = mix(uBreath, lagBreath * 0.55, smoothstep(4.2, 7.5, baseDist));
      p *= 1.0 + breathDisp * 0.068;

      // Subtle organic writhing of silk fibers
      float wr = sin(uTime * 0.85 + aSeed + p.y * 0.9) * 0.05;
      p += normalize(p + 0.001) * wr;

      // Viscous sticky pull toward mouse cursor
      vec4 worldPos = modelMatrix * vec4(p, 1.0);
      vec3 toMouse = uMouseWorld - worldPos.xyz;
      float d = length(toMouse);
      float stick = exp(-d * d * 0.14) * uPull;
      worldPos.xyz += toMouse * stick * 0.38;

      vec4 mvPos = viewMatrix * worldPos;
      vec4 centerMv = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vec3 rel = mvPos.xyz - centerMv.xyz;
      float radial = length(rel.xy);
      // Smooth feathered darkening of back-hemisphere fibers (rim transparent -> center deep black)
      float behindMask = smoothstep(0.6, -1.8, rel.z);
      float coreShade = pow(clamp(1.0 - radial / 3.95, 0.0, 1.0), 1.65);
      float occ = 1.0 - behindMask * coreShade * 0.92;

      vDist = baseDist;
      // Outer tendrils fade naturally into the abyss; luminosity gently swells on inhale
      float radialFade = clamp(1.0 - max(0.0, vDist - 4.4) / 8.5, 0.04, 1.0);
      float breathLum = 0.86 + (uBreath + 0.45) * 0.32;
      vAlpha = (aWeight * radialFade * occ * breathLum + stick * 0.65);

      gl_Position = projectionMatrix * mvPos;
    }
  `,
  fragmentShader: `
    uniform float uFade;
    varying float vAlpha;
    void main() {
      // Stark bone-white monochrome
      gl_FragColor = vec4(0.93, 0.92, 0.89, clamp(vAlpha, 0.0, 0.88) * uFade);
    }
  `
});
const extFibers = new THREE.LineSegments(extFibersGeo, extFibersMat);
extFibers.renderOrder = 2;
exteriorGroup.add(extFibers);

// 3C. 18,000+ Dense Stipple Silk Spores & Dust Clinging to Cocoon & Web
const extDustCount = 18000;
const extDustPos = new Float32Array(extDustCount * 3);
const extDustSize = new Float32Array(extDustCount);
const extDustAlpha = new Float32Array(extDustCount);

for (let i = 0; i < extDustCount; i++) {
  let x, y, z, a, sz;
  if (i < 12000) {
    // Dense fibrous crust wrapping the cocoon sphere
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    const r = 3.55 + Math.pow(Math.random(), 1.6) * 1.15;
    x = r * Math.sin(ph) * Math.cos(th);
    y = r * Math.cos(ph);
    z = r * Math.sin(ph) * Math.sin(th);
    const n = organicNoise(x * 0.7, y * 0.7, z * 0.7);
    x += n * 0.35; y += n * 0.35; z += n * 0.35;
    a = 0.18 + Math.random() * 0.62;
    sz = 1.0 + Math.random() * 1.7;
  } else {
    // Sprawling darkroom mycelium haze around the cocoon
    const th = Math.random() * Math.PI * 2;
    const r = 4.2 + Math.pow(Math.random(), 1.4) * 10.5;
    const ySpread = (Math.random() - 0.5) * (2.6 + r * 0.45);
    x = Math.cos(th) * r;
    y = ySpread - r * 0.08;
    z = Math.sin(th) * r;
    a = (0.08 + Math.random() * 0.36) * Math.max(0.1, 1 - (r - 4.2) / 11);
    sz = 0.9 + Math.random() * 1.5;
  }
  extDustPos[i * 3 + 0] = x;
  extDustPos[i * 3 + 1] = y;
  extDustPos[i * 3 + 2] = z;
  extDustSize[i] = sz;
  extDustAlpha[i] = a;
}

const extDustGeo = new THREE.BufferGeometry();
extDustGeo.setAttribute('position', new THREE.BufferAttribute(extDustPos, 3));
extDustGeo.setAttribute('aSize', new THREE.BufferAttribute(extDustSize, 1));
extDustGeo.setAttribute('aAlpha', new THREE.BufferAttribute(extDustAlpha, 1));

const extDustMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uFade: { value: 1 },
    uBreath: { value: 0 },
    uDpr: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uMouseWorld: { value: new THREE.Vector3(999, 999, 999) },
    uPull: { value: 0 }
  },
  vertexShader: `
    attribute float aSize;
    attribute float aAlpha;
    uniform float uTime;
    uniform float uBreath;
    uniform float uDpr;
    uniform vec3 uMouseWorld;
    uniform float uPull;
    varying float vAlpha;
    void main() {
      vec3 p = position;
      float baseDist = length(p);
      float lagBreath = sin(uTime * 1.05 - 0.55 - max(0.0, baseDist - 3.6) * 0.32);
      float breathDisp = mix(uBreath, lagBreath * 0.55, smoothstep(4.2, 7.5, baseDist));
      p *= 1.0 + breathDisp * 0.068;

      // Micro-tremor organic stipple
      float t = uTime * 1.2 + p.x * 2.1 + p.z * 1.7;
      p.x += sin(t) * 0.025;
      p.y += cos(t * 0.85) * 0.025;

      vec4 worldPos = modelMatrix * vec4(p, 1.0);
      vec3 toMouse = uMouseWorld - worldPos.xyz;
      float d = length(toMouse);
      float stick = exp(-d * d * 0.16) * uPull;
      worldPos.xyz += toMouse * stick * 0.42;

      vec4 mvPos = viewMatrix * worldPos;
      vec4 centerMv = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vec3 rel = mvPos.xyz - centerMv.xyz;
      float radial = length(rel.xy);
      float behindMask = smoothstep(0.6, -1.8, rel.z);
      float coreShade = pow(clamp(1.0 - radial / 3.95, 0.0, 1.0), 1.65);
      float occ = 1.0 - behindMask * coreShade * 0.92;

      gl_Position = projectionMatrix * mvPos;
      float breathLum = 0.84 + (uBreath + 0.45) * 0.34;
      gl_PointSize = aSize * uDpr * (13.0 / max(1.0, -mvPos.z)) * (0.94 + (uBreath + 0.45) * 0.14);
      vAlpha = aAlpha * occ * breathLum + stick * 0.55;
    }
  `,
  fragmentShader: `
    uniform float uFade;
    varying float vAlpha;
    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float d = length(uv);
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.08, d);
      gl_FragColor = vec4(0.94, 0.93, 0.90, soft * vAlpha * uFade);
    }
  `
});
const extDust = new THREE.Points(extDustGeo, extDustMat);
extDust.renderOrder = 3;
exteriorGroup.add(extDust);

// 3D. Eerie Stark-White Singularity Beacon gleaming from within the cocoon (visible & clickable from any angle)
const beaconPos = new THREE.Vector3(0.55, -0.35, 0.45);
const beaconGroup = new THREE.Group();
beaconGroup.position.copy(beaconPos);
exteriorGroup.add(beaconGroup);

const beaconSpriteMat = new THREE.SpriteMaterial({
  map: pinholeTex,
  color: 0xffffff,
  transparent: true,
  opacity: 0.96,
  depthTest: false,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const beaconSprite = new THREE.Sprite(beaconSpriteMat);
beaconSprite.scale.set(1.75, 1.75, 1);
beaconSprite.renderOrder = 10;
beaconGroup.add(beaconSprite);

const beaconRingPts = [];
for (let i = 0; i < 64; i++) {
  const a = (i / 64) * Math.PI * 2;
  beaconRingPts.push(new THREE.Vector3(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0));
}
const beaconRingGeo = new THREE.BufferGeometry().setFromPoints(beaconRingPts);
const beaconRingMat = new THREE.LineBasicMaterial({
  color: 0xf0ede6,
  transparent: true,
  opacity: 0.55,
  depthTest: false,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const beaconRing = new THREE.LineLoop(beaconRingGeo, beaconRingMat);
beaconRing.renderOrder = 10;
beaconGroup.add(beaconRing);

// Invisible clickable hit sphere (generous radius around the white pinhole + core)
const beaconHitGeo = new THREE.SphereGeometry(1.5, 16, 12);
const beaconHitMat = new THREE.MeshBasicMaterial({ visible: false });
const beaconHitMesh = new THREE.Mesh(beaconHitGeo, beaconHitMat);
beaconGroup.add(beaconHitMesh);

// =========================================================================
// 4. INTERIOR: 40,000+ STIPPLE ECCENTRIC VORTEX COCOON (Inspired by Ref 2)
// =========================================================================
const interiorGroup = new THREE.Group();
interiorGroup.visible = false;
scene.add(interiorGroup);

// Eccentric Vortex Eye axis (upper-right) & Overexposed Rift axis (lower-left)
const VORTEX_DIR = new THREE.Vector3(0.38, 0.42, -0.82).normalize();
const RIFT_DIR = new THREE.Vector3(-0.44, -0.45, -0.77).normalize();

// Build orthonormal basis around VORTEX_DIR
const vUp = new THREE.Vector3(0, 1, 0);
const vRight = new THREE.Vector3().crossVectors(vUp, VORTEX_DIR).normalize();
const vOrthoUp = new THREE.Vector3().crossVectors(VORTEX_DIR, vRight).normalize();

// Build orthonormal basis around RIFT_DIR
const rRight = new THREE.Vector3().crossVectors(vUp, RIFT_DIR).normalize();
const rOrthoUp = new THREE.Vector3().crossVectors(RIFT_DIR, rRight).normalize();

const INT_COUNT = 42000;
const intPos = new Float32Array(INT_COUNT * 3);
const intSize = new Float32Array(INT_COUNT);
const intAlpha = new Float32Array(INT_COUNT);
const intKind = new Float32Array(INT_COUNT); // 0=vortex spiral, 1=eccentric rings, 2=rift core, 3=near spores
const intPhase = new Float32Array(INT_COUNT);

const pTmp = new THREE.Vector3();

for (let i = 0; i < INT_COUNT; i++) {
  let sz = 1.1, al = 0.5, kind = 0;

  if (i < 17000) {
    // 4A. Tight eccentric logarithmic spiral arms converging into the Vortex Eye
    kind = 0;
    const arm = i % 11;
    const u = Math.pow(Math.random(), 0.72); // denser near vortex eye
    const polarAngle = 0.04 + u * 2.15;      // angular distance from VORTEX_DIR (radians)
    const twist = arm * ((Math.PI * 2) / 11) + Math.log(polarAngle + 0.08) * 3.8;
    // Slight eccentric oval squash + fine etching stipple jitter
    const jitterA = (Math.random() - 0.5) * (0.04 + u * 0.14);
    const jitterP = (Math.random() - 0.5) * (0.025 + u * 0.08);
    const pa = polarAngle + jitterP;
    const az = twist + jitterA;
    const r = 24.0 + (Math.random() - 0.5) * 1.4;

    const sinP = Math.sin(pa);
    const cosP = Math.cos(pa);
    // Slight elliptical eccentricity (like Ref 2's tilted spiral ellipses)
    const ex = Math.cos(az) * sinP * 1.08;
    const ey = Math.sin(az) * sinP * 0.88;

    pTmp.copy(VORTEX_DIR).multiplyScalar(cosP)
      .addScaledVector(vRight, ex)
      .addScaledVector(vOrthoUp, ey)
      .normalize()
      .multiplyScalar(r);

    al = (0.28 + Math.random() * 0.65) * (1.0 - u * 0.55);
    sz = 1.0 + Math.random() * 1.5;

  } else if (i < 31000) {
    // 4B. Enclosing eccentric concentric bands + eerie sawtooth micro-ripples across full 360°
    kind = 1;
    const band = Math.floor(Math.random() * 26);
    const basePhi = ((band + 0.5) / 26) * Math.PI;
    const az = Math.random() * Math.PI * 2;
    // Rhythmic etching sawtooth wobble along the rings (echoing Ref 2's left rim!)
    const sawtooth = Math.sin(az * 48.0 + band * 1.7) * 0.022;
    const jitter = (Math.random() - 0.5) * 0.045;
    const pa = Math.max(0.03, Math.min(Math.PI - 0.03, basePhi + sawtooth + jitter));
    const r = 25.5 + (Math.random() - 0.5) * 2.2;

    const sinP = Math.sin(pa);
    const cosP = Math.cos(pa);
    pTmp.copy(VORTEX_DIR).multiplyScalar(cosP)
      .addScaledVector(vRight, Math.cos(az) * sinP)
      .addScaledVector(vOrthoUp, Math.sin(az) * sinP)
      .normalize()
      .multiplyScalar(r);

    al = 0.14 + Math.random() * 0.44;
    sz = 0.85 + Math.random() * 1.3;

  } else if (i < 38500) {
    // 4C. Blazing overexposed stipple rift on the opposite lower-left wall (Ref 2 bottom-left)
    kind = 2;
    const spread = Math.pow(Math.random(), 2.2) * 0.62;
    const az = Math.random() * Math.PI * 2;
    const stretchX = Math.cos(az) * spread * 0.55;
    const stretchY = Math.sin(az) * spread * 1.45; // elongated bright fissure
    const r = 23.0 + (Math.random() - 0.5) * 2.0;

    pTmp.copy(RIFT_DIR)
      .addScaledVector(rRight, stretchX)
      .addScaledVector(rOrthoUp, stretchY)
      .normalize()
      .multiplyScalar(r);

    al = (0.35 + Math.random() * 0.65) * Math.max(0.15, 1.0 - spread * 1.4);
    sz = 1.1 + Math.random() * 1.9;

  } else {
    // 4D. Close floating claustrophobic dust spores inside the cocoon (R = 6..21)
    kind = 3;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    const r = 6.5 + Math.random() * 15.0;
    pTmp.set(
      r * Math.sin(ph) * Math.cos(th),
      r * Math.cos(ph),
      r * Math.sin(ph) * Math.sin(th)
    );
    al = 0.14 + Math.random() * 0.42;
    sz = 0.9 + Math.random() * 1.4;
  }

  intPos[i * 3 + 0] = pTmp.x;
  intPos[i * 3 + 1] = pTmp.y;
  intPos[i * 3 + 2] = pTmp.z;
  intSize[i] = sz;
  intAlpha[i] = al;
  intKind[i] = kind;
  intPhase[i] = Math.random() * 6.283;
}

const intPointsGeo = new THREE.BufferGeometry();
intPointsGeo.setAttribute('position', new THREE.BufferAttribute(intPos, 3));
intPointsGeo.setAttribute('aSize', new THREE.BufferAttribute(intSize, 1));
intPointsGeo.setAttribute('aAlpha', new THREE.BufferAttribute(intAlpha, 1));
intPointsGeo.setAttribute('aKind', new THREE.BufferAttribute(intKind, 1));
intPointsGeo.setAttribute('aPhase', new THREE.BufferAttribute(intPhase, 1));

const intPointsMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uFade: { value: 0 },
    uDpr: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uVortexDir: { value: VORTEX_DIR },
    uGazeDir: { value: new THREE.Vector3(0, 0, -1) },
    uConstrict: { value: 0 }
  },
  vertexShader: `
    attribute float aSize;
    attribute float aAlpha;
    attribute float aKind;
    attribute float aPhase;
    uniform float uTime;
    uniform float uDpr;
    uniform vec3 uVortexDir;
    uniform vec3 uGazeDir;
    uniform float uConstrict;
    varying float vAlpha;

    // Rodrigues rotation around arbitrary axis
    vec3 rotAxis(vec3 v, vec3 axis, float ang) {
      float c = cos(ang), s = sin(ang);
      return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
    }

    void main() {
      vec3 p = position;
      vec3 dir = normalize(p);

      // Hypnotic differential twist around the eccentric vortex axis
      float align = dot(dir, uVortexDir);
      float twistSpeed = (aKind < 0.5) ? (0.14 + max(0.0, align) * 0.26) : (aKind < 1.5 ? -0.045 : 0.03);
      float ang = uTime * twistSpeed * (1.0 + uConstrict * 1.45);
      p = rotAxis(p, uVortexDir, ang);

      // Unsettling high-frequency stipple tremor (amplifies during constriction)
      float jitterAmp = 0.04 + uConstrict * 0.24;
      float jt = uTime * (4.0 + uConstrict * 14.0) + aPhase * 13.0;
      p += vec3(sin(jt), cos(jt * 1.17), sin(jt * 0.83)) * jitterAmp;

      // Viscous gaze swirl distortion where the visitor looks
      vec3 dNow = normalize(p);
      float gDot = max(0.0, dot(dNow, normalize(uGazeDir)));
      float gInfluence = pow(gDot, 12.0);
      p = rotAxis(p, normalize(uGazeDir), gInfluence * (0.18 + sin(uTime * 1.8) * 0.04));

      // Press-and-hold constriction: cocoon closes inward around the viewer
      float scaleIn = 1.0 - uConstrict * (aKind > 2.5 ? 0.42 : 0.28);
      p *= scaleIn;

      vec4 mvPos = viewMatrix * modelMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mvPos;
      gl_PointSize = aSize * uDpr * (22.0 / max(2.0, -mvPos.z)) * (1.0 + gInfluence * 0.4 + uConstrict * 0.25);

      float flicker = 0.82 + 0.18 * sin(uTime * 3.1 + aPhase * 7.0);
      vAlpha = (aAlpha * flicker + gInfluence * 0.35 + uConstrict * 0.18);
    }
  `,
  fragmentShader: `
    uniform float uFade;
    varying float vAlpha;
    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float d = length(uv);
      if (d > 0.5) discard;
      // Crisp etched-dot falloff (less blurry, more silver-halide grain)
      float dotShape = smoothstep(0.5, 0.14, d);
      gl_FragColor = vec4(0.95, 0.94, 0.91, dotShape * clamp(vAlpha, 0.0, 0.95) * uFade);
    }
  `
});
const intPoints = new THREE.Points(intPointsGeo, intPointsMat);
interiorGroup.add(intPoints);

// 4E. Tangled Fine White Silk Arcs Overhead (fusing Ref 1's sticky fibers into Ref 2's vortex)
const intSilkVerts = [];
for (let s = 0; s < 140; s++) {
  const arm = s % 7;
  const startP = 0.08 + Math.random() * 0.8;
  const endP = startP + 0.7 + Math.random() * 1.4;
  const baseAz = arm * ((Math.PI * 2) / 7) + (Math.random() - 0.5) * 0.6;
  const r = 22.5 + Math.random() * 3.0;
  const segs = 22;
  let prevP = null;
  for (let k = 0; k <= segs; k++) {
    const u = k / segs;
    const pa = startP + u * (endP - startP);
    const az = baseAz + Math.log(pa + 0.12) * 3.1 + Math.sin(u * 6.0 + s) * 0.08;
    const sinP = Math.sin(pa), cosP = Math.cos(pa);
    const cur = new THREE.Vector3().copy(VORTEX_DIR).multiplyScalar(cosP)
      .addScaledVector(vRight, Math.cos(az) * sinP * 1.06)
      .addScaledVector(vOrthoUp, Math.sin(az) * sinP * 0.9)
      .normalize()
      .multiplyScalar(r);
    if (prevP) {
      intSilkVerts.push(prevP.x, prevP.y, prevP.z, cur.x, cur.y, cur.z);
    }
    prevP = cur;
  }
}
const intSilkGeo = new THREE.BufferGeometry();
intSilkGeo.setAttribute('position', new THREE.Float32BufferAttribute(intSilkVerts, 3));
const intSilkMat = new THREE.LineBasicMaterial({
  color: 0xeae7e0,
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending
});
const intSilkLines = new THREE.LineSegments(intSilkGeo, intSilkMat);
interiorGroup.add(intSilkLines);

// 4F. User-Woven Silk Boundaries ("以指织界" — organic multi-strand silk arcs, nodes & clinging spores)
const WEAVE_RADIUS = 21.4;
const weaveGroup = new THREE.Group();
interiorGroup.add(weaveGroup);

const wovenNodes = [];        // THREE.Vector3[] on sphere R = WEAVE_RADIUS
const wovenStrokes = [];      // Array of THREE.Vector3[] for ticket-card etching
const weaveMeshes = [];       // Disposable objects inside weaveGroup
const weaveNodeRings = [];    // Subtle concentric rings that face origin

const weavePrimaryMat = new THREE.LineBasicMaterial({
  color: 0xf6f4ee,
  transparent: true,
  opacity: 0.82,
  blending: THREE.AdditiveBlending
});
const weaveWhisperMat = new THREE.LineBasicMaterial({
  color: 0xd8d5ce,
  transparent: true,
  opacity: 0.34,
  blending: THREE.AdditiveBlending
});
const weaveSporeMat = new THREE.PointsMaterial({
  size: 0.38,
  map: pinholeTex,
  color: 0xf4f1ea,
  transparent: true,
  opacity: 0.78,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const weaveNodeRingGeo = new THREE.BufferGeometry().setFromPoints(
  Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0);
  })
);
const weaveNodeRingMat = new THREE.LineBasicMaterial({
  color: 0xebe8e0,
  transparent: true,
  opacity: 0.6,
  blending: THREE.AdditiveBlending
});
const weaveStarMat = new THREE.SpriteMaterial({
  map: pinholeTex,
  color: 0xffffff,
  transparent: true,
  opacity: 0.92,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});

function addWovenNodeVisual(pos) {
  const sp = new THREE.Sprite(weaveStarMat);
  sp.position.copy(pos);
  sp.scale.set(1.05, 1.05, 1);
  weaveGroup.add(sp);
  weaveMeshes.push(sp);

  const ring = new THREE.LineLoop(weaveNodeRingGeo, weaveNodeRingMat);
  ring.position.copy(pos);
  ring.lookAt(0, 0, 0);
  weaveGroup.add(ring);
  weaveMeshes.push(ring);
  weaveNodeRings.push(ring);
}

// Build an aesthetic multi-strand geodesic silk arc + clinging stipple spores between two sphere points
function addSilkArc(pA, pB, isBridge = false) {
  const segs = isBridge ? 14 : 24;
  const mainPts = [];
  const subVerts = [];
  const sporeVerts = [];

  const axis = new THREE.Vector3().crossVectors(pA, pB);
  const ortho = axis.lengthSq() > 1e-4 ? axis.normalize() : new THREE.Vector3(0, 1, 0);
  const arcDist = pA.distanceTo(pB);
  const bowAmp = Math.min(0.65, arcDist * 0.055);
  const phase = Math.random() * 6.28;

  let prevW1 = null, prevW2 = null;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    // Spherical slerp-like interpolation onto WEAVE_RADIUS
    const cur = new THREE.Vector3().lerpVectors(pA, pB, u).normalize().multiplyScalar(WEAVE_RADIUS);
    const env = Math.sin(u * Math.PI);
    const wave = Math.sin(u * Math.PI * 2.0 + phase) * bowAmp * 0.35 * env;
    const pMain = cur.clone().addScaledVector(ortho, wave);
    mainPts.push(pMain);

    if (!isBridge) {
      // Two whisper-thin organic silk companion threads bowing softly around the main arc
      const w1 = cur.clone().addScaledVector(ortho, env * (bowAmp * 0.9 + Math.sin(u * 9.0 + phase) * 0.14));
      const w2 = cur.clone().addScaledVector(ortho, -env * (bowAmp * 0.75 + Math.cos(u * 8.0 + phase) * 0.12));
      if (prevW1) {
        subVerts.push(prevW1.x, prevW1.y, prevW1.z, w1.x, w1.y, w1.z);
        subVerts.push(prevW2.x, prevW2.y, prevW2.z, w2.x, w2.y, w2.z);
      }
      prevW1 = w1;
      prevW2 = w2;

      // Clinging stipple dust spores along the silk thread
      if (i > 0 && i < segs && Math.random() < 0.72) {
        const sp = pMain.clone().addScaledVector(ortho, (Math.random() - 0.5) * bowAmp * 1.4);
        sporeVerts.push(sp.x, sp.y, sp.z);
      }
    }
  }

  const mainGeo = new THREE.BufferGeometry().setFromPoints(mainPts);
  const mainLine = new THREE.Line(mainGeo, isBridge ? weaveWhisperMat : weavePrimaryMat);
  weaveGroup.add(mainLine);
  weaveMeshes.push(mainLine);

  if (subVerts.length > 0) {
    const subGeo = new THREE.BufferGeometry();
    subGeo.setAttribute('position', new THREE.Float32BufferAttribute(subVerts, 3));
    const subLines = new THREE.LineSegments(subGeo, weaveWhisperMat);
    weaveGroup.add(subLines);
    weaveMeshes.push(subLines);
  }
  if (sporeVerts.length > 0) {
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute('position', new THREE.Float32BufferAttribute(sporeVerts, 3));
    const spPts = new THREE.Points(spGeo, weaveSporeMat);
    weaveGroup.add(spPts);
    weaveMeshes.push(spPts);
  }
}

function clearWovenBoundaries() {
  for (const obj of weaveMeshes) {
    weaveGroup.remove(obj);
    if (obj.geometry && obj.geometry !== weaveNodeRingGeo) {
      obj.geometry.dispose();
    }
  }
  weaveMeshes.length = 0;
  weaveNodeRings.length = 0;
  wovenNodes.length = 0;
  wovenStrokes.length = 0;
  activeStroke = null;
  clearWeaveBtn.hidden = true;
}

// =========================================================================
// 5. CAMERA CONTROLLER, TRANSITION & VISCOUS INTERACTION
// =========================================================================
let mode = 'exterior'; // 'exterior' | 'interior'
let interiorMix = 0;
let targetMix = 0;

let extYaw = 0.25;
let extPitch = 0.12;
let extDist = 13.0;
let targetExtYaw = 0.25;
let targetExtPitch = 0.12;
let targetExtDist = 13.0;

// Start Interior facing right toward the eerie Eccentric Vortex & Rift composition!
let intYaw = 0.15;
let intPitch = 0.08;
let intFov = 70;
let targetIntYaw = 0.15;
let targetIntPitch = 0.08;
let targetIntFov = 70;

let isDragging = false;
let isHolding = false;
let isWeavingMode = false;
let activeStroke = null;
let holdStartTime = 0;
let constrict = 0;
let lastX = 0, lastY = 0, dragTravel = 0;
let hoveringCore = false;
let mousePull = 0;

const ndc = new THREE.Vector2(0, 0);
const raycaster = new THREE.Raycaster();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const mouseWorld = new THREE.Vector3(999, 999, 999);
const mouseWorldSmooth = new THREE.Vector3(999, 999, 999);

function setWeavingMode(enabled) {
  isWeavingMode = enabled && mode === 'interior';
  toggleWeaveBtn.classList.toggle('is-active', isWeavingMode);
  toggleWeaveBtn.setAttribute('aria-pressed', String(isWeavingMode));
  toggleWeaveBtn.textContent = isWeavingMode ? '织界中 · 点击/划动' : '以指织界';
  renderer.domElement.classList.toggle('is-weaving', isWeavingMode);
  if (mode === 'interior') {
    tipEl.textContent = isWeavingMode
      ? '以指织界：点击落星连线 · 划动编织流丝 · 按 W 切回 360° 环视 · 拓印将保留你的星界'
      : '360° 拖拽环视偏心漩涡 · 按 W 开启「以指织界」画下星轨 · 长按感受收紧 · Esc 脱离';
  }
}

function getDomePointFromNdc() {
  raycaster.setFromCamera(ndc, camera);
  return raycaster.ray.direction.clone().normalize().multiplyScalar(WEAVE_RADIUS);
}

function setMode(nextMode) {
  if (mode === nextMode) return;
  mode = nextMode;
  targetMix = mode === 'interior' ? 1 : 0;
  audio.transitionTone(mode === 'interior');
  if (mode === 'interior') {
    toggleWeaveBtn.hidden = false;
    clearWeaveBtn.hidden = wovenNodes.length === 0 && wovenStrokes.length === 0;
    toggleViewBtn.hidden = false;
    centerPromptEl.classList.add('is-hidden');
    setWeavingMode(false);
    statusEl.textContent = '已坠入周天之茧内部，可切换「以指织界」点击或划出自己的星轨。';
  } else {
    setWeavingMode(false);
    toggleWeaveBtn.hidden = true;
    clearWeaveBtn.hidden = true;
    toggleViewBtn.hidden = true;
    centerPromptEl.classList.remove('is-hidden');
    tipEl.textContent = '拖拽环视呼吸的菌丝球茧 · 划过拉扯纤维 · 滚轮缩放 · 点击茧心白点进入 · M 静音';
    statusEl.textContent = '已脱离茧内，返回外观视角。';
  }
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  audio.unlock();
  ndc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
  ndc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
  isDragging = true;
  isHolding = true;
  holdStartTime = performance.now();
  lastX = e.clientX;
  lastY = e.clientY;
  dragTravel = 0;
  renderer.domElement.setPointerCapture(e.pointerId);

  if (mode === 'interior' && isWeavingMode && interiorMix > 0.7) {
    const pt = getDomePointFromNdc();
    activeStroke = [pt];
    wovenStrokes.push(activeStroke);
    clearWeaveBtn.hidden = false;
  }
});

window.addEventListener('pointermove', (e) => {
  ndc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
  ndc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;

  raycaster.setFromCamera(ndc, camera);
  if (mode === 'exterior' && interiorMix < 0.2) {
    // Raycast onto camera-facing plane at origin for viscous fiber pulling
    dragPlane.normal.copy(camera.position).normalize();
    dragPlane.constant = -2.2;
    raycaster.ray.intersectPlane(dragPlane, mouseWorld);
    mousePull = 1.0;

    const hits = raycaster.intersectObject(beaconHitMesh, false);
    hoveringCore = hits.length > 0;
    renderer.domElement.classList.toggle('is-hover-core', hoveringCore);
  } else if (hoveringCore) {
    hoveringCore = false;
    renderer.domElement.classList.remove('is-hover-core');
  }

  if (!isDragging) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;
  dragTravel += Math.hypot(dx, dy);

  if (mode === 'exterior') {
    targetExtYaw -= dx * 0.0052;
    targetExtPitch = Math.max(-0.85, Math.min(0.85, targetExtPitch + dy * 0.0048));
  } else if (isWeavingMode && activeStroke && interiorMix > 0.7) {
    // Fluid freehand silk weaving along the inner dome
    const pt = getDomePointFromNdc();
    const prevPt = activeStroke[activeStroke.length - 1];
    if (prevPt.distanceTo(pt) > 0.95) {
      addSilkArc(prevPt, pt, false);
      activeStroke.push(pt);
      // Spawn subtle wispy bridge threads to nearby woven nodes
      for (let i = 0; i < wovenNodes.length; i++) {
        const d = wovenNodes[i].distanceTo(pt);
        if (d > 1.2 && d < 6.2 && Math.random() < 0.35) {
          addSilkArc(wovenNodes[i], pt, true);
        }
      }
      if (activeStroke.length % 5 === 0) {
        addWovenNodeVisual(pt);
        wovenNodes.push(pt);
        audio.pluck(wovenNodes.length);
      }
    }
  } else {
    targetIntYaw -= dx * 0.0036;
    targetIntPitch = Math.max(-1.35, Math.min(1.35, targetIntPitch - dy * 0.0036));
  }
}, { passive: true });

window.addEventListener('pointerup', (e) => {
  isHolding = false;
  if (!isDragging) return;
  isDragging = false;
  ndc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
  ndc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;

  if (dragTravel < 7 && mode === 'exterior' && interiorMix < 0.2) {
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.intersectObject(beaconHitMesh, false).length > 0) {
      setMode('interior');
    }
  } else if (mode === 'interior' && isWeavingMode && interiorMix > 0.7) {
    if (dragTravel < 9) {
      // Crisp click-to-place star node & connect with multi-strand silk arc
      const pt = getDomePointFromNdc();
      addWovenNodeVisual(pt);
      if (wovenNodes.length > 0) {
        const prevNode = wovenNodes[wovenNodes.length - 1];
        addSilkArc(prevNode, pt, false);
        wovenStrokes.push([prevNode.clone(), pt.clone()]);
        // Whisper-thin mycelium bridges to up to 2 nearby older nodes
        let bridges = 0;
        for (let i = wovenNodes.length - 2; i >= 0 && bridges < 2; i--) {
          if (wovenNodes[i].distanceTo(pt) < 9.5) {
            addSilkArc(wovenNodes[i], pt, true);
            bridges++;
          }
        }
      }
      wovenNodes.push(pt);
      clearWeaveBtn.hidden = false;
      audio.pluck(wovenNodes.length);
    } else if (activeStroke && activeStroke.length > 1) {
      const endPt = activeStroke[activeStroke.length - 1];
      addWovenNodeVisual(endPt);
      wovenNodes.push(endPt);
      audio.pluck(wovenNodes.length);
    }
    activeStroke = null;
  }
});

window.addEventListener('pointercancel', () => {
  isDragging = false;
  isHolding = false;
  activeStroke = null;
});
window.addEventListener('pointerleave', () => {
  mousePull = 0;
});

renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (mode === 'exterior') {
    targetExtDist = Math.max(7.2, Math.min(20, targetExtDist + e.deltaY * 0.008));
  } else {
    targetIntFov = Math.max(46, Math.min(86, targetIntFov + e.deltaY * 0.03));
  }
}, { passive: false });

toggleWeaveBtn.addEventListener('click', () => setWeavingMode(!isWeavingMode));
clearWeaveBtn.addEventListener('click', clearWovenBoundaries);
toggleViewBtn.addEventListener('click', () => setMode('exterior'));
muteBtn.addEventListener('click', () => audio.toggleMute());

// =========================================================================
// 6. MONOCHROME STIPPLE ETCHING TICKET WALLET CARD (exhibition:ticket)
// =========================================================================
let creationId = null;

function renderEtchedCard() {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 480;
  const g = c.getContext('2d');

  // Pitch black etching ground
  g.fillStyle = '#030303';
  g.fillRect(0, 0, 360, 480);

  g.strokeStyle = 'rgba(235, 232, 224, 0.24)';
  g.lineWidth = 1;
  g.strokeRect(14, 14, 332, 452);

  // Miniature Reference-2 style eccentric stipple spiral print
  const cx = 180, cy = 200;
  const vx = 216, vy = 166;
  const seed = mode === 'interior' ? intYaw : extYaw;

  // Stipple rings
  for (let i = 0; i < 2200; i++) {
    const u = Math.random();
    const ang = Math.random() * Math.PI * 2;
    const rr = 14 + u * 116;
    const px = cx + Math.cos(ang) * rr + (Math.random() - 0.5) * 4;
    const py = cy + Math.sin(ang) * rr + (Math.random() - 0.5) * 4;
    const a = 0.08 + Math.random() * 0.42;
    g.fillStyle = `rgba(240, 237, 230, ${a.toFixed(2)})`;
    g.fillRect(px, py, 1.1, 1.1);
  }

  // Eccentric spiral arms converging into (vx, vy)
  for (let arm = 0; arm < 9; arm++) {
    g.beginPath();
    for (let s = 0; s < 64; s++) {
      const u = s / 64;
      const r = 4 + u * 88;
      const th = arm * ((Math.PI * 2) / 9) + seed + Math.log(u + 0.08) * 3.2;
      const px = vx + Math.cos(th) * r * 1.05;
      const py = vy + Math.sin(th) * r * 0.85;
      if (s === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokeStyle = 'rgba(245, 243, 238, 0.46)';
    g.lineWidth = 0.85;
    g.stroke();
  }

  // Project the visitor's hand-woven silk boundaries onto the etching card!
  if (wovenStrokes.length > 0) {
    g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    g.lineWidth = 1.25;
    for (const stroke of wovenStrokes) {
      if (stroke.length < 2) continue;
      g.beginPath();
      for (let i = 0; i < stroke.length; i++) {
        const p = stroke[i];
        const px = cx + (p.x / WEAVE_RADIUS) * 108;
        const py = cy - (p.y / WEAVE_RADIUS) * 108;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    for (const n of wovenNodes) {
      const nx = cx + (n.x / WEAVE_RADIUS) * 108;
      const ny = cy - (n.y / WEAVE_RADIUS) * 108;
      g.beginPath();
      g.arc(nx, ny, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Overexposed lower-left pinhole rift
  const rift = g.createRadialGradient(132, 252, 0, 132, 252, 26);
  rift.addColorStop(0, 'rgba(255,255,255,0.95)');
  rift.addColorStop(0.35, 'rgba(235,232,224,0.35)');
  rift.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rift;
  g.fillRect(104, 224, 56, 56);

  // Typography
  g.fillStyle = '#f0ede6';
  g.textAlign = 'center';
  g.font = '400 19px "Songti SC", "Noto Serif SC", serif';
  g.fillText('周天之茧 · 星蚀拓印', 180, 386);

  const deg = (((seed * 180) / Math.PI) % 360 + 360) % 360;
  g.fillStyle = 'rgba(235, 232, 224, 0.62)';
  g.font = '10.5px monospace';
  g.fillText(`${mode === 'interior' ? 'VORTEX INTERIOR' : 'MYCELIUM SHELL'} · ${deg.toFixed(1)}°`, 180, 412);

  g.fillStyle = 'rgba(235, 232, 224, 0.42)';
  g.font = '9.5px monospace';
  g.fillText('UNIT 01 · COGNITIVE BOUNDARY', 180, 438);

  return c.toDataURL('image/png');
}

function imprintCocoon() {
  audio.etchPing();
  if (!creationId) {
    creationId = globalThis.crypto?.randomUUID?.() ?? `zt-${Date.now()}-${Math.random()}`;
  }
  const imageUrl = renderEtchedCard();
  const description = mode === 'interior'
    ? '在周天之茧内部偏心点阵漩涡中，拓下的一枚黑白星蚀印记。'
    : '凝视缠绕生长的菌丝球茧，于虚空边界拓下的一枚黑白星蚀印记。';

  cardImgEl.src = imageUrl;
  meaningEl.textContent = description;
  walletStatusEl.textContent = window.parent !== window ? '正在收入票夹…' : '本地预览已完成拓印';
  resultEl.hidden = false;
  statusEl.textContent = '已完成黑白星蚀拓印';

  if (window.parent !== window) {
    const ticket = {
      id: creationId,
      title: '周天星蚀印',
      issuedAt: new Date().toISOString(),
      description,
      imageUrl
    };
    window.parent.postMessage({ type: 'exhibition:ticket', ticket }, window.location.origin);
  }
}

window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin || event.source !== window.parent) return;
  const data = event.data;
  if (data && data.type === 'exhibition:ticket-result' && data.id === creationId) {
    if (data.accepted) {
      walletStatusEl.textContent = data.persisted ? '已收入我的票夹' : '已暂存至当前页面票夹';
    } else if (data.reason === 'duplicate') {
      walletStatusEl.textContent = '该次拓印已在票夹中';
    }
  }
});

imprintBtn.addEventListener('click', imprintCocoon);
againBtn.addEventListener('click', () => {
  resultEl.hidden = true;
  creationId = null;
});

let spaceHeld = false;
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLButtonElement) return;
  if (e.key.toLowerCase() === 'm') {
    audio.toggleMute();
  } else if (e.key.toLowerCase() === 'w' && mode === 'interior') {
    setWeavingMode(!isWeavingMode);
  } else if (e.code === 'Space' && mode === 'interior') {
    e.preventDefault();
    spaceHeld = true;
  } else if (e.key === 'Escape') {
    if (!resultEl.hidden) {
      resultEl.hidden = true;
      creationId = null;
    } else if (mode === 'interior') {
      setMode('exterior');
    }
  } else if (e.key === 'Enter') {
    if (!resultEl.hidden) {
      resultEl.hidden = true;
      creationId = null;
    } else if (mode === 'exterior') {
      setMode('interior');
    } else {
      imprintCocoon();
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') spaceHeld = false;
});

// =========================================================================
// 7. ANIMATION LOOP
// =========================================================================
let prev = performance.now();
let elapsed = 0;
let raf = 0;

function animate(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  elapsed += dt;

  // Smooth fly-through transition
  const mixSpeed = reduceMotion ? 1 : 0.042;
  interiorMix += (targetMix - interiorMix) * mixSpeed;
  if (Math.abs(targetMix - interiorMix) < 0.001) interiorMix = targetMix;

  // Press-and-hold constriction in interior mode (disabled while actively weaving)
  const shouldConstrict = mode === 'interior' && !isWeavingMode && interiorMix > 0.7 && (
    spaceHeld || (isHolding && dragTravel < 12 && (now - holdStartTime) > 180)
  );
  const targetConstrict = shouldConstrict ? 1.0 : 0.0;
  constrict += (targetConstrict - constrict) * (shouldConstrict ? 0.032 : 0.055);
  audio.setTension(constrict);

  // Smooth angles
  if (!isDragging && !reduceMotion) {
    if (mode === 'exterior') targetExtYaw += dt * 0.055;
    else targetIntYaw += dt * 0.012;
  }
  extYaw += (targetExtYaw - extYaw) * 0.075;
  extPitch += (targetExtPitch - extPitch) * 0.075;
  extDist += (targetExtDist - extDist) * 0.075;

  intYaw += (targetIntYaw - intYaw) * 0.075;
  intPitch += (targetIntPitch - intPitch) * 0.075;
  intFov += (targetIntFov - intFov) * 0.075;

  const s = interiorMix * interiorMix * (3 - 2 * interiorMix);

  // Camera position: exterior orbit -> smoothly plunges into the dark cocoon core
  const ex = Math.cos(extPitch) * Math.sin(extYaw) * extDist;
  const ey = Math.sin(extPitch) * extDist;
  const ez = Math.cos(extPitch) * Math.cos(extYaw) * extDist;
  camera.position.set(ex * (1 - s), ey * (1 - s), ez * (1 - s));

  const lookOut = new THREE.Vector3(
    Math.cos(intPitch) * Math.sin(intYaw) * 20,
    Math.sin(intPitch) * 20,
    -Math.cos(intPitch) * Math.cos(intYaw) * 20
  );
  camera.lookAt(lookOut.x * s, lookOut.y * s, lookOut.z * s);

  const desiredFov = 46 * (1 - s) + (intFov - constrict * 12) * s;
  if (Math.abs(camera.fov - desiredFov) > 0.05) {
    camera.fov = desiredFov;
    camera.updateProjectionMatrix();
  }

  // Update Exterior Viscous Mycelium Cocoon (with organic biological breathing)
  const extFade = Math.max(0, 1 - s * 1.45);
  exteriorGroup.visible = extFade > 0.01;
  if (exteriorGroup.visible) {
    // Slow asymmetrical breath (~6s cycle: gentle inhale swell + deeper exhale relax)
    const rawBreath = reduceMotion ? 0.45 : Math.pow(0.5 + 0.5 * Math.sin(elapsed * 1.05 - 0.55), 1.45);
    const breathSigned = rawBreath - 0.45;

    mouseWorldSmooth.lerp(mouseWorld, 0.12);
    extFibersMat.uniforms.uTime.value = elapsed;
    extFibersMat.uniforms.uFade.value = extFade;
    extFibersMat.uniforms.uBreath.value = breathSigned;
    extFibersMat.uniforms.uMouseWorld.value.copy(mouseWorldSmooth);
    extFibersMat.uniforms.uPull.value += ((mousePull * (reduceMotion ? 0 : 1)) - extFibersMat.uniforms.uPull.value) * 0.08;

    extDustMat.uniforms.uTime.value = elapsed;
    extDustMat.uniforms.uFade.value = extFade;
    extDustMat.uniforms.uBreath.value = breathSigned;
    extDustMat.uniforms.uMouseWorld.value.copy(mouseWorldSmooth);
    extDustMat.uniforms.uPull.value = extFibersMat.uniforms.uPull.value;

    darkCoreMat.uniforms.uFade.value = extFade;
    darkCoreMesh.scale.setScalar(1.0 + breathSigned * 0.055);

    const pulse = 1 + breathSigned * 0.28 + (hoveringCore ? 0.4 : 0);
    beaconSprite.scale.set(1.75 * pulse, 1.75 * pulse, 1);
    beaconSpriteMat.opacity = Math.min(1, (0.86 + rawBreath * 0.22)) * extFade;
    beaconRing.lookAt(camera.position);
    beaconRing.scale.setScalar(1 + breathSigned * 0.22 + (hoveringCore ? 0.3 : 0));
    beaconRingMat.opacity = (hoveringCore ? 0.92 : (0.36 + rawBreath * 0.24)) * extFade;

    if (!reduceMotion) {
      exteriorGroup.rotation.y += dt * 0.025;
      exteriorGroup.rotation.z = Math.sin(elapsed * 0.25) * 0.04;
    }
  }

  // Update Interior Monochrome Stipple Vortex & User-Woven Silk Boundaries
  const intFade = Math.max(0, Math.min(1, (s - 0.2) / 0.8));
  interiorGroup.visible = intFade > 0.01;
  if (interiorGroup.visible) {
    intPointsMat.uniforms.uTime.value = reduceMotion ? 0 : elapsed;
    intPointsMat.uniforms.uFade.value = intFade;
    intPointsMat.uniforms.uConstrict.value = constrict;

    raycaster.setFromCamera(ndc, camera);
    intPointsMat.uniforms.uGazeDir.value.copy(raycaster.ray.direction).normalize();

    intSilkMat.opacity = (0.18 + constrict * 0.34) * intFade;
    weavePrimaryMat.opacity = (0.78 + constrict * 0.2) * intFade;
    weaveWhisperMat.opacity = (0.32 + constrict * 0.22) * intFade;
    weaveSporeMat.opacity = 0.78 * intFade;
    weaveNodeRingMat.opacity = 0.6 * intFade;
    weaveStarMat.opacity = 0.92 * intFade;
    weaveGroup.scale.setScalar(1.0 - constrict * 0.24);
    if (!reduceMotion) {
      intSilkLines.rotation.y += dt * (0.014 + constrict * 0.06);
      intSilkLines.rotation.z -= dt * 0.008;
    }
  }

  renderer.render(scene, camera);
  raf = requestAnimationFrame(animate);
}

raf = requestAnimationFrame(animate);

window.addEventListener('pagehide', () => {
  cancelAnimationFrame(raf);
  audio.dispose();
  pinholeTex.dispose();
  darkCoreGeo.dispose();
  darkCoreMat.dispose();
  extFibersGeo.dispose();
  extFibersMat.dispose();
  extDustGeo.dispose();
  extDustMat.dispose();
  beaconRingGeo.dispose();
  beaconRingMat.dispose();
  beaconHitGeo.dispose();
  beaconHitMat.dispose();
  intPointsGeo.dispose();
  intPointsMat.dispose();
  intSilkGeo.dispose();
  intSilkMat.dispose();
  clearWovenBoundaries();
  weavePrimaryMat.dispose();
  weaveWhisperMat.dispose();
  weaveSporeMat.dispose();
  weaveNodeRingGeo.dispose();
  weaveNodeRingMat.dispose();
  weaveStarMat.dispose();
  renderer.dispose();
});
