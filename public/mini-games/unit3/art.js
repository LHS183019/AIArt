// Draw in scene coordinates. The viewport transform is set by gallery.js.
const { PI, sin, cos, sqrt, hypot, atan2, floor, max, min, exp } = Math;
const TAU = 2 * PI;
const gold = '#ffce85',
  ivory = '#fff6d3',
  ice = '#94e6ff';
function randomSource(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function circle(c, x, y, r, color, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function glow(c, x, y, r, color, opacity) {
  const grad = c.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(0.24, color + '58');
  grad.addColorStop(1, color + '00');
  c.save();
  c.globalAlpha *= opacity;
  c.fillStyle = grad;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
function gleam(c, x, y, r, color) {
  glow(c, x, y, r * 2.4, color, 0.48);
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      d = i % 2 ? r * 0.072 : i % 4 ? r : r * 0.78;
    c.lineTo(x + d * cos(a), y + d * sin(a));
  }
  c.fillStyle = ivory;
  c.fill();
  circle(c, x, y, r * 0.135, '#fffefa', 0);
}
// A seeded dust lane. Generate the low-frequency light once per resize.
function heavens(c, w, h, unit, cy, piece) {
  const rand = randomSource(7439),
    field = Float32Array.from({ length: 65536 }, rand);
  function noise(x, y) {
    const i = floor(x) + 256 * floor(y);
    x -= floor(x);
    y -= floor(y);
    x = x * x * (3 - 2 * x);
    y = y * y * (3 - 2 * y);
    return (
      (1 - y) * ((1 - x) * field[i & 65535] + x * field[(i + 1) & 65535]) +
      y * ((1 - x) * field[(i + 256) & 65535] + x * field[(i + 257) & 65535])
    );
  }
  const layer = document.createElement('canvas');
  layer.width = min(1300, w);
  layer.height = Math.ceil((h / w) * layer.width);
  const ctx = layer.getContext('2d'),
    pixels = ctx.createImageData(layer.width, layer.height);
  for (let j = 0, k = 0; j < layer.height; j++)
    for (let i = 0; i < layer.width; i++) {
      const x = ((i * w) / layer.width - w * 0.5) / (unit * 385),
        y = ((j * h) / layer.height - cy) / (unit * 385);
      const slope = y + x * (piece === 6 ? 0.33 : -0.36) + 0.12 * sin(3 * x);
      let v = 0,
        f = 3.8;
      for (let l = 0; l < 7; l++, f *= 2.13) v += (noise(x * f + 7, y * f + 13) - 0.5) * Math.pow(0.61, l);
      // Warp a broad band of gas around a dark channel, backlit along its edge.
      const radius = hypot(x, y),
        twist = sin(radius * 4 + 0.6 * v);
      const d = Math.abs(slope + 0.31 * v + 0.14 * twist);
      const haze = exp(-2.9 * d),
        fall = exp(-0.22 * x * x - 1.05 * y * y);
      const seam = exp(-18 * Math.abs(d - 0.115 - 0.09 * v));
      const veil = exp(-11 * Math.abs(slope + 0.41 + v * 0.3));
      const dust =
        (max(0, 0.63 + v) ** 2 * 122 * haze + seam * 62 + veil * 33) * fall * (0.35 + min(1, d * 4));
      const warm = piece === 7 ? 0.54 - 0.46 * sin(x * 1.9) : 0.12 + 0.55 * seam;
      const grain = rand() * 3;
      pixels.data[k++] = 2 + dust * (0.16 + 0.96 * warm) + grain;
      pixels.data[k++] = 3 + dust * (0.58 - 0.17 * warm) + grain;
      pixels.data[k++] = 8 + dust * (1.19 - 0.88 * warm) + grain;
      pixels.data[k++] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  c.drawImage(layer, 0, 0, w, h);
  c.save();
  c.translate(w / 2, cy);
  c.scale(unit, unit);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < min(27500, w * h * 0.024); i++) {
    const x = ((rand() - 0.5) * w) / unit;
    const y =
      i % 2
        ? (rand() * h - cy) / unit
        : x * (piece === 6 ? -0.33 : 0.36) + (rand() + rand() + rand() - 1.5) * 128;
    const r = (0.28 + rand() ** 6 * 1.2) / sqrt(unit);
    c.globalAlpha = 0.07 + rand() ** 3 * 0.68;
    c.fillStyle = i % 5 ? '#c5e2ff' : gold;
    c.fillRect(x, y, r, r);
    if (i % 216 === 0) gleam(c, x, y, (3 + rand() * 6) / sqrt(unit), i % 3 ? ice : gold);
  }
  c.globalAlpha = 1;
  c.restore();
}

// A folded sheet of dust. Coupled oscillations in three dimensions, with
// position feedback between folds. Tiny offsets on one edge fan out downstream.
function oracle(c, t, input) {
  const { x, y, step, pulse } = input;
  const a = (x - 0.5) * 3.1 + sin(t * 0.26) * 0.42 + step * 0.73;
  const b = (y - 0.42) * 2.8 + sin(t * 0.19) * 0.55 + step * 0.49;
  const spin = 0.43 * sin(0.17 * t) + 0.7 * (x - 0.5);
  const ca = cos(spin),
    sa = sin(spin),
    rand = randomSource(417);
  const across = min(1.23, w / (unit * 1040)),
    tall = min(1, h / (unit * 874));
  c.save();
  c.globalCompositeOperation = 'lighter';
  const centers = [];
  for (let band = 0; band < 4; band++) {
    const count = [68, 47, 28, 14][band],
      samples = [540, 472, 396, 307][band];
    const color = ['#ffc771', '#52c6ff', '#ff7950', '#abaaff'][band];
    const l = band * 0.89;
    for (let row = 0; row < count; row++) {
      const v = row / count - 0.5,
        dust = row % 4 === 0,
        hot = row % 17 === 0;
      const q = v * (0.78 + 0.36 * cos(b)) + 0.13 * l;
      const width = hot ? 1.65 : dust ? 1.18 : 0.96;
      const crest = hot ? floor(samples * (0.45 + 0.41 * sin(row * 71 + band + t * 0.32))) : -1;
      c.fillStyle = hot ? ivory : color;
      c.globalAlpha = hot ? 0.83 : dust ? 0.29 : 0.5;
      for (let j = 0; j < samples; j++) {
        const u = (j + rand() * 0.95) / samples,
          p = (u - 0.5) * 6.7;
        const d = dust ? rand() ** 3 * 0.36 : 0.005;
        const r = q + d * (rand() - 0.5);
        // Begin with a curling strand, then feed each axis into the next.
        let X = 0.58 * p + 0.42 * sin(2.3 * p + b) + r;
        let Y = 0.77 * sin(p * 1.63 + a + l) + r * 0.61;
        let Z = 0.68 * cos(p * 2.15 - b + l) + r + 0.35 * sin(t * 0.28 + p);
        for (let n = 0; n < 3; n++) {
          X += 0.53 * sin(Y * 2.24 + Z * 0.93 + a + n * 1.1);
          Y += 0.48 * cos(Z * 2.28 - X * 0.81 + b - n * 0.65);
          Z += 0.51 * sin(X * 1.85 + Y * 0.94 + t * 0.25 + n * 0.5);
        }
        const depth = 1 / (1.07 + Z * 0.091);
        const blow = 1 + pulse * (0.24 + 0.47 * sin(p * 2.6 + v * 3 + step));
        const dx = X * ca - Z * sa,
          dz = X * sa + Z * ca;
        const sx = across * (dx * 156 + 25 * sin(Y * 3.6 + b)) * depth * blow;
        const sy = tall * (Y * 129 - dx * 33 + dz * 24) * depth * blow;
        const size = width * depth * (0.84 + rand() * 0.45);
        c.fillRect(sx, sy, size, size);
        if (j === crest) centers.push([sx, sy, color]);
      }
    }
  }
  c.globalAlpha = 1;
  // Temporary constellations only bridge nearby crests, then dissolve.
  for (let i = 0; i < centers.length; i++) {
    const [x, y] = centers[i];
    for (let j = 0; j < i; j++) {
      const [u, v] = centers[j],
        d = hypot(x - u, y - v);
      if (d > 210) continue;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.strokeStyle = ivory;
      c.lineWidth = 0.72;
      c.globalAlpha = (1 - d / 210) * (0.38 + 0.28 * sin(t + 1.3 * j));
      c.stroke();
    }
  }
  c.globalAlpha = 1;
  for (const [x, y, color] of centers) {
    glow(c, x, y, 72, color, 0.22);
    gleam(c, x, y, 4 + rand() * 10, color);
  }
  c.restore();
  if (input.surge < 2.35) {
    c.save();
    c.translate((input.originX * w) / unit, (input.originY * h) / unit);
    eruption(c, input.surge, input.count);
    c.restore();
  }
}

// Equal masses, G = 1, with a softened potential to handle close approaches.
// Symplectic Euler, fixed step 0.001, one trail sample per 10 steps.
function system(delta = 0, angle = 0) {
  return [
    { x: -0.151 + delta * cos(angle), y: -0.922 + delta * sin(angle), u: 0.483, v: -0.057 },
    { x: 0.625, y: 0.391, u: -0.14, v: 0.447 },
    { x: -0.474, y: 0.531, u: -0.344, v: -0.391 },
  ];
}
function integrate(bodies) {
  for (let n = 0; n < 10; n++) {
    for (const b of bodies)
      for (const m of bodies)
        if (b !== m) {
          const x = m.x - b.x,
            y = m.y - b.y,
            r = x * x + y * y + 0.004;
          const k = 0.001 / (r * sqrt(r));
          b.u += x * k;
          b.v += y * k;
        }
    for (const b of bodies) {
      b.x += 0.001 * b.u;
      b.y += 0.001 * b.v;
    }
  }
  return bodies.map((b) => [b.x, b.y]);
}
function trace(delta = 0, angle = 0) {
  const bodies = system(delta, angle);
  const path = [bodies.map((b) => [b.x, b.y])];
  for (let i = 0; i < 1600; i++) path.push(integrate(bodies));
  return path;
}
const pigments = ['#ffd186', '#75e3ff', '#ff786b'];
function orbits(c, ref, trial, index, scale) {
  c.save();
  c.scale(scale, scale);
  c.globalCompositeOperation = 'lighter';
  const first = 0,
    path = trial || ref,
    end = trial ? index : ref.length - 1;
  for (let j = 0; j < 3; j++) {
    const color = pigments[j];
    c.beginPath();
    for (let i = 0; i < ref.length; i++) c.lineTo(...ref[i][j]);
    c.setLineDash([0.022, 0.021]);
    c.lineWidth = 0.005;
    c.strokeStyle = trial ? '#ffefc699' : '#ffefc62a';
    c.stroke();
    c.setLineDash([]);
    const rand = randomSource(3723 + j);
    // Engraved filaments run along the local normal to each trajectory.
    for (let band = -5; band <= 5; band++) {
      c.beginPath();
      for (let k = first; k <= end; k++) {
        const [x, y] = path[k][j],
          [px, py] = path[max(0, k - 1)][j];
        const dist = hypot(x - px, y - py) || 1;
        const d = band * 0.009 * (0.52 + 0.39 * sin(k * 0.047 + j) + 0.17 * cos(k * 0.1 + band * 0.16));
        c.lineTo(x - (d * (y - py)) / dist, y + (d * (x - px)) / dist);
      }
      c.lineWidth = band === 0 ? 0.0055 : 0.0027;
      c.strokeStyle = color + (band === 0 ? 'f4' : '68');
      c.stroke();
    }
    c.fillStyle = color;
    for (let i = first; i <= end; i++) {
      const [x, y] = path[i][j];
      c.globalAlpha = 0.35 + 0.6 * exp(-Math.abs(i - index) * 0.012);
      for (let n = 0; n < 4; n++) {
        const r = rand() ** 3 * 0.081,
          a = rand() * TAU,
          size = 0.002 + rand() * 0.006;
        c.fillRect(x + r * cos(a), y + r * sin(a), size, size);
      }
    }
    c.globalAlpha = 1;
  }
  c.beginPath();
  for (const point of path[index]) c.lineTo(...point);
  c.closePath();
  c.strokeStyle = '#ffebbe59';
  c.lineWidth = 0.7 / scale;
  c.stroke();
  c.restore();
  for (let j = 0; j < 3; j++) {
    const [px, py] = path[index][j],
      x = px * scale,
      y = py * scale,
      color = pigments[j];
    if (trial) {
      const [a, b] = ref[index][j];
      circle(c, a * scale, b * scale, 6, '#080811', 0);
      circle(c, a * scale, b * scale, 6, color, 1.4);
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(c, x, y, 76, color, 0.86);
    glow(c, x, y, 29, color, 0.99);
    circle(c, x, y, 17, color + 'a3', 0.85);
    circle(c, x, y, 11, color, 0);
    circle(c, x, y, 8, ivory, 0);
    const rand = randomSource(554 + j);
    for (let n = 0; n < 530; n++) {
      const age = rand(),
        m = max(first, index - floor(age * 82));
      const [u, v] = path[m][j],
        a = rand() * TAU;
      const r = (4 + age * 29) * rand() ** 2;
      c.globalAlpha = (1 - age) * 0.9;
      c.fillStyle = n % 5 ? color : ivory;
      const size = 0.4 + rand() * 2.45;
      c.fillRect(u * scale + r * cos(a), v * scale + r * sin(a), size, size);
    }
    c.globalAlpha = 1;
    const streak = c.createLinearGradient(x - 113, y, x + 113, y);
    streak.addColorStop(0, color + '00');
    streak.addColorStop(0.5, color);
    streak.addColorStop(1, color + '00');
    c.fillStyle = streak;
    c.fillRect(x - 113, y - 1, 226, 2);
    gleam(c, x, y, 33, color);
    c.restore();
  }
}

// The nearest dust crosses the frame faster than the fixed sky.
function drift(c, t, input, piece, tick) {
  const rand = randomSource(745);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const time = tick === null ? t : tick * 0.01;
  const x = piece === 6 ? input.x - 0.5 : 0,
    y = piece === 6 ? input.y - 0.5 : 0;
  for (let i = 0; i < 1250; i++) {
    const a = rand() * TAU,
      depth = (rand() + time * 0.023) % 1;
    const d = (64 + rand() * 270) / (0.12 + depth);
    const sx = d * cos(a) - (85 * x) / (depth + 0.18),
      sy = d * sin(a) - (85 * y) / (depth + 0.18);
    c.globalAlpha = sin(PI * depth) * (0.4 + 0.33 * sin(a * 30 + time));
    const size = 0.45 / (0.09 + depth);
    c.fillStyle = i % 3 ? ice : gold;
    c.fillRect(sx, sy, size, size);
    if (i % 53 === 0) gleam(c, sx, sy, 7 * size, gold);
  }
  c.globalAlpha = 1;
  c.restore();
}
function eruption(c, age, count) {
  const rand = randomSource(295 + count);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    c.strokeStyle = [gold, ice, ivory][k];
    c.lineWidth = 0.82 + k * 0.28;
    c.beginPath();
    for (let i = 0; i < 570; i++) {
      const a = rand() * TAU;
      const u = (age - rand() * 0.37) / 1.97;
      if (u <= 0 || u >= 1) continue;
      const d = 6 + (u * (135 + rand() * 310)) / (1.07 - u);
      const len = (2 + u * u * 205) * rand();
      const curl = a + 0.36 * sin(a * 3 + age) + 0.24 * cos(a * 7 - count);
      c.moveTo(cos(curl) * d, sin(curl) * d);
      c.lineTo(cos(curl + 0.014) * (d + len), sin(curl + 0.014) * (d + len));
    }
    c.globalAlpha = 0.6 * sin((PI * age) / 2.35);
    c.stroke();
  }
  c.restore();
}
