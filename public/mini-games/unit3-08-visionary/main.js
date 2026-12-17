import * as T from '../game-01/three.module.js';
import { company, MIRROR_DELAY } from './figure.js';
import { composite } from './shader.js';
const $ = (s) => document.querySelector(s);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.08, 96);
const shell = new T.Scene(),
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const canvas = $('#room'),
  ctx = canvas.getContext('webgl2', { alpha: false, antialias: false });
if (!ctx) {
  $('#fallback').hidden = false;
  throw new Error('WebGL2 unavailable');
}
const renderer = new T.WebGLRenderer({ canvas, context: ctx, alpha: false });
renderer.autoClear = false;
renderer.setClearColor(0, 0);
const layer = new T.WebGLRenderTarget(1, 1, { depthBuffer: true });
const drawActors = company(scene);
function script() {
  const cn = document.createElement('canvas');
  cn.width = cn.height = 512;
  const g = cn.getContext('2d');
  g.strokeStyle = 'white';
  g.lineWidth = 2.1;
  let seed = 493;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 64; i++) {
    g.save();
    g.translate((i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 32);
    g.beginPath();
    g.moveTo(0, -24);
    g.lineTo(0, 24);
    for (let k = 0; k < 4; k++) {
      const y = rand() * 30 - 15;
      g.moveTo(0, y);
      g.lineTo((k % 2 ? 1 : -1) * (6 + rand() * 10), y + rand() * 20 - 10);
    }
    g.stroke();
    g.beginPath();
    g.arc(0, rand() * 22 - 11, 6 + rand() * 9, rand() * 2, 4 + rand() * 2.2);
    g.stroke();
    g.restore();
  }
  return new T.CanvasTexture(cn);
}
const U = {};
for (const [k, value] of Object.entries({
  people: layer.texture,
  runes: script(),
  center: new T.Vector2(),
  size: new T.Vector2(),
  feet: new T.Vector2(),
  time: 0,
  age: 0,
  lens: 1,
  soften: 0,
  origin: 0,
  stress: 0,
  rupture: 0,
}))
  U[k] = { value };
shell.add(
  new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: composite,
      depthTest: false,
      depthWrite: false,
    }),
  ),
);
let w, h, aspect, lens, wide;
function resize() {
  w = innerWidth;
  h = innerHeight;
  if (!w || !h) return;
  aspect = w / h;
  wide = w > 740 || h < 570;
  lens = Math.min(1.04, Math.max(0.53, aspect * 0.88));
  if (!wide && state === 'intro') lens = Math.min(0.57, lens);
  const d = Math.min(devicePixelRatio, 1600 / w, 1100 / h);
  renderer.setSize(Math.round(w * d), Math.round(h * d), false);
  layer.setSize(canvas.width, canvas.height);
  U.size.value.set(canvas.width, canvas.height);
  U.lens.value = lens;
  camera.aspect = aspect;
  camera.fov = (2 * Math.atan(0.5 / lens) * 180) / Math.PI;
  camera.updateProjectionMatrix();
}
const duration = 190;
const endingStart = 150;
const cueRate = (240 - endingStart) / (duration - endingStart);
for (const t of [30, 45, endingStart + (180 - endingStart) / cueRate]) {
  const mark = document.createElement('span');
  mark.style.left = (100 * t) / duration + '%';
  $('#progress').append(mark);
}
// Compress only the last 90 seconds of cues. Walking, mirror lag and echoes use real time.
function cueTime() {
  return elapsed <= endingStart ? elapsed : endingStart + (elapsed - endingStart) * cueRate;
}
const preference = matchMedia('(prefers-reduced-motion:reduce)');
let soft = preference.matches,
  sound = false,
  state = 'intro',
  elapsed = 0,
  last = 0,
  previousPhase = -1;
let avatar,
  past,
  stress = 0,
  steps = 0,
  ticketOpen = false,
  creationId = null,
  endSnapshot = null;
const phaseNames = ['迟映', '附着', '裂变', '暗影'];
const ticketOverlay = $('#ticket-overlay'),
  ticketImg = $('#ticket-img'),
  ticketDesc = $('#ticket-desc'),
  ticketStatus = $('#ticket-status'),
  ticketClose = $('#ticket-close'),
  collectBtn = $('#collect'),
  collectScreenBtn = $('#collect-screen');
