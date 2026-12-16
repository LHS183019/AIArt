import * as THREE from './three.module.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');
const cardImgEl = document.getElementById('card-image');
const meaningEl = document.getElementById('meaning');
const walletStatusEl = document.getElementById('wallet-status');
const toggleViewBtn = document.getElementById('toggle-view');
const imprintBtn = document.getElementById('imprint');
const muteBtn = document.getElementById('mute');
const againBtn = document.getElementById('again');
const centerPromptEl = document.getElementById('center-prompt');
const tipEl = document.getElementById('tip');

// ---- 1. Web Audio (deep cosmic drone + transition swell + harmonic chime) ----
function createCocoonAudio() {
  let ctx = null;
  let master = null;
  let filter = null;
  let muted = false;
  let started = false;

  function ensureStarted() {
    if (started || muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0.036;
    master.connect(ctx.destination);

    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300;
    filter.connect(master);

    [65.41, 98.0, 130.81, 196.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.5 : 0.2;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    });
    started = true;
  }

  function unlock() {
    if (!started) ensureStarted();
    if (ctx && ctx.state === 'suspended' && !muted) ctx.resume();
  }

  function swell(entering) {
    if (muted) return;
    unlock();
    if (!ctx || !master || !filter) return;
    const now = ctx.currentTime;
    filter.frequency.cancelScheduledValues(now);
    filter.frequency.setValueAtTime(filter.frequency.value, now);
    filter.frequency.exponentialRampToValueAtTime(entering ? 820 : 300, now + 1.2);
    const notes = entering ? [261.63, 392.0, 523.25] : [392.0, 261.63];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + idx * 0.12);
      g.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.12 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 2.0);
      osc.connect(g);
      g.connect(master);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 2.1);
    });
  }

  function chime() {
    if (muted) return;
    unlock();
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.08 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 1.4);
      osc.connect(g);
      g.connect(master);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 1.45);
    });
  }

  function toggleMute() {
    muted = !muted;
    muteBtn.textContent = muted ? '声音：关' : '声音：开';
    muteBtn.setAttribute('aria-pressed', String(muted));
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.036, ctx.currentTime, 0.08);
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

  return { unlock, swell, chime, toggleMute, dispose };
}

const audio = createCocoonAudio();

// ---- 2. Renderer & Scene ----
const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x030305, 1);
document.body.prepend(renderer.domElement);

const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 160);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

