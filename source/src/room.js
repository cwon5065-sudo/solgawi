// The room: plaster wall with a moon window, table, scroll, lantern, pots; and the sky seen through the window.
import { Z, OCC_CAST, paintSurface, shapeRect, shapeFn, formFlat, formPlane, formRelief, formRound, patternOf, patternSum, bakeOcclusion, valueNoise, shapeProfile } from '../engine/pixelcore.js';
import { C, LIT, SKY, SUN } from './looks.js';
import { paintInk } from './tree.js';

export const WIN = { x: 240, y: 121, r: 104 }, TABLE = 222, LAMP = { x: 408, y: 186 }, SCROLL = { x: 28, y: 28, w: 84, h: 126 };
const W = 480, H = 270, ramp = (k, contrast = 1.5, more = {}) => ({ ramp: LIT[k], contrast, ...more });
const box = (pb, x, y, w, h, k, step, n = [0, 0]) => { pb.brush({ nx: n[0], ny: n[1] }); pb.rect(x, y, w, h, C[k][step]); };

// trowelled plaster: wide quiet patches, a few short strokes along them
const PLASTER = (F) => { const a = valueNoise(F.u * 0.021, F.v * 0.034, 11) + 0.35 * valueNoise(F.u * 0.07, F.v * 0.13, 5), s = valueNoise(F.u * 0.06, F.v * 0.5, 21); return a > 0.9 ? 1 : a < 0.42 && s > 0.35 ? -1 : s > 0.86 ? 1 : 0; };
export function paintRoom(pb) {
  // wall: plaster, with a low board dado
  const wall = shapeFn(0, 0, W, TABLE + 2, (x, y) => (Math.hypot(x + 0.5 - WIN.x, y + 0.5 - WIN.y) > WIN.r ? 1 : 0));
  paintSurface(pb, wall, formFlat(),
    { ramp: C.WALL, body: 3, pattern: PLASTER, occ: 0, light: { ramp: LIT.WALL, contrast: 1.5 } }, { z: Z.WALL });
  // posts and the beam above
  for (const x of [0, 126 - 6, 354, 474]) {
    const s = shapeRect(x, 0, x === 0 || x === 474 ? 6 : 7, TABLE + 2);
    const keep = shapeFn(s.x, s.y, s.w, s.h, (i, j) => (Math.hypot(i + 0.5 - WIN.x, j + 0.5 - WIN.y) > WIN.r + 4 ? 1 : 0));
    paintSurface(pb, keep, formRound({ of: 'cylinder', box: [s.x, s.y, s.w, s.h] }), { ramp: C.WOOD, body: 3, pattern: patternOf('streaks', { along: 'v', cell: 3, seed: x }), occ: 0, light: { ramp: LIT.WOOD, contrast: 1.4 } }, { z: Z.WALL - 0.02 });
  }
  // the ring: a round moulding, each px turned away from its middle line
  pb.brush({ z: Z.WALL - 0.03, occ: OCC_CAST, mat: ramp('WOOD', 1.6, { gloss: 0.2 }), emis: 0, ztest: false });
  for (let y = 0; y < TABLE + 2; y++) for (let x = WIN.x - 112; x <= WIN.x + 112; x++) {
    const dx = x + 0.5 - WIN.x, dy = y + 0.5 - WIN.y, d = Math.hypot(dx, dy), q = (d - WIN.r - 1.5) / 4;
    if (Math.abs(q) > 1) continue;
    const a = Math.atan2(dy, dx), seam = Math.abs(((a * 8 / Math.PI) % 1 + 1) % 1 - 0.5) < 0.02;
    pb.brush({ nx: dx / d * q * 0.9, ny: dy / d * q * 0.9 });
    pb.put(x, y, C.WOOD[seam ? 2 : Math.abs(q) > 0.75 ? 3 : 4]);
  }
  // table: a top seen a little from above and its thick front
  paintSurface(pb, shapeRect(0, TABLE, W, 13), formPlane({ origin: [0, TABLE], pitch: 62 }), { ramp: C.WOOD, body: 4, pattern: patternSum(patternOf('boards', { along: 'u', cell: [150, 13], seed: 8 }), patternOf('streaks', { along: 'u', cell: 4, seed: 2 })), occ: 0, light: { ramp: LIT.WOOD, contrast: 1.5 } }, { z: 0.54 });
  paintSurface(pb, shapeRect(0, TABLE + 13, W, 3), formPlane({ origin: [0, TABLE], pitch: 20 }), { ramp: C.WOOD, body: 5, occ: 0, light: { ramp: LIT.WOOD, contrast: 1.5 } }, { z: 0.52 });
  paintSurface(pb, shapeRect(0, TABLE + 16, W, H - TABLE - 16), formFlat(), { ramp: C.WOOD, body: 2, pattern: patternSum(patternOf('boards', { along: 'u', cell: [190, 16], seed: 5 }), patternOf('streaks', { along: 'u', cell: 3, seed: 7 })), occ: 0, light: { ramp: LIT.WOOD, contrast: 1.2 } }, { z: 0.53 });
  paintScroll(pb);
  paintCan(pb, 62, TABLE + 6);
  paintLantern(pb, 0);
  bakeOcclusion(pb, { reach: 7 });
}