const pressed = new Set();
const joy = { x: 0, z: 0 };
function currentPhaseIndex() {
  const n = Math.floor(elapsed);
  return n < 30 ? 0 : n < 45 ? 1 : cueTime() < 180 ? 2 : 3;
}
function reset() {
  avatar = { x: -0.82, z: 1.47, yaw: Math.PI, stride: 0, pace: 0, time: 0 };
  past = [{ ...avatar }];
  elapsed = stress = steps = 0;
  previousPhase = -1;
}
function clearInput() {
  pressed.clear();
  joy.x = joy.z = 0;
  $('#pad b').style.transform = '';
}
function sample(lag) {
  const target = elapsed - lag;
  if (!lag) return avatar;
  if (target <= past[0].time) return past[0];
  let left = 0,
    right = past.length - 1;
  while (right - left > 1) {
    const mid = (left + right) >> 1;
    if (past[mid].time < target) left = mid;
    else right = mid;
  }
  const a = past[left],
    b = past[right],
    u = (target - a.time) / (b.time - a.time || 1);
  const p = {};
  for (const key of ['x', 'z', 'stride', 'yaw', 'pace']) p[key] = a[key] + (b[key] - a[key]) * u;
  return p;
}
function advance(dt) {
  const p = avatar;
  let x =
    joy.x +
    Number(pressed.has('KeyD') || pressed.has('ArrowRight')) -
    Number(pressed.has('KeyA') || pressed.has('ArrowLeft'));
  let z =
    joy.z +
    Number(pressed.has('KeyS') || pressed.has('ArrowDown')) -
    Number(pressed.has('KeyW') || pressed.has('ArrowUp'));
  const len = Math.max(1, Math.hypot(x, z));
  x /= len;
  z /= len;
  if (x || z) {
    const angle = Math.atan2(x, z) - p.yaw;
    p.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 12));
  }
  const clamp = (v) => Math.max(-3.65, Math.min(3.65, v));
  const nextX = clamp(p.x + x * 1.65 * dt),
    nextZ = clamp(p.z + z * 1.65 * dt);
  const dist = Math.hypot(nextX - p.x, nextZ - p.z);
  const beat = Math.floor((p.stride + 1.57) / Math.PI);
  p.x = nextX;
  p.z = nextZ;
  p.stride += dist * 4.83;
  p.pace += (Math.min(1, dist / (dt * 1.61 || 1)) - p.pace) * (1 - Math.exp(-dt * 16));
  if (beat !== Math.floor((p.stride + 1.57) / Math.PI)) {
    steps++;
    stepSound(p.x / 4);
    stress = 1;
  }
  stress *= Math.exp(-dt * 6);
  elapsed = Math.min(duration, elapsed + dt);
  p.time = elapsed;
  past.push({ ...p });
  while (past.length > 2 && past[1].time < elapsed - 14) past.shift();
}
const audioButton = $('#audio');
let ac,
  master,
  music,
  hiss,
  band,
  noisePan,
  voices = [],
  stepBuffer;