// Helper: radial glow sprite texture
function createGlowTexture(innerRgba, midRgba, outerRgba) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.28, midRgba);
  grad.addColorStop(0.65, outerRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const starTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(240,244,255,0.72)', 'rgba(180,205,245,0.16)');
const goldTex = createGlowTexture('rgba(255,250,235,1)', 'rgba(255,212,132,0.75)', 'rgba(255,168,72,0.16)');
const nebulaTex = createGlowTexture('rgba(195,215,255,0.14)', 'rgba(95,125,185,0.06)', 'rgba(30,40,70,0.0)');
const warmNebulaTex = createGlowTexture('rgba(255,222,165,0.14)', 'rgba(190,130,68,0.05)', 'rgba(60,35,18,0.0)');

// Helper: Fresnel gossamer mesh shader (matches the backlit translucent silk/mesh in reference)
function createGossamerMaterial(rimColorHex, innerColorHex, baseOpacity, gridFreq) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uRimColor: { value: new THREE.Color(rimColorHex) },
      uInnerColor: { value: new THREE.Color(innerColorHex) },
      uOpacity: { value: baseOpacity },
      uFade: { value: 1.0 },
      uTime: { value: 0 },
      uFreq: { value: gridFreq }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vPos;
      void main() {
        vPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uRimColor;
      uniform vec3 uInnerColor;
      uniform float uOpacity;
      uniform float uFade;
      uniform float uTime;
      uniform float uFreq;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vPos;
      void main() {
        float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndv, 2.2);
        // Subtle woven mesh moire pattern
        float weave1 = sin(vPos.x * uFreq + vPos.y * uFreq * 0.7 + uTime * 0.25);
        float weave2 = sin(vPos.z * uFreq - vPos.y * uFreq * 0.85 - uTime * 0.18);
        float mesh = 0.65 + 0.35 * abs(weave1 * weave2);
        vec3 col = mix(uInnerColor, uRimColor, fresnel);
        float alpha = (0.09 + fresnel * 0.82) * mesh * uOpacity * uFade;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}

// =========================================================================
// 3. EXTERIOR COCOON ARCHITECTURE (faithful to reference rendering)
// =========================================================================
const exteriorGroup = new THREE.Group();
scene.add(exteriorGroup);

// 3A. Outer Translucent Gossamer Shell (R = 5.15)
const outerShellGeo = new THREE.SphereGeometry(5.15, 64, 48);
const outerShellMat = createGossamerMaterial(0xdbe6f5, 0xffd596, 0.34, 6.2);
const outerShellMesh = new THREE.Mesh(outerShellGeo, outerShellMat);
exteriorGroup.add(outerShellMesh);

// 3B. Outer Structural Geodesic Frame (dark silver-graphite ribs)
const ribIco = new THREE.IcosahedronGeometry(5.24, 1);
const ribEdges = new THREE.EdgesGeometry(ribIco);
const ribMat = new THREE.LineBasicMaterial({ color: 0xbac4d4, transparent: true, opacity: 0.42 });
const ribLines = new THREE.LineSegments(ribEdges, ribMat);
exteriorGroup.add(ribLines);
ribIco.dispose();

// 3C. Outer Saraceno Spider-Web Filament Mesh (dense fine organic strands)
const webIco = new THREE.IcosahedronGeometry(5.05, 2);
const webPos = webIco.attributes.position;
const webNodes = [];
const wMap = new Map();
for (let i = 0; i < webPos.count; i++) {
  const x = webPos.getX(i), y = webPos.getY(i), z = webPos.getZ(i);
  const k = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
  if (!wMap.has(k)) {
    const v = new THREE.Vector3(x, y, z);
    v.multiplyScalar(0.95 + Math.random() * 0.09);
    v.x += (Math.random() - 0.5) * 0.25;
    v.y += (Math.random() - 0.5) * 0.25;
    v.z += (Math.random() - 0.5) * 0.25;
    wMap.set(k, webNodes.length);
    webNodes.push(v);
  }
}
const webVerts = [];
for (let i = 0; i < webNodes.length; i++) {
  for (let j = i + 1; j < webNodes.length; j++) {
    if (webNodes[i].distanceTo(webNodes[j]) < 2.25) {
      webVerts.push(webNodes[i].x, webNodes[i].y, webNodes[i].z, webNodes[j].x, webNodes[j].y, webNodes[j].z);
    }
  }
}
const webGeo = new THREE.BufferGeometry();
webGeo.setAttribute('position', new THREE.Float32BufferAttribute(webVerts, 3));
const webMat = new THREE.LineBasicMaterial({
  color: 0xe4ebf5,
  transparent: true,
  opacity: 0.24,
  blending: THREE.AdditiveBlending
});
const webLines = new THREE.LineSegments(webGeo, webMat);
exteriorGroup.add(webLines);
webIco.dispose();

// 3D. Inner Luminous Translucent Sphere (R = 3.35)
const innerShellGeo = new THREE.SphereGeometry(3.35, 56, 40);
const innerShellMat = createGossamerMaterial(0xffe1a8, 0xffb85c, 0.48, 9.5);
const innerShellMesh = new THREE.Mesh(innerShellGeo, innerShellMat);
exteriorGroup.add(innerShellMesh);

// 3E. Inner Intersecting Golden Star-Tracks & Orbital Dust
const goldenTracksGroup = new THREE.Group();
exteriorGroup.add(goldenTracksGroup);

const trackMaterials = [];
for (let k = 0; k < 20; k++) {
  const r = 3.25 + (k % 5) * 0.08;
  const pts = [];
  const segs = 96;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  const m = new THREE.LineBasicMaterial({
    color: k % 3 === 0 ? 0xfff0cc : 0xffc66e,
    transparent: true,
    opacity: k % 3 === 0 ? 0.55 : 0.34,
    blending: THREE.AdditiveBlending
  });
  trackMaterials.push(m);
  const loop = new THREE.LineLoop(g, m);
  loop.rotation.set(
    (Math.random() - 0.5) * Math.PI,
    (Math.random() - 0.5) * Math.PI,
    (Math.random() - 0.5) * Math.PI
  );
  goldenTracksGroup.add(loop);
}

// Golden star droplets on inner sphere
const innerStarCount = 460;
const innerStarPos = new Float32Array(innerStarCount * 3);
for (let i = 0; i < innerStarCount; i++) {
  const r = 2.5 + Math.random() * 1.15;
  const th = Math.random() * Math.PI * 2;
  const ph = Math.acos(2 * Math.random() - 1);
  innerStarPos[i * 3 + 0] = r * Math.sin(ph) * Math.cos(th);
  innerStarPos[i * 3 + 1] = r * Math.cos(ph);
  innerStarPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
}
const innerStarsGeo = new THREE.BufferGeometry();
innerStarsGeo.setAttribute('position', new THREE.BufferAttribute(innerStarPos, 3));
const innerStarsMat = new THREE.PointsMaterial({
  size: 0.2,
  map: goldTex,
  color: 0xffe4b0,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const innerStars = new THREE.Points(innerStarsGeo, innerStarsMat);
goldenTracksGroup.add(innerStars);

// 3F. Central Clickable Luminous Beacon (点击进入茧内)
const coreBeaconGroup = new THREE.Group();
exteriorGroup.add(coreBeaconGroup);

const coreGlowMat = new THREE.SpriteMaterial({
  map: goldTex,
  color: 0xfff6dc,
  transparent: true,
  opacity: 0.96,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const coreGlowSprite = new THREE.Sprite(coreGlowMat);
coreGlowSprite.scale.set(2.4, 2.4, 1);
coreBeaconGroup.add(coreGlowSprite);

const coreHaloPts = [];
for (let i = 0; i < 64; i++) {
  const a = (i / 64) * Math.PI * 2;
  coreHaloPts.push(new THREE.Vector3(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0));
}
const coreHaloGeo = new THREE.BufferGeometry().setFromPoints(coreHaloPts);
const coreHaloMat = new THREE.LineBasicMaterial({
  color: 0xffe6b3,
  transparent: true,
  opacity: 0.7,
  blending: THREE.AdditiveBlending
});
const coreHaloRing = new THREE.LineLoop(coreHaloGeo, coreHaloMat);
coreBeaconGroup.add(coreHaloRing);

// Invisible hit sphere for reliable clicking on the center beacon
const coreHitGeo = new THREE.SphereGeometry(1.15, 16, 12);
const coreHitMat = new THREE.MeshBasicMaterial({ visible: false });
const coreHitMesh = new THREE.Mesh(coreHitGeo, coreHitMat);
coreBeaconGroup.add(coreHitMesh);

// 3G. Gallery Floor Plinth & Suspension Cables (echoing the architectural exhibition space)
function createFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#060505';
  g.fillRect(0, 0, 512, 512);
  const warm = g.createRadialGradient(256, 256, 12, 256, 256, 240);
  warm.addColorStop(0, 'rgba(218, 166, 98, 0.42)');
  warm.addColorStop(0.45, 'rgba(130, 96, 56, 0.16)');
  warm.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = warm;
  g.fillRect(0, 0, 512, 512);

  // Subtle concentric & web shadow lines on the sand plinth
  g.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.beginPath();
    g.moveTo(256, 256);
    g.lineTo(256 + Math.cos(a) * 256, 256 + Math.sin(a) * 256);
    g.stroke();
  }
  g.strokeStyle = 'rgba(255, 224, 170, 0.18)';
  g.lineWidth = 2;
  g.strokeRect(18, 18, 476, 476);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const floorTex = createFloorTexture();
const floorGeo = new THREE.PlaneGeometry(13.5, 13.5);
const floorMat = new THREE.MeshBasicMaterial({
  map: floorTex,
  transparent: true,
  opacity: 0.9,
  depthWrite: false
});
const floorMesh = new THREE.Mesh(floorGeo, floorMat);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.position.y = -5.5;
exteriorGroup.add(floorMesh);

// Suspension cables
const cableVerts = [
  0, 5.2, 0, 0, 12, 0,
  -3.6, -3.7, 3.6, -5.8, -5.5, 5.8,
  3.6, -3.7, 3.6, 5.8, -5.5, 5.8,
  -3.6, -3.7, -3.6, -5.8, -5.5, -5.8,
  3.6, -3.7, -3.6, 5.8, -5.5, -5.8
];
const cableGeo = new THREE.BufferGeometry();
cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(cableVerts, 3));
const cableMat = new THREE.LineBasicMaterial({ color: 0x9aa4b2, transparent: true, opacity: 0.25 });
const cableLines = new THREE.LineSegments(cableGeo, cableMat);
exteriorGroup.add(cableLines);

// =========================================================================
// 4. INTERIOR 360° VAST PANORAMIC COSMOS (身处周天之中)
// =========================================================================
const interiorGroup = new THREE.Group();
interiorGroup.visible = false;
scene.add(interiorGroup);

// 4A. 3,600+ Deep-Space Stars + Tilted Milky Way Galactic Band
const totalStars = 3600;
const cosmosPos = new Float32Array(totalStars * 3);
const cosmosCol = new Float32Array(totalStars * 3);
const brightStars = []; // subset for interactive gaze constellation

const galacticTilt = new THREE.Euler(0.62, 0.25, -0.45);
const tmpV = new THREE.Vector3();

for (let i = 0; i < totalStars; i++) {
  const isMilkyWay = i < 1500;
  const r = 38 + Math.random() * 24;
  let theta = Math.random() * Math.PI * 2;
  let phi;
  if (isMilkyWay) {
    // Gaussian-like concentration near galactic equator
    const spread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.34;
    phi = Math.PI / 2 + spread;
  } else {
    phi = Math.acos(2 * Math.random() - 1);
  }
  tmpV.set(
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
  if (isMilkyWay) tmpV.applyEuler(galacticTilt);

  cosmosPos[i * 3 + 0] = tmpV.x;
  cosmosPos[i * 3 + 1] = tmpV.y;
  cosmosPos[i * 3 + 2] = tmpV.z;

  // Realistic subtle star temperatures (warm amber-ivory, pure white, pale celestial blue)
  const tint = Math.random();
  let cr = 1, cg = 1, cb = 1;
  if (tint < 0.34) {
    cr = 1.0; cg = 0.88; cb = 0.68;
  } else if (tint < 0.66) {
    cr = 0.78; cg = 0.89; cb = 1.0;
  } else {
    cr = 0.96; cg = 0.95; cb = 0.92;
  }
  const lum = isMilkyWay ? (0.45 + Math.random() * 0.55) : (0.35 + Math.random() * 0.65);
  cosmosCol[i * 3 + 0] = cr * lum;
  cosmosCol[i * 3 + 1] = cg * lum;
  cosmosCol[i * 3 + 2] = cb * lum;

  if (i % 18 === 0) {
    brightStars.push(tmpV.clone().normalize().multiplyScalar(32));
  }
}

const cosmosGeo = new THREE.BufferGeometry();
cosmosGeo.setAttribute('position', new THREE.BufferAttribute(cosmosPos, 3));
cosmosGeo.setAttribute('color', new THREE.BufferAttribute(cosmosCol, 3));
const cosmosMat = new THREE.PointsMaterial({
  size: 0.42,
  map: starTex,
  vertexColors: true,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const cosmosPoints = new THREE.Points(cosmosGeo, cosmosMat);
interiorGroup.add(cosmosPoints);

// 4B. Ethereal Milky Way Nebula Haze Sprites along the galactic plane
const nebulaSprites = [];
for (let i = 0; i < 28; i++) {
  const a = (i / 28) * Math.PI * 2;
  const r = 44;
  tmpV.set(Math.cos(a) * r, (Math.random() - 0.5) * 6, Math.sin(a) * r).applyEuler(galacticTilt);
  const m = new THREE.SpriteMaterial({
    map: i % 3 === 0 ? warmNebulaTex : nebulaTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sp = new THREE.Sprite(m);
  sp.position.copy(tmpV);
  const s = 18 + Math.random() * 14;
  sp.scale.set(s, s, 1);
  interiorGroup.add(sp);
  nebulaSprites.push(m);
}

// 4C. Enclosing Translucent Cocoon Membrane (BackSide GLSL shader with woven mesh, gaze lens & click wave)
const innerDomeGeo = new THREE.SphereGeometry(29.2, 64, 48);
const innerDomeMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.BackSide,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uFade: { value: 0 },
    uGazeDir: { value: new THREE.Vector3(0, 0, -1) },
    uPulseDir: { value: new THREE.Vector3(0, 0, -1) },
    uPulseAge: { value: 99.0 }
  },
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uFade;
    uniform vec3 uGazeDir;
    uniform vec3 uPulseDir;
    uniform float uPulseAge;
    varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      // Spherical coordinates for woven cocoon silk & astronomical graduations
      float lon = atan(d.z, d.x);
      float lat = asin(clamp(d.y, -1.0, 1.0));

      // Diagonal Saraceno silk weave pattern
      float w1 = abs(sin((lon * 18.0 + lat * 16.0) + uTime * 0.14));
      float w2 = abs(sin((lon * 18.0 - lat * 16.0) - uTime * 0.11));
      float silk = pow(1.0 - min(w1, w2), 8.0);

      // Subtle fine meridian & latitude grid baked onto the translucent fabric
      float fineLon = pow(1.0 - abs(sin(lon * 12.0)), 22.0);
      float fineLat = pow(1.0 - abs(sin(lat * 12.0)), 22.0);
      float grid = max(fineLon, fineLat);

      // Gaze spotlight illuminates the cocoon fabric where the visitor looks
      float gazeDot = max(0.0, dot(d, normalize(uGazeDir)));
      float gazeGlow = pow(gazeDot, 7.0);

      // Click harmonic wave sweeping across the 360° cocoon shell
      float angDist = acos(clamp(dot(d, normalize(uPulseDir)), -1.0, 1.0));
      float waveFront = uPulseAge * 1.65;
      float waveBand = exp(-pow((angDist - waveFront) * 5.2, 2.0)) * exp(-uPulseAge * 0.65);

      vec3 silverCol = vec3(0.76, 0.84, 0.94);
      vec3 goldCol = vec3(1.0, 0.82, 0.48);

      vec3 col = mix(silverCol, goldCol, clamp(grid * 0.7 + gazeGlow * 0.8 + waveBand, 0.0, 1.0));
      float alpha = (
        0.045
        + silk * (0.14 + gazeGlow * 0.32 + waveBand * 0.55)
        + grid * (0.12 + gazeGlow * 0.35 + waveBand * 0.45)
        + waveBand * 0.32
      ) * uFade;
      gl_FragColor = vec4(col, alpha);
    }
  `
});
const innerDomeMesh = new THREE.Mesh(innerDomeGeo, innerDomeMat);
interiorGroup.add(innerDomeMesh);

// 4D. Monumental Thick 3D Meridians, Latitudes & Golden Celestial Orbits (real TorusGeometry!)
const domeOrbitsGroup = new THREE.Group();
interiorGroup.add(domeOrbitsGroup);
const domeOrbitMats = [];
const domeOrbitGeos = [];

// 6 thick architectural meridian ribs (every 30 deg)
const meridianGeo = new THREE.TorusGeometry(26.2, 0.135, 10, 128);
domeOrbitGeos.push(meridianGeo);
for (let i = 0; i < 6; i++) {
  const isPrimary = i % 2 === 0;
  const m = new THREE.MeshBasicMaterial({
    color: isPrimary ? 0xe4c792 : 0x9aa8bc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  domeOrbitMats.push({ mat: m, maxOp: isPrimary ? 0.52 : 0.32 });
  const ring = new THREE.Mesh(meridianGeo, m);
  ring.rotation.y = (i / 6) * Math.PI;
  domeOrbitsGroup.add(ring);
}

// 5 thick horizontal latitude rings enclosing zenith to nadir
const latitudes = [-56, -28, 0, 28, 56];
for (const deg of latitudes) {
  const rad = (deg * Math.PI) / 180;
  const ringR = 26.2 * Math.cos(rad);
  const yPos = 26.2 * Math.sin(rad);
  const isEquator = deg === 0;
  const latGeo = new THREE.TorusGeometry(ringR, isEquator ? 0.16 : 0.105, 10, 128);
  domeOrbitGeos.push(latGeo);
  const m = new THREE.MeshBasicMaterial({
    color: isEquator ? 0xffd688 : 0xc4d0e0,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  domeOrbitMats.push({ mat: m, maxOp: isEquator ? 0.62 : 0.36 });
  const ring = new THREE.Mesh(latGeo, m);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = yPos;
  domeOrbitsGroup.add(ring);
}

// 6 tilted glowing golden celestial star-track tubes + gliding luminous orbs
const tiltedOrbitsGroup = new THREE.Group();
interiorGroup.add(tiltedOrbitsGroup);
const glidingOrbs = [];

for (let i = 0; i < 6; i++) {
  const r = 24.4 + (i % 3) * 0.7;
  const tubeGeo = new THREE.TorusGeometry(r, 0.058, 8, 128);
  domeOrbitGeos.push(tubeGeo);
  const m = new THREE.MeshBasicMaterial({
    color: i % 2 === 0 ? 0xffcf74 : 0xffe8b5,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  domeOrbitMats.push({ mat: m, maxOp: 0.44 });
  const holder = new THREE.Group();
  holder.rotation.set(0.45 + i * 0.42, i * 0.9, -0.3 + i * 0.25);
  holder.add(new THREE.Mesh(tubeGeo, m));

  // Add 2 gliding star-beads per tilted orbit
  for (let b = 0; b < 2; b++) {
    const sm = new THREE.SpriteMaterial({
      map: goldTex,
      color: 0xfff2cf,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sp = new THREE.Sprite(sm);
    sp.scale.set(1.35, 1.35, 1);
    holder.add(sp);
    glidingOrbs.push({ sprite: sp, mat: sm, r, phase: b * Math.PI + i * 1.1, speed: 0.16 + i * 0.03 });
  }
  tiltedOrbitsGroup.add(holder);
}

// 4E. Inner Foreground Saraceno Dewdrop Filaments (R = 18..24 for rich 3D parallax)
const innerWebVerts = [];
const innerDewPos = [];
for (let i = 0; i < 95; i++) {
  const r1 = 18 + Math.random() * 6.5;
  const th1 = Math.random() * Math.PI * 2;
  const ph1 = Math.acos(2 * Math.random() - 1);
  const p1 = new THREE.Vector3(r1 * Math.sin(ph1) * Math.cos(th1), r1 * Math.cos(ph1), r1 * Math.sin(ph1) * Math.sin(th1));
  innerDewPos.push(p1.x, p1.y, p1.z);
  // Anchor strand to nearest cocoon wall point
  const p2 = p1.clone().normalize().multiplyScalar(27.5);
  p2.x += (Math.random() - 0.5) * 4.5;
  p2.y += (Math.random() - 0.5) * 4.5;
  p2.z += (Math.random() - 0.5) * 4.5;
  innerWebVerts.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
}
const innerWebGeo = new THREE.BufferGeometry();
innerWebGeo.setAttribute('position', new THREE.Float32BufferAttribute(innerWebVerts, 3));
const innerWebMat = new THREE.LineBasicMaterial({
  color: 0xdde5f2,
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending
});
domeOrbitMats.push({ mat: innerWebMat, maxOp: 0.22 });
interiorGroup.add(new THREE.LineSegments(innerWebGeo, innerWebMat));

const innerDewGeo = new THREE.BufferGeometry();
innerDewGeo.setAttribute('position', new THREE.Float32BufferAttribute(innerDewPos, 3));
const innerDewMat = new THREE.PointsMaterial({
  size: 0.65,
  map: goldTex,
  color: 0xffebd0,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
domeOrbitMats.push({ mat: innerDewMat, maxOp: 0.78 });
interiorGroup.add(new THREE.Points(innerDewGeo, innerDewMat));

// 4F. Interactive Gaze Constellation Lines (connects nearest stars around cursor in Interior mode)
const MAX_GAZE_LINKS = 24;
const gazePositions = new Float32Array(MAX_GAZE_LINKS * 6);
const gazeGeo = new THREE.BufferGeometry();
gazeGeo.setAttribute('position', new THREE.BufferAttribute(gazePositions, 3));
gazeGeo.setDrawRange(0, 0);
const gazeMat = new THREE.LineBasicMaterial({
  color: 0xffe2a8,
  transparent: true,
  opacity: 0.48,
  blending: THREE.AdditiveBlending
});
const gazeLines = new THREE.LineSegments(gazeGeo, gazeMat);
interiorGroup.add(gazeLines);

// =========================================================================
// 5. CAMERA CONTROLLER, TRANSITION & INTERACTION
// =========================================================================
let mode = 'exterior'; // 'exterior' | 'interior'
let interiorMix = 0;   // 0 = exterior, 1 = interior
let targetMix = 0;

// Exterior orbit state
let extYaw = 0.35;
let extPitch = 0.08;
let extDist = 14.2;
let targetExtYaw = 0.35;
let targetExtPitch = 0.08;
let targetExtDist = 14.2;

// Interior panoramic look state
let intYaw = 0;
let intPitch = 0.15;
let intFov = 72;
let targetIntYaw = 0;
let targetIntPitch = 0.15;
let targetIntFov = 72;

let isDragging = false;
let downX = 0, downY = 0, lastX = 0, lastY = 0;
let dragTravel = 0;
let hoveringCore = false;

const ndc = new THREE.Vector2(0, 0);
const raycaster = new THREE.Raycaster();
const gazeDir = new THREE.Vector3();

function setMode(nextMode) {
  if (mode === nextMode) return;
  mode = nextMode;
  targetMix = mode === 'interior' ? 1 : 0;
  audio.swell(mode === 'interior');
  if (mode === 'interior') {
    toggleViewBtn.hidden = false;
    centerPromptEl.classList.add('is-hidden');
    tipEl.textContent = '360° 拖拽仰望周天穹顶 · 点击茧壁激起金色光波 · 移动指针编织星象 · Esc 退出茧内';
    statusEl.textContent = '已步入周天之茧内部 360 度全景星空。';
  } else {
    toggleViewBtn.hidden = true;
    centerPromptEl.classList.remove('is-hidden');
    tipEl.textContent = '拖拽旋转观察球壳 · 滚轮缩放 · 点击中心光点进入茧内 · M 静音';
    statusEl.textContent = '已返回周天之茧外观视角。';
  }
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  audio.unlock();
  isDragging = true;
  downX = lastX = e.clientX;
  downY = lastY = e.clientY;
  dragTravel = 0;
  renderer.domElement.setPointerCapture(e.pointerId);
});

window.addEventListener('pointermove', (e) => {
  ndc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
  ndc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;

  if (mode === 'exterior' && interiorMix < 0.2) {
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(coreHitMesh, false);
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
    targetExtPitch = Math.max(-0.55, Math.min(0.85, targetExtPitch + dy * 0.0045));
  } else {
    targetIntYaw -= dx * 0.0038;
    targetIntPitch = Math.max(-1.35, Math.min(1.35, targetIntPitch - dy * 0.0038));
  }
}, { passive: true });

window.addEventListener('pointerup', (e) => {
  if (!isDragging) return;
  isDragging = false;
  if (dragTravel < 7) {
    ndc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    ndc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    if (mode === 'exterior' && interiorMix < 0.2) {
      if (raycaster.intersectObject(coreHitMesh, false).length > 0) {
        setMode('interior');
      }
    } else if (mode === 'interior' && interiorMix > 0.7) {
      // Strike the cocoon wall: send a golden harmonic wave across the 360° woven shell
      innerDomeMat.uniforms.uPulseDir.value.copy(raycaster.ray.direction).normalize();
      innerDomeMat.uniforms.uPulseAge.value = 0.0;
      audio.chime();
    }
  }
});
window.addEventListener('pointercancel', () => { isDragging = false; });

renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (mode === 'exterior') {
    targetExtDist = Math.max(8.5, Math.min(22, targetExtDist + e.deltaY * 0.008));
  } else {
    targetIntFov = Math.max(46, Math.min(88, targetIntFov + e.deltaY * 0.03));
  }
}, { passive: false });

toggleViewBtn.addEventListener('click', () => setMode('exterior'));
muteBtn.addEventListener('click', () => audio.toggleMute());

// =========================================================================
// 6. TICKET WALLET INTEGRATION (exhibition:ticket)
// =========================================================================
let creationId = null;

function renderStarChartCard() {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 480;
  const g = c.getContext('2d');

  g.fillStyle = '#050508';
  g.fillRect(0, 0, 360, 480);

  g.strokeStyle = 'rgba(255, 224, 170, 0.32)';
  g.lineWidth = 1;
  g.strokeRect(14, 14, 332, 452);

  const cx = 180, cy = 205;
  // Soft golden cosmic glow
  const rad = g.createRadialGradient(cx, cy, 4, cx, cy, 130);
  rad.addColorStop(0, 'rgba(255, 222, 160, 0.35)');
  rad.addColorStop(0.5, 'rgba(174, 204, 236, 0.08)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rad;
  g.fillRect(20, 40, 320, 320);

  // Outer web & inner golden celestial rings
  [124, 102, 78, 52].forEach((r, idx) => {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.strokeStyle = idx % 2 === 1 ? 'rgba(255, 212, 132, 0.62)' : 'rgba(232, 236, 244, 0.28)';
    g.lineWidth = idx === 0 ? 1.4 : 0.9;
    if (idx === 2) g.setLineDash([5, 5]);
    else g.setLineDash([]);
    g.stroke();
  });
  g.setLineDash([]);

  // Starfield imprint
  const seedYaw = mode === 'interior' ? intYaw : extYaw;
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996 + seedYaw;
    const rr = 14 + Math.sqrt(i / 42) * 104;
    const sx = cx + Math.cos(a) * rr;
    const sy = cy + Math.sin(a) * rr;
    g.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 165, 0.9)' : 'rgba(240, 245, 255, 0.78)';
    g.beginPath();
    g.arc(sx, sy, i % 5 === 0 ? 2.1 : 1.1, 0, Math.PI * 2);
    g.fill();
  }

  g.fillStyle = '#f6f2e9';
  g.textAlign = 'center';
  g.font = '400 20px "Songti SC", "Noto Serif SC", serif';
  g.fillText('周天之茧 · 星轨拓印', 180, 386);

  const azDeg = (((seedYaw * 180) / Math.PI) % 360 + 360) % 360;
  g.fillStyle = 'rgba(255, 218, 152, 0.86)';
  g.font = '11px monospace';
  g.fillText(`${mode === 'interior' ? 'INTERIOR DOME' : 'EXTERIOR ORBIT'} · ${azDeg.toFixed(1)}°`, 180, 412);

  g.fillStyle = 'rgba(244, 241, 234, 0.5)';
  g.font = '10px sans-serif';
  g.fillText('UNIT 01 · ANCIENT COSMOLOGY', 180, 438);

  return c.toDataURL('image/png');
}

function imprintCocoon() {
  audio.chime();
  if (!creationId) {
    creationId = globalThis.crypto?.randomUUID?.() ?? `zt-${Date.now()}-${Math.random()}`;
  }
  const imageUrl = renderStarChartCard();
  const description = mode === 'interior'
    ? '步入周天之茧穹顶内部，于无垠星海与金色星轨间留下的观测印记。'
    : '于虚空之中仰望周天之茧，在光影交织的认知边界留下的观测印记。';

  cardImgEl.src = imageUrl;
  meaningEl.textContent = description;
  walletStatusEl.textContent = window.parent !== window ? '正在收入票夹…' : '本地预览已完成拓印';
  resultEl.hidden = false;
  statusEl.textContent = '已完成周天星轨拓印';

  if (window.parent !== window) {
    const ticket = {
      id: creationId,
      title: '周天星轨印',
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

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLButtonElement) return;
  if (e.key.toLowerCase() === 'm') {
    audio.toggleMute();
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

  // Smooth fly-through interpolation
  const mixSpeed = reduceMotion ? 1 : 0.045;
  interiorMix += (targetMix - interiorMix) * mixSpeed;
  if (Math.abs(targetMix - interiorMix) < 0.001) interiorMix = targetMix;

  // Smooth orbit / panoramic look angles
  if (!isDragging && !reduceMotion) {
    if (mode === 'exterior') targetExtYaw += dt * 0.075;
    else targetIntYaw += dt * 0.018;
  }
  extYaw += (targetExtYaw - extYaw) * 0.08;
  extPitch += (targetExtPitch - extPitch) * 0.08;
  extDist += (targetExtDist - extDist) * 0.08;

  intYaw += (targetIntYaw - intYaw) * 0.08;
  intPitch += (targetIntPitch - intPitch) * 0.08;
  intFov += (targetIntFov - intFov) * 0.08;

  // Smoothstep easing for cinematic camera fly-through
  const s = interiorMix * interiorMix * (3 - 2 * interiorMix);

  // Camera position: exterior orbit -> smoothly flies into (0, 0, 0)
  const ex = Math.cos(extPitch) * Math.sin(extYaw) * extDist;
  const ey = Math.sin(extPitch) * extDist;
  const ez = Math.cos(extPitch) * Math.cos(extYaw) * extDist;
  camera.position.set(ex * (1 - s), ey * (1 - s), ez * (1 - s));

  // Camera lookAt: exterior looks at (0,0,0), interior looks outward 360°
  const lookOut = new THREE.Vector3(
    Math.cos(intPitch) * Math.sin(intYaw) * 20,
    Math.sin(intPitch) * 20,
    -Math.cos(intPitch) * Math.cos(intYaw) * 20
  );
  camera.lookAt(lookOut.x * s, lookOut.y * s, lookOut.z * s);

  const desiredFov = 48 * (1 - s) + intFov * s;
  if (Math.abs(camera.fov - desiredFov) > 0.05) {
    camera.fov = desiredFov;
    camera.updateProjectionMatrix();
  }

  // Update Exterior visibility & fade
  const extFade = Math.max(0, 1 - s * 1.45);
  exteriorGroup.visible = extFade > 0.01;
  if (exteriorGroup.visible) {
    outerShellMat.uniforms.uTime.value = elapsed;
    outerShellMat.uniforms.uFade.value = extFade;
    innerShellMat.uniforms.uTime.value = elapsed;
    innerShellMat.uniforms.uFade.value = extFade;
    ribMat.opacity = 0.42 * extFade;
    webMat.opacity = 0.24 * extFade;
    innerStarsMat.opacity = 0.85 * extFade;
    floorMat.opacity = 0.9 * extFade;
    cableMat.opacity = 0.25 * extFade;
    for (let i = 0; i < trackMaterials.length; i++) {
      trackMaterials[i].opacity = (i % 3 === 0 ? 0.55 : 0.34) * extFade * (hoveringCore ? 1.3 : 1);
    }

    // Center beacon breathing & hover highlight
    const pulse = 1 + 0.14 * Math.sin(elapsed * 2.4) + (hoveringCore ? 0.35 : 0);
    coreGlowSprite.scale.set(2.3 * pulse, 2.3 * pulse, 1);
    coreGlowMat.opacity = 0.94 * extFade;
    coreHaloRing.lookAt(camera.position);
    coreHaloRing.scale.setScalar(1 + 0.12 * Math.sin(elapsed * 2.0) + (hoveringCore ? 0.25 : 0));
    coreHaloMat.opacity = (hoveringCore ? 0.95 : 0.55) * extFade;

    if (!reduceMotion) {
      goldenTracksGroup.rotation.y += dt * (hoveringCore ? 0.24 : 0.11);
      goldenTracksGroup.rotation.x += dt * 0.04;
      webLines.rotation.y -= dt * 0.025;
      ribLines.rotation.y -= dt * 0.025;
    }
  }

  // Update Interior 360° Vast Cosmos & Enclosing Cocoon Cathedral
  const intFade = Math.max(0, Math.min(1, (s - 0.22) / 0.78));
  interiorGroup.visible = intFade > 0.01;
  if (interiorGroup.visible) {
    cosmosMat.opacity = 0.96 * intFade;
    for (const m of nebulaSprites) m.opacity = 0.85 * intFade;
    for (const item of domeOrbitMats) item.mat.opacity = item.maxOp * intFade;
    gazeMat.opacity = 0.52 * intFade;

    // Update enclosing cocoon fabric shader (gaze lens + harmonic click wave)
    innerDomeMat.uniforms.uTime.value = elapsed;
    innerDomeMat.uniforms.uFade.value = intFade;
    if (innerDomeMat.uniforms.uPulseAge.value < 6.0) {
      innerDomeMat.uniforms.uPulseAge.value += dt;
    }

    // Update gliding star-beads along tilted golden orbits
    for (const orb of glidingOrbs) {
      const a = orb.phase + (reduceMotion ? 0 : elapsed * orb.speed);
      orb.sprite.position.set(Math.cos(a) * orb.r, Math.sin(a) * orb.r, 0);
      orb.mat.opacity = 0.88 * intFade;
    }

    if (!reduceMotion) {
      domeOrbitsGroup.rotation.y += dt * 0.016;
      tiltedOrbitsGroup.rotation.y -= dt * 0.028;
      tiltedOrbitsGroup.rotation.x += dt * 0.01;
      cosmosPoints.rotation.y += dt * 0.005;
    }

    // Interactive gaze spotlight & constellation links around pointer
    raycaster.setFromCamera(ndc, camera);
    innerDomeMat.uniforms.uGazeDir.value.copy(raycaster.ray.direction).normalize();
    gazeDir.copy(raycaster.ray.direction).normalize().multiplyScalar(32);
    const nearby = [];
    for (let i = 0; i < brightStars.length; i++) {
      const d = brightStars[i].distanceTo(gazeDir);
      if (d < 10.5) nearby.push({ p: brightStars[i], d });
    }
    nearby.sort((a, b) => a.d - b.d);
    const limit = Math.min(nearby.length, 7);
    let segCount = 0;
    for (let i = 0; i < limit && segCount < MAX_GAZE_LINKS; i++) {
      for (let j = i + 1; j < limit && segCount < MAX_GAZE_LINKS; j++) {
        if (nearby[i].p.distanceTo(nearby[j].p) < 11) {
          const idx = segCount * 6;
          gazePositions[idx + 0] = nearby[i].p.x;
          gazePositions[idx + 1] = nearby[i].p.y;
          gazePositions[idx + 2] = nearby[i].p.z;
          gazePositions[idx + 3] = nearby[j].p.x;
          gazePositions[idx + 4] = nearby[j].p.y;
          gazePositions[idx + 5] = nearby[j].p.z;
          segCount++;
        }
      }
    }
    gazeGeo.attributes.position.needsUpdate = true;
    gazeGeo.setDrawRange(0, segCount * 2);
  }

  renderer.render(scene, camera);
  raf = requestAnimationFrame(animate);
}

raf = requestAnimationFrame(animate);

window.addEventListener('pagehide', () => {
  cancelAnimationFrame(raf);
  audio.dispose();
  starTex.dispose();
  goldTex.dispose();
  nebulaTex.dispose();
  warmNebulaTex.dispose();
  floorTex.dispose();
  outerShellGeo.dispose();
  outerShellMat.dispose();
  ribEdges.dispose();
  ribMat.dispose();
  webGeo.dispose();
  webMat.dispose();
  innerShellGeo.dispose();
  innerShellMat.dispose();
  innerStarsGeo.dispose();
  innerStarsMat.dispose();
  coreHaloGeo.dispose();
  coreHaloMat.dispose();
  coreHitGeo.dispose();
  coreHitMat.dispose();
  floorGeo.dispose();
  floorMat.dispose();
  cableGeo.dispose();
  cableMat.dispose();
  cosmosGeo.dispose();
  cosmosMat.dispose();
  innerDomeGeo.dispose();
  innerDomeMat.dispose();
  innerWebGeo.dispose();
  innerDewGeo.dispose();
  for (const g of domeOrbitGeos) g.dispose();
  gazeGeo.dispose();
  gazeMat.dispose();
  renderer.dispose();
});