function paintScroll(pb) {
  const { x, y, w, h } = SCROLL;
  pb.brush({ z: Z.WALL - 0.03, occ: 0, emis: 0, mat: ramp('WOOD'), ztest: false });
  for (const t of [0.3, 0.7]) pb.brush({ nx: 0, ny: 0 }).line(x + w * 0.5, y - 9, x + w * t, y, C.WOOD[2], 1);
  pb.brush({ mat: ramp('GLAZE', 1.2) }); box(pb, x, y, w, h, 'GLAZE', 2);
  for (let j = 2; j < h; j += 6) for (let i = 2 + (j % 12 ? 3 : 0); i < w - 1; i += 6) { box(pb, x + i, y + j, 2, 1, 'GLAZE', 3); }
  pb.brush({ mat: ramp('PAPER', 1.2) }); box(pb, x + 5, y + 10, w - 10, h - 20, 'PAPER', 4);
  pb.brush({ mat: ramp('WOOD') });
  for (const yy of [y - 2, y + h - 2]) for (let j = 0; j < 5; j++) box(pb, x - 4, yy + j, w + 8, 1, 'WOOD', j < 2 ? 4 : 3, [0, (j - 2) * 0.4]);
}
/** the goal on the paper, or an empty sheet for the title */
export function paintGoal(pb, level) {
  const { x, y, w, h } = SCROLL;
  pb.brush({ z: Z.WALL - 0.03, occ: 0, emis: 0, ztest: false, nx: 0, ny: 0, mat: ramp('PAPER', 1.2), ao: 0 });
  pb.rect(x + 5, y + 10, w - 10, h - 20, C.PAPER[4]);
  for (let j = 0; j < h - 20; j++) for (let i = 0; i < w - 10; i++) if (valueNoise((x + i) * 0.35, (y + j) * 0.07, 9) > 0.78) pb.put(x + 5 + i, y + 10 + j, C.PAPER[3]);
  if (!level) return;
  paintInk(level, (i, j, s) => { if (i > x + 6 && i < x + w - 6 && j > y + 11 && j < y + h - 12) pb.put(i, j, C.PAPER[s > 0.78 ? 0 : s > 0.6 ? 1 : 2]); }, x + w / 2, level.pot === 'tall' ? y + 66 : y + h - 32, 0.4);
  // a seal
  pb.brush({ mat: ramp('CLAY', 1.2) }); pb.rect(x + w - 17, y + h - 21, 6, 7, C.CLAY[3]); pb.rect(x + w - 15, y + h - 19, 2, 3, C.CLAY[5]);
}
function paintCan(pb, x, y) {
  const body = shapeRect(x - 13, y - 17, 26, 17), m = { ramp: C.CLAY, body: 2, occ: OCC_CAST, light: { ramp: LIT.CLAY, contrast: 2, gloss: 0.4 } };
  pb.brush({ ztest: false });
  paintSurface(pb, body, formRound({ of: 'cylinder', box: [body.x, body.y, body.w, body.h], bands: 4 }), m, { z: Z.PROP, ztest: false });
  pb.brush({ z: Z.PROP, occ: OCC_CAST, mat: ramp('CLAY', 1.7, { gloss: 0.5 }), emis: 0, ztest: false, nx: 0, ny: -0.7 });
  pb.rect(x - 14, y - 18, 28, 2, C.CLAY[4]);
  pb.line(x + 12, y - 5, x + 27, y - 19, C.CLAY[3], 3);
  pb.rect(x + 24, y - 23, 6, 4, C.CLAY[4]);
  for (let a = 0; a <= Math.PI; a += 0.06) pb.rect(Math.round(x - Math.cos(a) * 11), Math.round(y - 18 - Math.sin(a) * 13), 2, 2, C.CLAY[3]);
}
/** lit 0..1 in steps: the paper's own glow */
export function paintLantern(pb, lit) {
  const { x, y } = LAMP, w = 30, h = 46, x0 = x - 15, y0 = y - 16;
  pb.brush({ z: Z.PROP, occ: 0, emis: Math.round(lit * 105), mat: ramp('PAPER', 1.2), ztest: false, nx: 0, ny: 0, ao: 0 });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const d = Math.hypot((i - 15) / 15, (j - 25) / 24);
    pb.put(x0 + i, y0 + j, C.PAPER[lit > 0 ? (d < 0.55 ? 5 : d < 0.95 ? 4 : 3) : 4]);
  }
  pb.brush({ emis: 0, mat: ramp('WOOD') });
  for (const i of [0, 14, 28]) pb.rect(x0 + i, y0, 2, h + 4, C.WOOD[i === 14 ? 2 : 3]);
  for (const j of [0, 15, 30, h - 2]) pb.rect(x0, y0 + j, w, j === 0 || j === h - 2 ? 2 : 1, C.WOOD[2]);
  pb.brush({ ny: -0.7 }); pb.rect(x0 - 3, y0 - 3, w + 6, 3, C.WOOD[4]); pb.rect(x0 + 5, y0 - 6, w - 10, 3, C.WOOD[3]);
  pb.rect(x0 - 2, y0 + h + 2, w + 4, 3, C.WOOD[3]);
}
export function paintPot(pb, level) {
  const [fx, fy] = level.foot, tall = level.pot === 'tall', k = level.pot === 'celadon' ? 'GLAZE' : 'CLAY', cx = fx + (level.shift ?? 0), m = { ramp: C[k], body: level.pot === 'celadon' ? 3 : 2, occ: OCC_CAST, light: { ramp: LIT[k], contrast: 2, gloss: level.pot === 'celadon' ? 0.4 : 0 } };
  const hw = tall ? 21 : 36, top = fy + 2, foot = TABLE + 5;
  const body = shapeProfile(cx, top + 3, foot - top - 6, (t) => tall ? hw - 2 - 3 * t : hw - 3 - 5 * t * t);
  paintSurface(pb, body, formRound({ of: 'cylinder', box: [cx - hw, top, hw * 2, foot - top], bands: 5, tilt: [0.9, 0.45, 0, -0.5, -0.95] }), m, { z: Z.PROP + 0.01, ztest: false });
  pb.brush({ z: Z.PROP + 0.005, occ: OCC_CAST, mat: ramp(k, 1.7, { gloss: 0.4 }), emis: 0, ztest: false, ao: 0 });
  for (let i = -hw; i <= hw; i++) { const nx = i / hw * 0.8; pb.brush({ nx, ny: -0.5 }); pb.rect(cx + i, top, 1, 2, C[k][4]); pb.brush({ nx, ny: 0.3 }); pb.rect(cx + i, top + 2, 1, 2, C[k][3]); }
  if (tall) for (const j of [0.28, 0.72]) for (let i = -hw + 3; i <= hw - 3; i++) { pb.brush({ nx: i / hw * 0.8, ny: 0.2 }); pb.rect(cx + i, Math.round(top + (foot - top) * j), 1, 1, C[k][4]); }
  else for (let i = -hw + 10; i < hw - 9; i += 9) { pb.brush({ nx: 0, ny: 0 }); pb.rect(cx + i, top + 9, 5, 1, C[k][4]); pb.rect(cx + i + 4, top + 10, 1, 3, C[k][4]); pb.rect(cx + i + 2, top + 12, 2, 1, C[k][4]); }
  for (const s of [-1, 1]) { pb.brush({ nx: s * 0.4, ny: 0.2 }); pb.rect(cx + s * (hw - 13) - 5, foot - 3, 10, 4, C[k][2]); }
  // moss
  pb.brush({ z: Z.PROP, mat: ramp('PINE', 1.4) });
  for (let i = -hw + 2; i <= hw - 2; i++) { const t = Math.round(1.6 + 2.6 * Math.sqrt(1 - (i / hw) ** 2) * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.31)))); for (let j = 0; j < t; j++) { pb.brush({ nx: i / hw * 0.5, ny: -0.7 + j * 0.15 }); pb.put(cx + i, top - 1 - j, C.PINE[((i * 7 + j * 3) % 5 === 0) ? 6 : 5 - (j < 1 ? 1 : 0)]); } }
  // a stone
  if (!tall) { pb.brush({ mat: ramp('WALL', 1.6) }); const sx = cx + (fx > cx ? -20 : 21); for (let i = -6; i <= 6; i++) for (let j = 0; j < 6 - Math.abs(i + 1) * 0.7; j++) { pb.brush({ nx: i / 7, ny: -0.4 }); pb.put(sx + i, top - 2 - j, C.WALL[j > 3 ? 4 : 3]); } }
}

