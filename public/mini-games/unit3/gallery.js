const $ = (selector) => document.querySelector(selector);
const sky = $('#sky'),
  stage = $('#stage'),
  c = stage.getContext('2d');
// Downsample first so soft light spreads around dense clusters, not every star.
const halo = document.createElement('canvas'),
  light = halo.getContext('2d');
function bloom() {
  light.clearRect(0, 0, halo.width, halo.height);
  light.drawImage(stage, 0, 0, halo.width, halo.height);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.filter = 'blur(9px) saturate(165%)';
  c.globalAlpha = piece === 6 ? 0.83 : 0.49;
  c.drawImage(halo, 0, 0, w, h);
  c.restore();
}
const embedded = window.self !== window.top;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fixed = new URLSearchParams(location.search).get('piece');
const exhibits = {
  6: {
    title: '神谕机',
    phase: '应答',
    verse: '你停下以后，谁还在演算？',
    hint: '滑动牵引星尘　·　轻点落步',
    note: '一缕星尘忽然拧成一行密字，还没等你读完，字迹就散了。试着在同一个地方，连续落下三步。',
    method:
      '位置改变尘流折叠的方向。落步会在你脚下激起一阵星雨，也会改变下一次运算的起点。即使原路退回，刚才那片星空也不会重现。',
  },
  7: {
    title: '三体轨迹',
    phase: '偏离',
    verse: '只挪动一颗星，三颗星都失了约。',
    hint: '轻点星空，让金色的星偏离一线',
    note: '三颗等质量的星彼此牵引。轻点画面，金色的星从略微偏离的起点重新出发。虚线描出未受扰动的轨迹，空心圆标出此刻三颗星本应抵达的位置。',
    method:
      '两次推演使用相同的引力规则。触点决定初始偏移的方向和大小。分离值取三对对应星之间的最大距离，使用模拟长度单位。画面会随轨道拉远。这里采用简化的数值模拟。',
  },
};
const reference = trace();
let limits,
  piece,
  w,
  h,
  cy,
  unit,
  t,
  paused,
  trial,
  tick,
  input,
  zoom,
  delta,
  last,
  raf,
  cache = '';
