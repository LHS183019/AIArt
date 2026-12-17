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
  c.filter = 'blur(7px)';
  c.globalAlpha = 0.21;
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
    collectLabel: '拓印神谕',
    note: '一缕星尘忽然拧成一行密字，还没等你读完，字迹就散了。试着在同一个地方，连续落下三步。',
    method:
      '位置改变尘流折叠的方向。落步会在你脚下激起一阵星雨，也会改变下一次运算的起点。即使原路退回，刚才那片星空也不会重现。',
  },
  7: {
    title: '三体轨迹',
    phase: '偏离',
    verse: '只挪动一颗星，三颗星都失了约。',
    hint: '轻点任意位置，牵动最近的一颗星',
    collectLabel: '收录轨迹',
    note: '此刻，三颗星正彼此牵引。轻点一次，最近的星会向你指的方向挪动。空心圆沿着你没有碰它时的路走下去。再点一次，就从眼前这一刻分岔。',
    method:
      '实线是已经走过的路，虚线是对照轨迹。每颗星与对应空心圆之间都有一段距离。“分离”显示其中最大的一个，单位为模拟长度。拖动时间轴可以回看，按继续从该刻往前推算。这是简化的引力模拟，外围有柔和的回拉力，让星体留在展区。',
  },
};
let frames,
  branch,
  piece,
  w,
  h,
  cy,
  unit,
  t,
  paused,
  tick,
  input,
  zoom,
  fraction,
  last,
  raf,
  cache = '',
  creationId = null;