// ---- the sky -------------------------------------------------------------------------------------------
const ROWS = [];
for (let y = WIN.y - WIN.r; y <= TABLE; y++) { const q = Math.floor(Math.sqrt(Math.max(0, WIN.r ** 2 - (y + 0.5 - WIN.y) ** 2))) + 2; ROWS.push([y, WIN.x - q, WIN.x + q]); }
const ridge = (x, k) => [150 - 20 * Math.sin(x * 0.021 + 0.6) - 8 * Math.sin(x * 0.067) - 3 * Math.sin(x * 0.19), 172 - 13 * Math.sin(x * 0.027 + 2.4) - 5 * Math.sin(x * 0.083 + 1), 196 - 8 * Math.sin(x * 0.035 + 4.4) - 4 * Math.abs(Math.sin(x * 0.21)) - 2 * Math.abs(Math.sin(x * 0.57))][k];
const RIDGE = [0, 1, 2].map((k) => Float32Array.from({ length: W }, (_, x) => Math.round(ridge(x, k))));
const CLOUDS = [[40, 62, 34, 5], [150, 88, 46, 6], [236, 47, 28, 4], [70, 118, 52, 5], [205, 131, 40, 4]];
/** h 0..1.15: the hour; t: seconds, for the clouds */
export function paintSky(pb, h, t) {
  const s = Math.max(0, Math.min(6.999, h * 6)), sun = h < 1.02, sx = Math.round(318 - 16 * h), sy = Math.round(62 + 98 * h * (0.55 + 0.45 * h));
  const A = pb.albedo;
  const clouds = CLOUDS.map(([x, y, w, q], i) => [((x + Math.floor(t * (1.1 + i * 0.25))) % 300) + 90, y, w, q]);
  for (const [y, x0, x1] of ROWS) for (let x = x0; x <= x1; x++) {
    const front = (y - 20) / 200, st = SKY[Math.max(0, Math.min(7, Math.floor(s + front * 0.9)))];
    let c;
    if (y >= RIDGE[2][x]) c = st[8]; else if (y >= RIDGE[1][x]) c = st[7]; else if (y >= RIDGE[0][x]) c = st[6];
    else {
      const f = (y - 16 + 5 * Math.sin(x * 0.03 + y * 0.01) + 3 * Math.sin(x * 0.071 + 2)) / 24;
      let b = Math.max(0, Math.min(5, f | 0));
      for (const [cx, cy, w, q] of clouds) { const dx = (x - cx) / w, top = q * (1 - dx * dx) * (0.7 + 0.3 * Math.sin(dx * 9 + cy)); if (Math.abs(dx) < 1 && y > cy - top && y <= cy + q * 0.25 * (1 - Math.abs(dx))) { b = Math.min(5, b + (y < cy - top * 0.35 ? 2 : 1)); break; } }
      c = st[b];
      if (sun) { const d = Math.hypot(x + 0.5 - sx, y + 0.5 - sy); if (d < 9) c = SUN[h < 0.45 ? 0 : h < 0.75 ? 1 : 2]; else if (d < 14 && b < 5) c = st[b + 1]; }
    }
    const i = (y * W + x) * 4; A[i] = c >> 16; A[i + 1] = (c >> 8) & 255; A[i + 2] = c & 255;
  }
}
export function startSky(pb) { pb.brush({ z: 1, occ: 0, emis: 0, mat: { unlit: true } }); pb.rect(WIN.x - WIN.r - 3, WIN.y - WIN.r - 3, WIN.r * 2 + 6, TABLE - WIN.y + WIN.r + 5, SKY[0][3]); }