function openAudio() {
  if (!sound || state !== 'run' || !window.AudioContext) return;
  if (!ac) {
    ac = new AudioContext();
    master = ac.createGain();
    master.gain.value = 0;
    master.connect(ac.destination);
    // Hiss is continuous in the buffer. A soft envelope opens only at selected fractures.
    const source = ac.createBufferSource();
    source.buffer = ac.createBuffer(1, 2 * ac.sampleRate, ac.sampleRate);
    const samples = source.buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    source.loop = true;
    band = ac.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2600;
    band.Q.value = 1.3;
    hiss = ac.createGain();
    hiss.gain.value = 0;
    noisePan = ac.createStereoPanner();
    source.connect(band).connect(hiss).connect(noisePan).connect(master);
    source.start();
    music = ac.createGain();
    music.connect(master);
    for (let i = 0; i < 8; i++) {
      const tone = ac.createOscillator(),
        pan = ac.createStereoPanner(),
        volume = ac.createGain();
      tone.frequency.value = [49, 73.4, 98.3, 146.3, 196.6, 222, 292.9, 391.5][i];
      tone.type = i === 3 || i === 6 ? 'triangle' : 'sine';
      volume.gain.value = 0.001;
      tone.connect(volume).connect(pan).connect(music);
      tone.start();
      voices.push({ pan, volume, tone });
    }
    stepBuffer = ac.createBuffer(1, Math.round(ac.sampleRate * 0.57), ac.sampleRate);
    const data = stepBuffer.getChannelData(0);
    let n = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ac.sampleRate;
      n = n * 0.9 + (Math.random() - 0.5) * 0.1;
      data[i] =
        (Math.sin(390 * t + 2 * Math.sin(t * 40)) * 0.29 + n * 2.2) *
        Math.min(1, t * 150) *
        Math.exp(-t * 10);
    }
  }
  ac.resume().catch(() => {});
  master.gain.setTargetAtTime(0.34, ac.currentTime, 0.23);
}
// Direct step plus four reflections. Each loses treble and travels further back.
const echoGains = [0.68, 0.34, 0.21, 0.13, 0.078];
function stepSound(p) {
  if (!ac || !sound) return;
  const start = ac.currentTime;
  echoGains.forEach((level, i) => {
    const src = ac.createBufferSource();
    const pan = ac.createStereoPanner();
    const gain = ac.createGain();
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = [8200, 3600, 2100, 1300, 800][i];
    src.buffer = stepBuffer;
    pan.pan.value = (i % 2 ? -p : p) * (1 - i * 0.13);
    gain.gain.value = level;
    src.connect(filter).connect(gain).connect(pan).connect(master);
    src.start(start + i * MIRROR_DELAY);
  });
}
// A quiet, slowly shifting score. The high line enters between long sustained fifths.
const phrases = [
  [49, 73.42, 98, 146.83, 196, 293.66, 392, 440],
  [49, 73.42, 116.54, 146.83, 196, 233.08, 349.23, 392],
  [43.65, 65.41, 98, 130.81, 174.61, 261.63, 329.63, 392],
  [46.25, 69.3, 98, 138.59, 185, 233.08, 277.18, 369.99],
];
// The same non-periodic cue bends the room and sweeps the noise filter.
const breaks = [
  [52, 1.1],
  [70, 1.45],
  [89, 1.25],
  [98, 0.95],
  [119, 1.9],
  [132, 1.1],
  [147, 2.4],
  [160, 1.5],
  [164, 0.92],
  [177, 2.5],
  [187, 1.3],
  [199, 2.2],
  [206, 1.2],
  [215, 2.8],
  [220, 1.4],
  [229, 3.1],
];
function rupture(t) {
  for (const [start, length] of breaks) {
    const phase = (t - start) / length;
    if (phase >= 0 && phase < 1) return Math.sin(Math.PI * phase) ** 2;
  }
  return 0;
}
function mix() {
  if (!sound || !ac) return;
  const at = ac.currentTime;
  const bar = Math.floor(cueTime() / 12);
  const chord = phrases[[0, 1, 2, 0, 3, 1, 0, 2][bar % 8]];
  const pressure = Math.max(0, Math.min(1, (elapsed - 45) / 32));
  const fade = Math.min(1, elapsed / 5, (duration - elapsed) / 7);
  const burst = rupture(cueTime());
  const depth = Math.min(1, cueTime() / 180);
  hiss.gain.setTargetAtTime(fade * burst * (0.055 + 0.097 * depth) * (soft ? 0.43 : 1), at, 0.052);
  band.frequency.setTargetAtTime(1650 + burst * 1670 + 460 * Math.sin(elapsed * 3.9), at, 0.043);
  noisePan.pan.setTargetAtTime(0.65 * Math.sin(elapsed * 2.35), at, 0.08);
  music.gain.setTargetAtTime(fade * (1 - 0.43 * avatar.pace - 0.19 * stress), at, 0.16);
  voices.forEach(({ pan, volume, tone }, i) => {
    const angle = (i * Math.PI) / 4 + elapsed * 0.14;
    const drift = (i > 2 ? pressure * 6 : 1.4) * Math.sin(angle + elapsed * 0.32);
    const breath = 0.67 + 0.33 * Math.sin(angle + elapsed * 0.42);
    const note = i < 5 ? 1 : Math.pow(Math.max(0, Math.sin(elapsed * 0.53 - i * 1.85)), 3);
    const gain = [0.052, 0.036, 0.031, 0.022, 0.016, 0.019, 0.011, 0.008][i];
    pan.pan.setTargetAtTime(0.78 * Math.sin(angle), at, 0.2);
    tone.frequency.setTargetAtTime(chord[i], at, i < 5 ? 1.25 : 0.35);
    tone.detune.setTargetAtTime(drift, at, 0.18);
    volume.gain.setTargetAtTime(gain * breath * note * (cueTime() < 180 ? 1 : 0.64), at, 0.14);
  });
}
function silence() {
  if (ac) {
    const old = ac;
    master.gain.setTargetAtTime(0, old.currentTime, 0.018);
    ac = null;
    voices = [];
    setTimeout(() => old.close().catch(() => {}), 130);
  }
}
function labels() {
  $('#soft').setAttribute('aria-pressed', soft);
  $('#soft').textContent = soft ? '已减弱动态' : '减弱动态';
  $('#listen').textContent = sound ? '关闭配乐与脚步回声' : '开启配乐与脚步回声';
  $('#listen').setAttribute('aria-pressed', sound);
  audioButton.setAttribute('aria-pressed', sound);
  audioButton.textContent = sound ? '声音 · 开' : '声音 · 关';
  U.soften.value = +soft;
}
function captureRoomFrame() {
  paint();
  const snap = document.createElement('canvas');
  snap.width = 308;
  snap.height = 276;
  const g = snap.getContext('2d');
  g.fillStyle = '#050506';
  g.fillRect(0, 0, snap.width, snap.height);
  if (canvas.width > 0 && canvas.height > 0) {
    const sc = Math.max(snap.width / canvas.width, snap.height / canvas.height);
    const sw = snap.width / sc,
      sh = snap.height / sc;
    g.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, snap.width, snap.height);
  }
  return snap;
}
function renderTicketCard(snap) {
  const card = document.createElement('canvas');
  card.width = 360;
  card.height = 480;
  const g = card.getContext('2d');

  g.fillStyle = '#050506';
  g.fillRect(0, 0, 360, 480);

  g.strokeStyle = 'rgba(188, 101, 91, 0.48)';
  g.lineWidth = 1;
  g.strokeRect(14, 14, 332, 452);

  const wx = 26,
    wy = 26,
    ww = 308,
    wh = 276;
  g.drawImage(snap.frame, wx, wy, ww, wh);
  g.strokeStyle = 'rgba(188, 101, 91, 0.36)';
  g.strokeRect(wx, wy, ww, wh);

  // Eye-and-iris mirror emblem divider
  g.strokeStyle = 'rgba(188, 101, 91, 0.38)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(46, 330);
  g.lineTo(156, 330);
  g.moveTo(204, 330);
  g.lineTo(314, 330);
  g.stroke();

  g.strokeStyle = '#da7362';
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(164, 330);
  g.quadraticCurveTo(180, 319, 196, 330);
  g.quadraticCurveTo(180, 341, 164, 330);
  g.stroke();
  g.beginPath();
  g.arc(180, 330, 4.5, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#b54133';
  g.beginPath();
  g.arc(180, 330, 1.8, 0, Math.PI * 2);
  g.fill();

  const phaseName = phaseNames[snap.phaseIndex] || '迟映';
  g.textAlign = 'center';
  g.fillStyle = '#e8e2d8';
  g.font = '400 20px "Songti SC", SimSun, Georgia, serif';
  g.fillText('08 · 过载的神视者', 180, 368);

  g.fillStyle = '#df9d8f';
  g.font = '11px Consolas, monospace';
  const telemetry =
    snap.mode === 'intro'
      ? '镜室入口 · 8×8m 递归镜室'
      : `${phaseName}阶段 · ${clock(snap.elapsed)} / ${clock(duration)} · ${snap.steps} 步`;
  g.fillText(telemetry, 180, 396);

  g.fillStyle = 'rgba(224, 220, 211, 0.68)';
  g.font = '11px Consolas, monospace';
  g.fillText(`足迹 (${snap.x.toFixed(1)}m, ${snap.z.toFixed(1)}m) · 镜像延迟 1.6s`, 180, 420);

  g.fillStyle = 'rgba(224, 220, 211, 0.42)';
  g.font = '9.5px Consolas, monospace';
  g.fillText('UNIT 03 · OVERLOADED VISIONARY', 180, 448);

  return card.toDataURL('image/png');
}
function closeTicket(restoreFocus = false) {
  if (!ticketOverlay.hidden) ticketOverlay.hidden = true;
  ticketOpen = false;
  creationId = null;
  last = performance.now();
  if (ac && sound && state === 'run') {
    master.gain.setTargetAtTime(0.34, ac.currentTime, 0.16);
  }
  if (restoreFocus) {
    if (state === 'run') canvas.focus({ preventScroll: true });
    else collectBtn.focus({ preventScroll: true });
  }
}
function collectTicket() {
  const useEnd = state === 'end' && endSnapshot !== null;
  const snap = useEnd
    ? endSnapshot
    : {
        frame: captureRoomFrame(),
        elapsed,
        phaseIndex: currentPhaseIndex(),
        x: avatar.x,
        z: avatar.z,
        steps,
        mode: state,
      };
  const phaseName = phaseNames[snap.phaseIndex] || '迟映';
  if (!creationId) {
    creationId =
      globalThis.crypto?.randomUUID?.() ?? `unit3-08-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
  const imageUrl = renderTicketCard(snap);
  let title, description;
  if (snap.mode === 'intro') {
    title = '过载的神视者 · 镜室入口';
    description = '第三单元「失控」《过载的神视者》镜室印记。8 × 8 米递归镜室入口，往前走几步再停下，看镜子里的人何时停下。';
  } else if (snap.mode === 'end') {
    title = `过载的神视者 · ${phaseName}`;
    description = `第三单元「失控」《过载的神视者》镜室纪实。历时 ${clock(snap.elapsed)}，共走 ${snap.steps} 步，停驻于 (${snap.x.toFixed(1)}m, ${snap.z.toFixed(1)}m)——你已经离开，镜子还记得你的最后一步。`;
  } else {
    title = `过载的神视者 · ${phaseName}`;
    description = `第三单元「失控」《过载的神视者》镜影切片。于 ${clock(snap.elapsed)}（${phaseName}阶段）行至 (${snap.x.toFixed(1)}m, ${snap.z.toFixed(1)}m)，镜中倒影仍以 1.6 秒延迟独自前行。`;
  }

  clearInput();
  ticketOpen = true;
  if (ac && sound && state === 'run') {
    master.gain.setTargetAtTime(0, ac.currentTime, 0.08);
  }
  ticketImg.src = imageUrl;
  ticketImg.alt = `${title} 纪念票卡`;
  ticketDesc.textContent = description;
  ticketStatus.textContent = window.parent !== window ? '正在收入票夹…' : '本地预览已生成票卡';
  ticketOverlay.hidden = false;
  ticketClose.focus({ preventScroll: true });

  if (window.parent !== window) {
    const ticket = {
      id: creationId,
      title,
      issuedAt: new Date().toISOString(),
      description,
      imageUrl,
    };
    window.parent.postMessage({ type: 'exhibition:ticket', ticket }, window.location.origin);
  }
}
window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin || event.source !== window.parent) return;
  const data = event.data;
  if (data && data.type === 'exhibition:ticket-result' && data.id === creationId) {
    if (data.accepted) {
      ticketStatus.textContent = data.persisted ? '已收入我的票夹' : '已暂存至当前页面票夹';
    } else if (data.reason === 'duplicate') {
      ticketStatus.textContent = '该次镜影票卡已在票夹中';
    } else {
      ticketStatus.textContent = '未能收入票夹，请重试';
    }
  }
});
const initial = ['过载的神视者', '往前走几步，然后停下。<br>看镜子里的人何时停下。', '进入镜室'];
function setState(value) {
  if (value === 'end') {
    endSnapshot = {
      frame: captureRoomFrame(),
      elapsed,
      phaseIndex: currentPhaseIndex(),
      x: avatar.x,
      z: avatar.z,
      steps,
      mode: 'end',
    };
  } else if (value === 'intro') {
    endSnapshot = null;
  }
  closeTicket(false);
  state = value;
  clearInput();
  const live = value === 'run',
    intro = value === 'intro',
    pause = value === 'pause';
  $('.screen').hidden = live;
  $('footer').hidden = !live;
  for (const id of ['#pad', '#pause', '#exit']) $(id).hidden = !live;
  $('#listen').hidden = !intro;
  $('#leave').hidden = intro;
  collectScreenBtn.hidden = intro;
  $('#warning').hidden = !intro;
  $('#meta').hidden = !intro;
  if (!live) {
    silence();
    const copy = intro
      ? initial
      : pause
        ? ['镜室暂停', '影像与时间已停在此刻。', '继续行走']
        : ['镜室已关闭', '你已经离开。<br>镜子还记得你的最后一步。', '重新进入'];
    $('h1').textContent = copy[0];
    $('.lead').innerHTML = copy[1];
    $('#enter').textContent = copy[2];
    if (intro || !pause) reset();
  } else {
    openAudio();
    updateClock();
    canvas.focus({ preventScroll: true });
  }
  document.body.dataset.scene = value;
  last = performance.now();
  resize();
  paint();
}
function start() {
  endSnapshot = null;
  reset();
  setState('run');
}
$('#enter').onclick = () => (state === 'pause' ? setState('run') : start());
$('#exit').onclick = $('#leave').onclick = () => setState('intro');
$('#pause').onclick = () => setState('pause');
collectBtn.onclick = collectScreenBtn.onclick = collectTicket;
ticketClose.onclick = () => closeTicket(true);
ticketOverlay.addEventListener('click', (e) => {
  if (e.target === ticketOverlay) closeTicket(true);
});
$('#soft').onclick = () => {
  soft = !soft;
  labels();
  paint();
};
$('#listen').onclick = audioButton.onclick = () => {
  sound = !sound;
  if (sound) openAudio();
  else silence();
  labels();
};
function key(e) {
  if (ticketOpen) {
    if (e.key === 'Escape' && !e.repeat) {
      e.preventDefault();
      closeTicket(true);
    }
    return;
  }
  if (e.key === 'Escape' && !e.repeat) {
    if (state === 'run' || state === 'pause') e.preventDefault();
    if (state === 'run') setState('pause');
    else if (state === 'pause') setState('run');
    return;
  }
  if (state !== 'run' || e.ctrlKey || e.altKey || e.metaKey) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyS', 'KeyD', 'KeyW'].includes(e.code)) {
    e.preventDefault();
    pressed.add(e.code);
  }
}
addEventListener('keydown', key);
addEventListener('keyup', (e) => pressed.delete(e.code));
function loseFocus() {
  if (state === 'run') setState('pause');
}
addEventListener('blur', loseFocus);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) loseFocus();
});
const pad = $('#pad');
function steer(e) {
  if (!pad.hasPointerCapture(e.pointerId)) return;
  const r = pad.getBoundingClientRect(),
    x = e.clientX - r.x - r.width / 2,
    z = e.clientY - r.y - r.height / 2;
  const scale = Math.max(30, Math.hypot(x, z));
  joy.x = x / scale;
  joy.z = z / scale;
  $('#pad b').style.transform = 'translate(' + joy.x * 31 + 'px,' + joy.z * 31 + 'px)';
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  steer(e);
};
pad.onpointermove = steer;
pad.onlostpointercapture = pad.onpointercancel = clearInput;
function clock(seconds) {
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
function updateClock() {
  const n = Math.floor(elapsed);
  $('#timer').textContent = clock(elapsed) + ' / ' + clock(duration);
  $('#progress i').style.width = (100 * elapsed) / duration + '%';
  const phase = n < 30 ? 0 : n < 45 ? 1 : cueTime() < 180 ? 2 : 3;
  if (phase !== previousPhase) {
    $('#phase').textContent = ['迟映', '附着', '裂变', '暗影'][phase];
    previousPhase = phase;
  }
}
function paint() {
  const intro = state === 'intro' || state === 'end';
  const cx = intro && wide ? 0.663 : 0.5,
    cy = intro && !wide ? 0.72 : 0.54;
  // Widen near the back wall to keep the entire 1.82 m body inside the frame.
  const depth = 6.9 - avatar.z;
  const roomLens = Math.min(lens, 0.218 * depth);
  camera.fov = (2 * Math.atan(0.5 / roomLens) * 180) / Math.PI;
  U.lens.value = roomLens;
  const follow = Math.max(0.32, 1 - aspect * 0.38, 1 - (aspect * depth * 0.39) / (roomLens * 3.65));
  const camX = avatar.x * follow;
  camera.position.set(camX, 2.1, 6.9);
  camera.setViewOffset(w, h, (0.5 - cx) * w, (cy - 0.5) * h, w, h);
  U.center.value.set(cx, cy);
  U.time.value = elapsed;
  U.age.value = cueTime();
  U.origin.value = camX;
  U.feet.value.set(avatar.x, avatar.z);
  U.stress.value = stress;
  U.rupture.value = rupture(cueTime());
  drawActors(sample, elapsed, aspect, roomLens, camX, soft);
  renderer.setRenderTarget(layer);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(shell, flat);
}
function loop(now) {
  if (state === 'run' && !document.hidden && !ticketOpen) {
    let dt = Math.max(0, (now - last) * 0.001);
    last = now;
    while (dt > 0 && elapsed < duration) {
      const step = Math.min(dt, 1 / 30);
      advance(step);
      dt -= step;
    }
    updateClock();
    mix();
    if (elapsed >= duration) setState('end');
    else paint();
  }
  requestAnimationFrame(loop);
}
addEventListener('pagehide', () => {
  silence();
});
addEventListener('resize', () => {
  resize();
  paint();
});
canvas.tabIndex = -1;
canvas.style.outline = 'none';
labels();
setState('intro');
requestAnimationFrame(loop);