const ticketOverlay = $('#ticket-overlay'),
  ticketImg = $('#ticket-img'),
  ticketDesc = $('#ticket-desc'),
  ticketStatus = $('#ticket-status'),
  ticketClose = $('#ticket-close'),
  collectBtn = $('#collect'),
  collectLabel = $('#collect-label');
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

  if (piece === 6) {
    const a = 1 - exp(-dt * 5.8);
    input.x += (input.tx - input.x) * a;
    input.y += (input.ty - input.y) * a;
    input.pulse *= exp(-dt * 2.55);
    input.surge += dt;
    input.step += (input.count - input.step) * a;
    drift(c, t, input);
    oracle(c, t, input);
  } else {
    fraction += dt * 83;
    const steps = floor(fraction);
    fraction -= steps;
    if (steps > 0) {
      // Keep the chosen past until play resumes. Integrate afresh from there.
      frames.length = tick + 1;
      for (let i = 0; i < steps; i++) frames.push(nextFrame(frames.at(-1)));
      if (frames.length > memory + 1) frames.splice(0, frames.length - memory - 1);
      tick = frames.length - 1;
    }
    const now = frames[tick];
    zoom = now.scale * min(1, w / (unit * 904));
    orbits(c, frames, tick, zoom, branch);
    if (branch) {
      const slider = $('#seek');
      slider.min = max(0, branch.step - frames[0].step);
      slider.max = frames.length - 1;
      slider.value = tick;
      const spread = max(...now.bodies.map((b, j) => hypot(b.x - now.ref[j].x, b.y - now.ref[j].y)));
      status('第 ' + branch.count + ' 次　 ·　 分离 ' + spread.toFixed(3));
    }
  }
  c.restore();
  if (piece === 6) bloom();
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
  if (!raf && !paused && !document.hidden && !$('dialog').open && ticketOverlay.hidden) raf = requestAnimationFrame(animate);
}
$('#seek').oninput = (e) => {
  pause(true);
  tick = Number(e.target.value);
  fraction = 0;
  draw(0);
};
function pause(value) {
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
function closeTicket(restoreFocus = false) {
  if (!ticketOverlay.hidden) ticketOverlay.hidden = true;
  creationId = null;
  last = performance.now();
  schedule();
  if (restoreFocus) collectBtn.focus({ preventScroll: true });
}
function currentSpread() {
  const now = frames[tick];
  if (!now || !now.ref) return 0;
  return max(...now.bodies.map((b, j) => hypot(b.x - now.ref[j].x, b.y - now.ref[j].y)));
}
function renderTicketCard() {
  const isOracle = piece === 6;
  const palette = isOracle
    ? {
        bg: '#04070b',
        accent: '#84b8b3',
        accentSoft: 'rgba(132, 184, 179, 0.36)',
        paper: '#d4e2e3',
        muted: 'rgba(192, 210, 212, 0.72)',
        dim: 'rgba(192, 210, 212, 0.44)',
      }
    : {
        bg: '#090405',
        accent: '#ca8969',
        accentSoft: 'rgba(202, 137, 105, 0.38)',
        paper: '#ead6c3',
        muted: 'rgba(223, 198, 176, 0.72)',
        dim: 'rgba(223, 198, 176, 0.46)',
      };

  const card = document.createElement('canvas');
  card.width = 360;
  card.height = 480;
  const g = card.getContext('2d');

  g.fillStyle = palette.bg;
  g.fillRect(0, 0, 360, 480);

  g.strokeStyle = palette.accentSoft;
  g.lineWidth = 1;
  g.strokeRect(14, 14, 332, 452);

  // Artwork crop window compositing background sky + interactive stage
  const wx = 26,
    wy = 26,
    ww = 308,
    wh = 276;
  g.fillStyle = palette.bg;
  g.fillRect(wx, wy, ww, wh);
  if (sky.width > 0 && sky.height > 0) {
    const sc = max(ww / sky.width, wh / sky.height);
    const sw = ww / sc,
      sh = wh / sc;
    const sx = (sky.width - sw) / 2,
      sy = (sky.height - sh) / 2;
    g.save();
    g.beginPath();
    g.rect(wx, wy, ww, wh);
    g.clip();
    g.drawImage(sky, sx, sy, sw, sh, wx, wy, ww, wh);
    if (stage.width > 0 && stage.height > 0) {
      g.drawImage(stage, sx, sy, sw, sh, wx, wy, ww, wh);
    }
    g.restore();
  }
  g.strokeStyle = palette.accentSoft;
  g.strokeRect(wx, wy, ww, wh);

  // Divider ornament
  g.strokeStyle = palette.accentSoft;
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(46, 330);
  g.lineTo(158, 330);
  g.moveTo(202, 330);
  g.lineTo(314, 330);
  g.stroke();

  if (isOracle) {
    g.save();
    g.translate(180, 330);
    g.rotate(PI / 4);
    g.strokeStyle = palette.accent;
    g.lineWidth = 1.1;
    g.strokeRect(-5, -5, 10, 10);
    g.fillStyle = palette.accent;
    g.fillRect(-1.5, -1.5, 3, 3);
    g.restore();
  } else {
    g.fillStyle = '#d9a46d';
    g.beginPath();
    g.arc(169, 330, 2.5, 0, TAU);
    g.fill();
    g.fillStyle = '#bd4936';
    g.beginPath();
    g.arc(180, 326, 3.2, 0, TAU);
    g.fill();
    g.strokeStyle = '#c58a80';
    g.lineWidth = 1.1;
    g.beginPath();
    g.arc(191, 332, 3, 0, TAU);
    g.stroke();
  }

  g.textAlign = 'center';
  g.fillStyle = palette.paper;
  g.font = '400 20px "Songti SC", "STSong", Georgia, serif';
  g.fillText(isOracle ? '06 · 神谕机' : '07 · 三体轨迹', 180, 368);

  const nowFrame = frames[tick];
  const spread = currentSpread();
  const telemetry = isOracle
    ? `落步 ${input.count} 次 · 坐标 (${input.tx.toFixed(2)}, ${input.ty.toFixed(2)})`
    : branch
      ? `第 ${branch.count} 次分岔 · 分离 ${spread.toFixed(3)}`
      : `初态引力场 · 步序 ${nowFrame ? nowFrame.step : 0}`;
  g.fillStyle = palette.accent;
  g.font = '11px ui-monospace, Consolas, monospace';
  g.fillText(telemetry, 180, 396);

  g.fillStyle = palette.muted;
  g.font = '12px "Songti SC", "STSong", Georgia, serif';
  g.fillText(exhibits[piece].verse, 180, 422);

  g.fillStyle = palette.dim;
  g.font = '9.5px ui-monospace, Consolas, monospace';
  g.fillText(isOracle ? 'UNIT 03 · THE ORACLE MACHINE' : 'UNIT 03 · THREE-BODY TRAJECTORY', 180, 448);

  return card.toDataURL('image/png');
}
function collectTicket() {
  if (!creationId) {
    creationId =
      globalThis.crypto?.randomUUID?.() ?? `unit3-${piece}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
  const imageUrl = renderTicketCard();
  let title, description;
  if (piece === 6) {
    title = input.count > 0 ? `神谕机 · 落步${input.count}` : '神谕机 · 瞬时星尘';
    description =
      input.count > 0
        ? `第三单元「失控」《神谕机》星尘拓印。落步 ${input.count} 次，此刻指针停驻于 (${input.tx.toFixed(2)}, ${input.ty.toFixed(2)})——即使原路退回，这片星尘也不会给出同一个回答。`
        : `第三单元「失控」《神谕机》星尘拓印。指针停驻于 (${input.tx.toFixed(2)}, ${input.ty.toFixed(2)})，星尘在静默中折叠出片刻密字，转瞬即散。`;
  } else {
    const nowFrame = frames[tick];
    const spread = currentSpread();
    title = branch ? `三体轨迹 · 第${branch.count}次分岔` : '三体轨迹 · 初态轨线';
    description = branch
      ? `第三单元「失控」《三体轨迹》推演切片。历经 ${branch.count} 次轻触干预，步序 ${nowFrame.step}，星体与对照轨线最大分离 ${spread.toFixed(3)}——只挪动一颗星，三颗星都失了约。`
      : `第三单元「失控」《三体轨迹》推演切片。步序 ${nowFrame ? nowFrame.step : 0}，三颗等质量星体在引力场中彼此牵引，尚未偏离初态。`;
  }

  ticketImg.src = imageUrl;
  ticketImg.alt = `${title} 纪念票卡`;
  ticketDesc.textContent = description;
  ticketStatus.textContent = window.parent !== window ? '正在收入票夹…' : '本地预览已生成票卡';
  ticketOverlay.hidden = false;
  cancelAnimationFrame(raf);
  raf = 0;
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
      ticketStatus.textContent = '该次票卡已在票夹中';
    } else {
      ticketStatus.textContent = '未能收入票夹，请重试';
    }
  }
});
function reset() {
  ticketOverlay.hidden = true;
  creationId = null;
  t = 0;
  branch = null;
  frames = piece === 7 ? initialFrames() : [];
  tick = frames.length - 1;
  fraction = 0;
  input = { x: 0.5, y: 0.42, tx: 0.5, ty: 0.42, step: 0, count: 0, pulse: 0, surge: 10 };
  $('#timeline').hidden = true;
  status('');
  $('#hint').textContent = exhibits[piece].hint;
  pause(reduced.matches);
  draw(0);
}
function select() {
  piece = (embedded ? fixed : location.hash.slice(1) || fixed) === '7' ? 7 : 6;
  document.body.dataset.piece = piece;
  const info = exhibits[piece];
  document.title = '失控 · ' + info.title;
  for (const link of links) {
    if (link.hash === '#' + piece) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  $('h1').textContent = info.title;
  $('#number').textContent = '0' + piece;
  $('#label').textContent = '0' + piece + '　' + info.title;
  collectLabel.textContent = info.collectLabel;
  collectBtn.setAttribute('aria-label', info.collectLabel);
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
    const now = frames[tick];
    const X = ((input.tx - 0.5) * w) / (unit * zoom),
      Y = (input.ty * h - cy) / (unit * zoom);
    const distances = now.bodies.map((b) => hypot(X - b.x, Y - b.y));
    const star = distances.indexOf(min(...distances));
    const bodies = now.bodies.map((b) => ({ ...b })),
      b = bodies[star];
    const angle = atan2(Y - b.y, X - b.x),
      delta = 0.028 + min(0.065, distances[star] * 0.065);
    b.x += delta * cos(angle);
    b.y += delta * sin(angle);
    branch = { step: now.step, star, count: (branch?.count || 0) + 1 };
    frames.length = tick + 1;
    frames[tick] = { ...now, bodies, ref: now.bodies };
    fraction = 0;
    $('#timeline').hidden = false;
    $('#hint').textContent = '拖动回看　·　再点可干预';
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
  if (!ticketOverlay.hidden) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeTicket(true);
    }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || $('dialog').open) return;
  if (e.key.toLowerCase() === 'p') pause(!paused);
  if (e.key.toLowerCase() === 'r') reset();
});
collectBtn.onclick = collectTicket;
ticketClose.onclick = () => closeTicket(true);
ticketOverlay.addEventListener('click', (e) => {
  if (e.target === ticketOverlay) closeTicket(true);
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
