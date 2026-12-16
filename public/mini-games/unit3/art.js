// Draw in scene coordinates. The viewport transform is set by gallery.js.
const { PI, sin, cos, sqrt, hypot, atan2, floor, max, min, exp } = Math;
const TAU = 2 * PI;
const jade = '#80b8b1',
  ivory = '#b1d4ce',
  ice = '#6598be';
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
  circle(c, x, y, r * 0.135, '#c0d9d6', 0);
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
      const grain = rand() * 3;
      if (piece === 6) {
        pixels.data[k++] = 1 + dust * 0.055 + grain;
        pixels.data[k++] = 5 + dust * 0.29 + grain;
        pixels.data[k++] = 9 + dust * 0.35 + grain;
      } else {
        // Oxidised copper dust on near-black paper.
        const rust = (dust * 0.18 + 13 * fall) * (1 + 0.42 * v);
        pixels.data[k++] = 7 + rust + grain;
        pixels.data[k++] = 3 + rust * 0.31 + grain;
        pixels.data[k++] = 4 + rust * 0.22 + grain;
      }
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
    c.globalAlpha = 0.04 + rand() ** 3 * (piece === 6 ? 0.46 : 0.23);
    c.fillStyle = piece === 7 ? '#c57959' : i % 5 ? '#8aacc4' : jade;
    c.fillRect(x, y, r, r);
    if (piece === 6 && i % 216 === 0) gleam(c, x, y, (3 + rand() * 6) / sqrt(unit), i % 3 ? ice : jade);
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
  c.globalCompositeOperation = 'source-over';
  const centers = [];
  for (let band = 0; band < 4; band++) {
    const count = [68, 47, 28, 14][band],
      samples = [540, 472, 396, 307][band];
    const color = ['#6eaea7', '#427ca8', '#428979', '#696b96'][band];
    const l = band * 0.89;
    for (let row = 0; row < count; row++) {
      const v = row / count - 0.5,
        dust = row % 4 === 0,
        hot = row % 17 === 0;
      const q = v * (0.78 + 0.36 * cos(b)) + 0.13 * l;
      const width = hot ? 1.65 : dust ? 1.18 : 0.96;
      const crest = hot ? floor(samples * (0.45 + 0.41 * sin(row * 71 + band + t * 0.32))) : -1;
      c.fillStyle = hot ? ivory : color;
      c.globalAlpha = hot ? 0.68 : dust ? 0.23 : 0.46;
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

// Equal masses with softened gravity. Outside the central field a soft return
// force prevents an escape from leaving a gallery screen empty indefinitely.
function integrate(state) {
  const bodies = state.map((b) => ({ ...b }));
  for (let n = 0; n < 10; n++) {
    for (const b of bodies) {
      for (const m of bodies)
        if (m !== b) {
          const x = m.x - b.x,
            y = m.y - b.y,
            r = x * x + y * y + 0.004;
          const k = 0.001 / (r * sqrt(r));
          b.u += x * k;
          b.v += y * k;
        }
      const radius = sqrt(b.x * b.x + b.y * b.y);
      if (radius > 1.6) {
        const k = (0.001 * 7 * (radius - 1.6) ** 2) / radius;
        b.u -= k * b.x;
        b.v -= k * b.y;
      }
    }
    for (const b of bodies) {
      b.x += 0.001 * b.u;
      b.y += 0.001 * b.v;
    }
  }
  return bodies;
}

const memory = 1600;
function nextFrame(prev) {
  const bodies = integrate(prev.bodies);
  const ref = prev.ref ? integrate(prev.ref) : null;
  const extent = max(
    ...bodies.map((b) => max(Math.abs(b.y) / 1.14, Math.abs(b.x) / 1.6)),
    ...(ref || []).map((b) => max(Math.abs(b.y) / 1.14, Math.abs(b.x) / 1.6)),
  );
  const scale = min(260, 260 / max(1, extent));
  return { bodies, ref, scale: min(scale, prev.scale + 0.22), step: prev.step + 1 };
}
function initialFrames() {
  const bodies = [
    { x: -0.151, y: -0.922, u: 0.483, v: -0.057 },
    { x: 0.625, y: 0.391, u: -0.14, v: 0.447 },
    { x: -0.474, y: 0.531, u: -0.344, v: -0.391 },
  ];
  // Only prime the past trail. Future positions are solved as time passes.
  const past = [{ bodies, ref: null, step: 0, scale: 260 }];
  while (past.length < 925) past.push(nextFrame(past.at(-1)));
  return past;
}

const pigments = ['#d9a46d', '#bd4936', '#c58a80'];
function orbits(c, frames, index, scale, branch) {
  const now = frames[index];
  c.save();
  c.scale(scale, scale);
  c.lineCap = 'round';
  for (let j = 0; j < 3; j++) {
    const color = pigments[j];
    if (now.ref) {
      c.beginPath();
      for (let i = max(0, index - 680); i <= index; i++) {
        const ref = frames[i].ref;
        if (ref && frames[i].step >= branch.step) c.lineTo(ref[j].x, ref[j].y);
      }
      c.setLineDash([0.014, 0.028]);
      c.lineWidth = 0.94 / scale;
      c.strokeStyle = color + 'a3';
      c.stroke();
      c.setLineDash([]);
    }
    // Draw short sections of the past at diminishing density. No future trail.
    for (let end = index; end > 0 && end > index - 1220; end -= 64) {
      const start = max(0, end - 64);
      const age = index - end;
      const alpha = exp(-age / 460);
      c.globalAlpha = alpha;
      for (let band = -3; band <= 3; band++) {
        c.beginPath();
        for (let k = start; k <= end; k++) {
          const { x, y, u, v } = frames[k].bodies[j];
          const speed = hypot(u, v) || 1;
          const d =
            band *
            0.008 *
            (0.72 + 0.48 * sin(frames[k].step * 0.039 + j) + 0.21 * cos(frames[k].step * 0.1 + band * 0.17));
          c.lineTo(x - (d * v) / speed, y + (d * u) / speed);
        }
        c.lineWidth = (band === 0 ? 1.72 : 0.8) / scale;
        c.strokeStyle = color + (band === 0 ? 'f0' : '92');
        c.stroke();
      }
      c.fillStyle = color;
      for (let k = start; k < end; k++) {
        const { x, y } = frames[k].bodies[j],
          rand = randomSource((frames[k].step + 1) * 3723 + j);
        for (let n = 0; n < 6; n++) {
          const r = rand() ** 2 * 0.091,
            a = rand() * TAU,
            size = 0.002 + rand() * 0.005;
          c.fillRect(x + r * cos(a), y + r * sin(a), size, size);
        }
      }
    }
    c.globalAlpha = 1;
  }
  c.beginPath();
  for (const { x, y } of now.bodies) c.lineTo(x, y);
  c.closePath();
  c.strokeStyle = '#bd80664a';
  c.lineWidth = 0.75 / scale;
  c.stroke();
  c.restore();
  for (let j = 0; j < 3; j++) {
    const b = now.bodies[j],
      x = b.x * scale,
      y = b.y * scale,
      color = pigments[j];
    if (now.ref) {
      const a = now.ref[j];
      circle(c, a.x * scale, a.y * scale, 5, '#100809', 0);
      circle(c, a.x * scale, a.y * scale, 5, color, 1.2);
    }
    c.save();
    glow(c, x, y, 54, color, 0.34);
    // A dark, rim-lit sphere with a thin penumbra.
    const shade = c.createRadialGradient(x - 5, y - 5, 1, x, y, 13);
    shade.addColorStop(0, color);
    shade.addColorStop(0.68, '#63281e');
    shade.addColorStop(1, '#1a0908');
    circle(c, x, y, 12, shade, 0);
    circle(c, x, y, 12, color, 1.2);
    circle(c, x, y, 16, color + '77', 0.7);
    if (branch && branch.star === j) {
      const age = (now.step - branch.step) / 85;
      if (age < 1.6) {
        c.globalAlpha = 1 - age / 1.6;
        circle(c, x, y, 20 + age * 56, color, 1.2);
      }
    }
    c.restore();
  }
}

// The nearest dust crosses the frame faster than the fixed sky.
function drift(c, t, input) {
  const rand = randomSource(745);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const time = t;
  const x = input.x - 0.5,
    y = input.y - 0.5;
  for (let i = 0; i < 1250; i++) {
    const a = rand() * TAU,
      depth = (rand() + time * 0.023) % 1;
    const d = (64 + rand() * 270) / (0.12 + depth);
    const sx = d * cos(a) - (85 * x) / (depth + 0.18),
      sy = d * sin(a) - (85 * y) / (depth + 0.18);
    c.globalAlpha = sin(PI * depth) * (0.4 + 0.33 * sin(a * 30 + time));
    const size = 0.45 / (0.09 + depth);
    c.fillStyle = i % 3 ? ice : jade;
    c.fillRect(sx, sy, size, size);
    if (i % 53 === 0) gleam(c, sx, sy, 7 * size, jade);
  }
  c.globalAlpha = 1;
  c.restore();
}
function eruption(c, age, count) {
  const rand = randomSource(295 + count);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    c.strokeStyle = [jade, ice, ivory][k];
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
    c.globalAlpha = 0.32 * sin((PI * age) / 2.35);
    c.stroke();
  }
  c.restore();
}