document.body.classList.toggle('embedded', embedded);
const links = [...document.querySelectorAll('nav a')];
function resize() {
  w = innerWidth;
  h = innerHeight;
  if (!w || !h) return;
  const dpr = min(2, devicePixelRatio, 2400 / max(w, h));
  const portrait = w / h < 0.93;
  const captionSpace = !embedded && w <= 680 && h > 470;
  cy = h * (captionSpace ? 0.445 : 0.49);
  unit = min(w / (portrait ? 752 : 850), h / (captionSpace ? 985 : embedded ? 905 : 916));
  for (const canvas of [sky, stage]) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  halo.width = Math.ceil(w / 4);
  halo.height = Math.ceil(h / 4);
  const bg = sky.getContext('2d');
  heavens(bg, w, h, unit, cy, piece);
  draw(0);
}
function status(text) {
  if (cache !== text) {
    $('#readout').textContent = text;
    cache = text;
  }
}
function draw(dt) {
  if (!unit) return;
  t += dt;
  c.clearRect(0, 0, w, h);
  c.save();
  c.translate(w * 0.5, cy);
  c.scale(unit, unit);
  drift(c, t, input, piece, trial ? tick : null);
  if (piece === 6) {
    const a = 1 - exp(-dt * 5.8);
    input.x += (input.tx - input.x) * a;
    input.y += (input.ty - input.y) * a;
    input.pulse *= exp(-dt * 2.55);
    input.surge += dt;
    input.step += (input.count - input.step) * a;
    oracle(c, t, input);
  } else if (!trial) {
    orbits(c, reference, null, floor((t * 83 + 946) % 1600), 265 * min(1, w / (unit * 904)));
  } else {
    tick = min(1600, tick + dt * 118);
    const k = floor(tick);
    zoom = limits[k] * min(1, w / (unit * 904));
    $('#seek').value = k;
    let spread = 0;
    for (let j = 0; j < 3; j++) {
      const [x, y] = trial[k][j],
        [a, b] = reference[k][j];
      spread = max(spread, hypot(x - a, y - b));
    }
    orbits(c, reference, trial, k, zoom);
    status('初偏 ' + delta.toFixed(3) + '　 ·　 分离 ' + spread.toFixed(3));
    if (k === 1600) {
      pause(true);
      $('#hint').textContent = '拖动时间轴回看　·　轻点另择起点';
    }
  }
  c.restore();
  bloom();
}
function animate(now) {
  raf = 0;
  const dt = min(0.085, (now - last) / 1000);
  if (dt >= 0.022) {
    last = now;
    draw(dt);
  }
  schedule();
}
function schedule() {
  if (!raf && !paused && !document.hidden && !$('dialog').open && tick < 1600)
    raf = requestAnimationFrame(animate);
}
$('#seek').oninput = (e) => {
  pause(true);
  tick = Number(e.target.value);
  draw(0);
};
function pause(value) {
  if (!value && tick >= 1600) {
    tick = 0;
    $('#hint').textContent = '空心圆为原位　·　拖动时间轴回看';
  }
  paused = value;
  const label = paused ? '继续' : '暂停';
  $('#pause').setAttribute('aria-label', label);
  $('#pause').title = label;
  $('#pause path').setAttribute('d', paused ? 'M7 4L19 12L7 20Z' : 'M8 4V20M16 4V20');
  cancelAnimationFrame(raf);
  raf = 0;
  last = performance.now();
  schedule();
}
function reset() {
  t = 0;
  trial = null;
  tick = 0;
  zoom = 265;
  input = { x: 0.5, y: 0.42, tx: 0.5, ty: 0.42, step: 0, count: 0, pulse: 0, surge: 10 };
  $('#timeline').hidden = true;
  status('');
  $('#hint').textContent = exhibits[piece].hint;
  pause(reduced.matches);
  draw(0);
}
function select() {
  piece = (embedded ? fixed : location.hash.slice(1) || fixed) === '7' ? 7 : 6;
  const info = exhibits[piece];
  document.title = '失控 · ' + info.title;
  for (const link of links) {
    if (link.hash === '#' + piece) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  $('h1').textContent = info.title;
  $('#number').textContent = '0' + piece;
  $('#label').textContent = '0' + piece + '　' + info.title;
  for (const key of ['phase', 'verse', 'note', 'method']) $('#' + key).textContent = info[key];
  stage.setAttribute('aria-label', info.title + '互动图像');
  if ($('dialog').open) $('dialog').close();
  unit = 0;
  reset();
  resize();
}
const clamp = (v) => max(0, min(1, v));
function position(x, y, foot = false) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  input.tx = clamp(x);
  input.ty = clamp(y);
  if (piece === 6) {
    if (foot) {
      input.originX = input.tx - 0.5;
      input.originY = input.ty - cy / h;
      input.pulse = 1;
      input.surge = 0;
      input.count++;
    }
    if (paused) {
      input.x = input.tx;
      input.y = input.ty;
      input.step = input.count;
      input.pulse = 0;
      input.surge = 10;
      draw(0);
    }
  } else if (foot) {
    const dx = (input.tx - 0.5) * w,
      dy = input.ty * h - cy;
    delta = 0.004 + 0.008 * min(1, hypot(dx, dy) / (unit * 300));
    trial = trace(delta, atan2(dy, dx));
    tick = 0;
    zoom = 265;
    // A running minimum keeps the entire history in frame, even on rewind.
    limits = trial.map((points) => {
      for (const [x, y] of points) zoom = min(zoom, 290 / max(1, Math.abs(y)), 430 / max(1, Math.abs(x)));
      return zoom;
    });
    $('#timeline').hidden = false;
    $('#hint').textContent = '空心圆为原位　·　拖动时间轴回看';
    pause(false);
    draw(0);
  }
}
// Optional on-site bridge. Values are local normalized floor coordinates, not audio.
window.oraclePosition = (x, y, foot = false) => {
  if (piece === 6) position(x, y, foot);
};
stage.addEventListener('pointermove', (e) => {
  if (e.isPrimary && piece === 6) position(e.clientX / w, e.clientY / h);
});
stage.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  stage.focus({ preventScroll: true });
  position(e.clientX / w, e.clientY / h, true);
});
stage.addEventListener('keydown', (e) => {
  const keys = {
    ArrowLeft: [-0.05, 0],
    ArrowRight: [0.05, 0],
    ArrowUp: [0, -0.05],
    ArrowDown: [0, 0.05],
    ' ': [0, 0],
    Enter: [0, 0],
  };
  if (!Object.hasOwn(keys, e.key)) return;
  e.preventDefault();
  const [x, y] = keys[e.key];
  position(input.tx + x, input.ty + y, !x && !y);
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('dialog').open) return;
  if (e.key.toLowerCase() === 'p') pause(!paused);
  if (e.key.toLowerCase() === 'r') reset();
});
$('#reset').onclick = reset;
$('#pause').onclick = () => pause(!paused);
$('#about').onclick = () => {
  $('dialog').showModal();
};
$('dialog').onclose = () => {
  last = performance.now();
  schedule();
};
$('#full').hidden = !document.fullscreenEnabled;
$('#full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('#full').hidden = true;
  }
};
document.onfullscreenchange = () => {
  const label = document.fullscreenElement ? '退出全屏' : '全屏';
  $('#full').setAttribute('aria-label', label);
  $('#full').title = label;
};
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  schedule();
});
reduced.addEventListener('change', () => pause(reduced.matches));
if (!embedded) addEventListener('hashchange', select);
addEventListener('resize', resize);
select();
