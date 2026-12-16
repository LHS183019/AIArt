import { makeFigure } from './cosmosFigures';

export const COSMOS_SECONDS = 90;
const TAU = 2 * Math.PI;
const { sin, cos, PI } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, t: number) => {
  const p = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return p * p * (3 - 2 * p);
};
const span = (t: number, a: number, b: number, c: number, d: number) => ease(a, b, t) * (1 - ease(c, d, t));

function glowSprite(rgb: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(96, 96, 0, 96, 96, 96);
  for (const [r, a] of [[0, 1], [0.04, 0.86], [0.13, 0.46], [0.32, 0.18], [0.65, 0.045], [1, 0]]) {
    gradient.addColorStop(r, 'rgba(' + rgb + ',' + a + ')');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 192, 192);
  return canvas;
}

// The entire triptych is a single continuous strip. Scale the subjects by height,
// locate the centres by the actual wall lengths, and keep the folds free of faces.
export function createCosmos(widths: number[]) {
  const height = 720;
  const [a, b, c] = widths.map(ratio => ratio * height);
  const width = a + b + c;
  const left = a / 2, front = a + b / 2, right = width - c / 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  let seed = 31883;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const standing = makeFigure(false, random);
  const seated = makeFigure(true, random);
  const stars = Array.from({ length: 1850 }, () => [random() * width, random() * height, random(), random()]);
  const gold = glowSprite('255,178,86'), silver = glowSprite('167,211,255');
  const mists = ['68,221,170', '255,75,47', '215,239,255', '56,94,217', '255,192,50'].map(glowSprite);
  const organs = [[42, 398], [-20, 341], [0, 315], [0, 415], [-43, 382]];
  const centres = [58, 159, 231, 356, 630];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Allow for the visitor's vertical field of view at the centre of the room.
  const westScale = 0.78, eastScale = 0.89;
  const vertical = (y: number, scale: number) => 360 + (y - 360) * scale;

  function glow(x: number, y: number, r: number, power: number, sprite = gold) {
    ctx.globalAlpha = Math.min(1, power);
    ctx.drawImage(sprite, x - r, y - r, 2 * r, 2 * r);
  }
  function bead(x: number, y: number, r: number, power: number, sprite = gold) {
    glow(x, y, r * 10, power, sprite);
    glow(x, y, r * 3.2, power, sprite);
    ctx.globalAlpha = Math.min(1, power);
    ctx.fillStyle = '#fff9e1';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  function arc(x: number, y: number, rx: number, ry: number, angle: number, alpha: number, start = 0, sweep = TAU) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, start, start + sweep);
    ctx.stroke();
  }
  function halo(x: number, y: number, size: number, t: number, opacity: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.04);
    arc(0, 0, size, size, 0, opacity * 0.42);
    arc(0, 0, size + 5, size + 5, 0, opacity * 0.24);
    ctx.globalAlpha = opacity * 0.65;
    ctx.beginPath();
    for (let i = 0; i < 120; i++) {
      const theta = TAU * i / 120;
      const outer = size + (i % 10 === 0 ? 22 : i % 5 === 0 ? 13 : 9);
      ctx.moveTo(cos(theta) * (size + 5), sin(theta) * (size + 5));
      ctx.lineTo(cos(theta) * outer, sin(theta) * outer);
    }
    ctx.stroke();
    ctx.restore();
  }

  function pillar(t: number, alpha: number) {
    ctx.save();
    ctx.translate(left, vertical(0, westScale));
    ctx.scale(westScale, westScale);
    ctx.globalAlpha = alpha;
    ctx.drawImage(standing.paper, -standing.axis, 0);
    halo(0, 231, 150, t, alpha * 0.74);
    const reach = ease(11, 24, t);
    const y = mix(58, 630, reach);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff2c5';
    ctx.fillRect(-0.8, 58, 1.6, y - 58);
    bead(0, y, 5, alpha, silver);
    for (const cy of centres) {
      const p = alpha * ease(cy - 26, cy, y);
      const size = 10 + 2 * sin(t * 2 - cy * 0.01);
      arc(0, cy, size + 7, size + 7, 0, p * 0.66);
      bead(0, cy, size, p, cy === 231 ? gold : silver);
    }
    const loop = alpha * span(t, 22, 24, 29, 32);
    const spiral = alpha * span(t, 28, 30, 34, 36);
    const rain = alpha * span(t, 33, 35, 38, 40);
    ctx.fillStyle = '#ffdfad';
    for (let i = 0; i < 780; i++) {
      const u = (i / 780 + t * 0.24) % 1;
      const f = i * 2.39996;
      const theta = TAU * u;
      if (loop) {
        const x = -sin(theta) * (145 + 21 * sin(f));
        const h = 348 - cos(theta) * (304 + 8 * cos(f));
        ctx.globalAlpha = loop * (0.48 + 0.38 * cos(f));
        ctx.fillRect(x, h, 1.5, 2.6);
        if (i % 130 === 0) bead(x, h, 3, loop);
      }
      if (spiral) {
        ctx.globalAlpha = spiral * (0.5 + 0.4 * sin(f));
        ctx.fillRect((100 + 16 * cos(f)) * sin(4 * theta - t), 630 - u * 572 + 8 * sin(f), 2, 1.6);
      }
      if (rain) {
        const x = (200 + 64 * sin(f)) * sin(PI * u) * (i % 2 ? -1 : 1);
        ctx.globalAlpha = rain * sin(PI * u) * 0.64;
        ctx.fillRect(x, 56 + 569 * u + 35 * cos(f), 1.2, 4);
      }
    }
    glow(0, 231, 245, span(t, 37, 40, 40, 42));
    ctx.restore();
  }

  function meditation(t: number, alpha: number) {
    ctx.save();
    ctx.translate(right, vertical(0, eastScale));
    ctx.scale(eastScale, eastScale);
    ctx.globalAlpha = alpha;
    ctx.drawImage(seated.paper, -seated.axis, 0);
    halo(0, 214, 106, -t, alpha);
    arc(0, 555, 283, 48, 0, alpha * 0.38);
    arc(0, 555, 302, 55, 0, alpha * 0.21);
    for (const [i, [x, y]] of organs.entries()) {
      const p = (t - 49 - i * 2.6) / 3;
      if (p < 0) continue;
      const strength = alpha * ease(0, 0.75, p) * (1 - 0.85 * ease(63, 70, t));
      glow(x, y, 95, strength, mists[i]);
      bead(x, y, 3.5, strength, mists[i]);
      if (p >= 1.6) continue;
      for (let j = 0; j < 110; j++) {
        const u = ease(0, 1, p - 0.6 * j / 110);
        const dx = (1 - u) * (i % 2 ? -330 : 330);
        const dy = (1 - u) * (90 * cos(i * 2) + 48 * sin(8 * u + j * 0.035));
        glow(x + dx, y + dy, 21 + 18 * cos(j * 2.4), 0.19 * sin(PI * u), mists[i]);
      }
    }
    const suns = span(t, 62, 64, 70, 72);
    if (suns) {
      const lift = ease(63, 67, t);
      const merge = ease(68, 71, t);
      for (const side of [-1, 1]) {
        const x = side * (20 + 130 * lift) * (1 - merge);
        const y = 231 - 95 * lift + 205 * merge;
        const r = 3 + lift * 18;
        bead(x, y, r, suns, side < 0 ? gold : silver);
        arc(x, y, r + 12, r + 12, 0, suns * 0.7);
        if (side === 1) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = suns * 0.97;
          ctx.fillStyle = '#142338';
          ctx.beginPath();
          ctx.arc(x - r * 0.36, y - r * 0.22, r * 0.91, 0, TAU);
          ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
        }
      }
    }
    const orbit = span(t, 69, 71, 79, 80.5);
    if (orbit) {
      const drop = ease(69, 72, t);
      const turn = 3 * TAU * ease(71, 79, t);
      for (let i = 0; i < 24; i++) {
        const theta = i * TAU / 24 + turn;
        const radius = 1 - ease(76 + i / 13, 78 + i / 13, t);
        const x = 296 * radius * cos(theta);
        const y = mix(435, drop * 350 + (117 * sin(theta) - 0.31 * x) * drop, radius);
        bead(x, y, i % 6 ? 3 : 6, orbit, i % 6 ? silver : gold);
      }
      glow(0, 435, 225, ease(77, 79, t) * orbit);
    }
    ctx.restore();
  }

  // Two cycles, with the same crest and release as the opening sound envelope.
  function breathPhase(t: number) {
    const phase = t % 5;
    return phase < 2.4 ? ease(0, 2.4, phase) : 1 - ease(2.4, 5, phase);
  }

  function breathCue(t: number) {
    const strength = span(t, 0, .7, 9, 10);
    if (!strength) return;
    const phase = t % 5;
    const inhale = phase < 2.4;
    const ink = inhale ? span(phase, .05, .4, 2.1, 2.4) : span(phase, 2.4, 2.75, 4.65, 5);
    ctx.save();
    ctx.globalAlpha = ink * strength;
    ctx.font = '24px "Songti SC", SimSun, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e1edfa';
    ctx.fillText(inhale ? '吸' : '呼', front, 564);
    ctx.restore();
  }

  // A diffuse cloud expands with the core, with no hard inner edge or orbit.
  const spread = standing.dust.map(s => Math.sqrt(-Math.log(1 - .985 * s.depth)));

  // Every mote follows one path from the first breath to the last. Stagger the
  // departure times to make a train of light travel around both corners.
  function procession(t: number) {
    const breath = reduced.matches ? .5 : breathPhase(t);
    const radius = 74 + 88 * breath;
    const warmth = ease(9, 14, t);
    const brightness = mix(.23 + .32 * breath, 1, warmth) * span(t, 0, 2, 87, 88);
    const release = ease(80, 84, t);
    ctx.fillStyle = `rgb(${mix(188, 255, warmth)}, ${mix(219, 227, warmth)}, ${mix(255, 178, warmth)})`;
    for (let i = 0; i < standing.dust.length; i++) {
      const s = standing.dust[i], d = seated.dust[i % seated.dust.length];
      const start = ease(9 + s.depth * 2, 12 + s.depth * 3, t);
      const cross = ease(39 + s.seed * 4, 46 + s.seed * 4, t);
      const wave = sin(PI * cross);
      const dx = 2 * s.depth - 1;
      let x = left + s.x * westScale, y = vertical(s.y, westScale);
      if (start < 1) {
        const angle = TAU * s.seed + (reduced.matches ? 0 : t * .09);
        const r = radius * spread[i];
        x = mix(front + r * cos(angle), x, start);
        y = mix(360 + r * sin(angle), y, start);
      }
      x = mix(x, right + d.x * eastScale, cross);
      y = mix(y, vertical(d.y, eastScale), cross) + wave * (dx * 150 + 90 * sin(x * 0.01 + t * 2 + s.seed));
      const home = ease(83 + d.depth * 2, 87 + d.depth, t);
      x = mix(mix(x, s.depth * width, release), front, home);
      y = mix(mix(y, s.seed * height, release), 360, home);
      const size = 0.65 + 1.05 * d.depth;
      ctx.globalAlpha = (0.37 + 0.31 * sin(t * 2 + i)) * brightness;
      ctx.fillRect(x + 2 * cos(i + t), y + 2 * sin(t + i), size + wave * 4, size);
      if (i % 23 === 0) glow(x, y, 12, ctx.globalAlpha, i % 2 && start > .5 ? gold : silver);
    }
  }

  // A periodic glint retraces the central wave towards the active wall. Visitors
  // can find the subject even if they missed the initial sweep across the room.
  function guide(t: number, travel: number, destination: number, amount: number) {
    if (!amount) return;
    const u = (t % 6) / 4.6;
    if (u >= 1) return;
    for (let i = 0; i < 24; i++) {
      const v = u - i * 0.006;
      if (v <= 0) break;
      const x = mix(front, destination, v);
      const y = 360 + 83 * sin(x / width * 13 + travel * 0.65 + 13 * 0.07);
      const power = amount * span(v, 0, 0.12, 0.78, 1) * (1 - i / 24) ** 2;
      if (i === 0) bead(x, y, 3.2, power);
      else glow(x, y, 12, power * 0.44);
    }
  }

  function firmament(t: number) {
    ctx.fillStyle = '#dfedff';
    for (const [x, y, z, p] of stars) {
      ctx.globalAlpha = 0.37 + 0.31 * sin(t * z + p * 200);
      ctx.fillRect(x + 12 * cos(p * 20 + t * 0.2), y + 10 * sin(t * 0.28 + z * 18), 0.5 + z, 0.5 + z);
    }
    const light = span(t, 5, 12, 81, 87);
    const transfer = span(t, 39, 42, 46, 50);
    // Thin, continuous wavefronts keep the front panel in motion as the
    // visitor turns to follow each figure.
    const travel = 40 - Math.hypot(t - 40, 1.2);
    for (let j = 0; j < 26; j++) {
      ctx.globalAlpha = light * (0.05 + 0.065 * (1 + cos(j * 2))) * (1 + transfer);
      ctx.beginPath();
      for (let x = 0; x < width + 10; x += 9) {
        const u = x / width;
        const phase = u * 13 + travel * 0.65 + j * 0.07;
        const y = 360 + 83 * sin(phase) + (j - 13) * (7 + 4 * cos(u * 31 - t * 0.4));
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    guide(t, travel, left, span(t, 11, 14, 37, 39));
    guide(t, travel, right, span(t, 47, 49, 77, 80));
    const breath = breathPhase(t);
    breathCue(t);
    const point = 1 - ease(9, 11, t) + ease(85, 88, t);
    glow(front, 360, 258, light * 0.28, silver);
    const dial = span(t, 9, 13, 39, 42) + span(t, 47, 50, 81, 85);
    if (dial) {
      halo(front, 360, 164 + breath * 6, t, dial * 0.75);
      for (let i = 0; i < 5; i++) {
        const angle = i * PI / 5 + t * 0.09;
        const v = t * 0.51 + i * 1.77;
        const x = 232 * cos(v), y = (67 + 27 * breath) * sin(v);
        arc(front, 360, 232, 67 + 27 * breath, angle, dial * 0.42);
        bead(front + x * cos(angle) - y * sin(angle), 360 + x * sin(angle) + y * cos(angle), 3.6, dial);
      }
    }
    bead(front, 360, (4 + breath * 8) * (0.4 + point), 0.4 + point * 0.6, silver);
    glow(front, 360, 105 + 180 * breath, point, silver);
  }

  return {
    canvas,
    draw(t: number) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#020306';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#e6bc7b';
      ctx.lineWidth = 0.9;
      firmament(t);
      const west = span(t, 9, 14, 39, 43);
      const east = span(t, 45, 50, 80, 84);
      if (west) pillar(t, west);
      if (east) meditation(t, east);
      procession(t);
    },
  };
}
