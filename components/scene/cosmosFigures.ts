// Coordinates relative to the centreline of each wall, on a 720-unit high frieze.
// Trace half the silhouette and turn it over on the axis. Garment folds cross that axis.
const standing = {
  edge: 'M0 85 C35 85 34 113 27 132 Q23 141 17 146 L19 161 C30 178 58 169 68 193 Q75 211 79 249 C80 266 89 275 90 292 L101 342 Q116 364 111 393 Q105 401 102 392 L93 364 Q87 378 85 366 L87 343 C70 306 70 321 58 270 L49 243 Q39 290 53 335 C63 379 42 455 46 478 Q53 518 36 594 C31 615 58 618 54 629 Q51 633 14 630 L10 611 Q14 601 10 575 C1 515 19 499 11 468 L0 385',
  engraving: `M-44 177 Q-18 200 0 229 Q12 198 45 177 M-22 164 Q-8 177 0 192 Q9 171 23 166
    M-48 242 Q-27 296 53 330 M48 242 Q31 278 5 296 M-48 315 Q-20 301 39 341
    M-54 338 Q-17 317 51 351 M-46 346 Q-28 358 5 357 M-52 354 Q-32 387 -34 462
    M50 362 Q19 402 36 484 M-62 201 Q-63 256 -96 343 M61 200 Q68 261 96 343
    M-16 146 Q0 160 16 146 M-16 594 Q-24 600 -37 597 M17 594 Q25 600 36 597`,
  threads: [
    'M-31 186 C-19 210 20 228 37 265 Q45 287 38 305',
    'M-35 351 C-28 386 -29 433 -34 472 S-28 563 -23 601',
    'M46 356 C37 392 26 445 30 468 S40 506 26 581',
    'M-62 191 Q-74 273 -97 346',
  ],
};

const seated = {
  edge: `M0 127 C17 119 26 137 16 154 L23 159 C52 166 50 201 46 217
    C56 207 53 235 43 237 Q39 253 28 267 L29 284 C53 288 55 308 88 315
    Q126 320 138 374 C143 411 148 402 166 433 C185 453 217 451 237 476
    C263 519 228 531 226 545 Q208 563 148 560 C93 555 80 585 0 580`,
  engraving: `M-18 155 Q0 160 18 155 M-23 160 Q-1 165 23 160 M-45 209 Q-30 182 0 192 Q33 181 45 209
    M-43 218 Q-41 200 -29 199 M43 218 Q42 200 29 199
    M-28 266 Q0 293 28 266 M-33 220 Q-20 214 -7 221 M33 220 Q20 214 7 221
    M-29 229 Q-18 235 -10 229 M29 229 Q18 235 10 229 M2 231 L-2 244 L4 245 M-10 255 Q0 258 10 255
    M-27 277 Q-14 328 15 352 M28 276 Q13 346 -55 409
    M40 291 Q22 361 -56 421 M52 302 Q33 370 -38 427 M-40 293 Q-31 332 -1 369
    M-48 302 Q-47 323 -6 374 M-86 317 Q-66 356 -90 394 M87 319 Q74 345 94 398
    M-109 332 Q-142 448 -44 456 M112 337 Q143 440 50 457
    M-150 416 Q-139 446 -92 471 M-77 385 C-73 422 -31 393 -24 451
    M76 378 C70 419 37 396 26 453 M-29 440 Q-18 428 -10 427 Q0 418 10 429 L29 438
    M-35 444 Q-18 458 0 449 Q16 456 35 445 M-46 452 Q0 475 49 451
    M-140 452 C-74 498 32 462 122 453 M-215 474 Q-145 446 -81 490
    M-234 508 C-195 561 -48 497 56 480 C142 461 182 442 215 480
    M229 495 Q215 534 125 524 C40 515 -66 581 -155 545
    M-97 548 Q-19 575 83 540 M-232 526 Q-212 550 -143 539`,
  threads: [
    'M-42 204 Q-32 179 0 190',
    'M-26 283 Q-24 313 -1 341',
    'M-112 341 C-115 407 -73 435 -43 434',
    'M-127 372 C-137 463 -56 472 -29 458',
    'M-212 487 C-206 547 -75 479 2 483',
    'M-135 548 C-18 546 138 455 201 479',
  ],
};

export function makeFigure(sitting: boolean, random: () => number) {
  const art = sitting ? seated : standing;
  const paper = document.createElement('canvas');
  paper.width = sitting ? 512 : 256;
  paper.height = 720;
  const ctx = paper.getContext('2d', { willReadFrequently: true })!;
  const axis = paper.width / 2;
  ctx.translate(axis, 0);
  const half = new Path2D(art.edge);
  const mirror = new DOMMatrix().scale(-1, 1);
  const edge = new Path2D(half);
  edge.addPath(half, mirror);
  ctx.fill(edge);
  const mask = ctx.getImageData(0, 0, paper.width, paper.height).data;
  const dust = [];
  for (let i = 0; i < 9400; i++) {
    const x = random() * paper.width, y = random() * 720;
    if (mask[((y | 0) * paper.width + (x | 0)) * 4 + 3]) {
      dust.push({ x: x - axis, y, seed: random(), depth: random() });
    }
  }
  ctx.clearRect(-axis, 0, paper.width, 720);
  const wash = ctx.createLinearGradient(-axis, 0, axis, 0);
  wash.addColorStop(0, '#ffc98033');
  wash.addColorStop(0.5, '#789aaa0a');
  wash.addColorStop(1, '#e2edff38');
  ctx.fillStyle = wash;
  ctx.fill(edge);
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = '#fff1ced6';
  ctx.stroke(edge);
  ctx.strokeStyle = '#fce1b185';
  ctx.lineWidth = 0.85;
  ctx.stroke(new Path2D(art.engraving));
  for (const thread of art.threads) {
    const line = new Path2D(thread);
    if (sitting) line.addPath(new Path2D(thread), mirror);
    for (let j = 0; j < 6; j++) {
      ctx.translate(1.2, 0.65);
      ctx.strokeStyle = 'rgba(252,222,169,' + (0.3 / (j + 1)) + ')';
      ctx.stroke(line);
    }
    ctx.translate(-7.2, -3.9);
  }
  return { paper, dust, axis };
}
