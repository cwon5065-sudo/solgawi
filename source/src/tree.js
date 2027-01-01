// The pine: trunk, boughs that bend, pads made of tufts. Every tuft is a piece of the game: cut, regrown, scored.
import { Z, OCC_CAST } from '../engine/pixelcore.js';
import { C, LIT } from './looks.js';
import { PASS } from './levels.js';

const W = 480, H = 270, RAD = Math.PI / 180;
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** points along a smooth line through pts @returns {number[][]} [x, y, share] */
function curve(pts, n) {
  const out = [];
  const P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let k = 0; k <= n; k++) {
    const f = k / n * (pts.length - 1), i = Math.min(pts.length - 2, f | 0), t = f - i, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    const q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    out.push([q(0), q(1), k / n]);
  }
  return out;
}
/** is (dx, dy) in a pad: a dome on a nearly flat foot; grow widens it */
const inPad = (dx, dy, rx, ry, grow = 0) => { const a = dx / (rx + grow), b = dy < 0 ? dy / (ry + grow) : dy / (ry * 0.34 + grow); return a * a + b * b <= 1; };

// ---- tufts: fans of needles, three sizes, four of each -------------------------------------------------
const FANS = [3, 5, 7].map((len, size) => [0, 1, 2, 3].map((v) => {
  const w = 15, h = 12, cx = 7, cy = 9, tone = new Int8Array(w * h).fill(-9), nx = new Float32Array(w * h), ny = new Float32Array(w * h), rnd = rng(size * 9 + v + 3);
  const put = (x, y, t, a) => { const i = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || tone[i] >= t) return; tone[i] = t; nx[i] = Math.cos(a) * 0.55; ny[i] = -Math.sin(a) * 0.75; };
  for (let y = -1 - (size > 0 ? 1 : 0); y <= 1; y++) for (let x = -size - 1; x <= size + 1; x++) put(cx + x, cy + y, -1, Math.PI / 2);
  const n = size === 2 ? 7 : 5;
  for (let k = 0; k < n; k++) {
    const a = (14 + 152 * (k + 0.5 + (rnd() - 0.5) * 0.5) / n) * RAD, l = len * (0.8 + rnd() * 0.3);
    for (let r = 0; r <= l; r += 0.7) put(Math.round(cx + Math.cos(a) * r), Math.round(cy - Math.sin(a) * r), r > l * 0.72 ? 2 : r > l * 0.4 ? 1 : 0, a);
  }
  const px = [];
  for (let i = 0; i < w * h; i++) if (tone[i] > -9) px.push([i % w - cx, (i / w | 0) - cy + 3, tone[i], nx[i], ny[i]]);
  return px;
}));

export function createTree(level, seed = level.id * 97) {
  const rnd = rng(seed), [fx, fy] = level.foot;
  const trunk = curve(level.trunk, 60).map(([x, y, t]) => [x + fx, y + fy, t]);
  const twin = level.twin ? curve(level.twin, 60).map(([x, y, t]) => [x + fx, y + fy, t]) : null;
  const at = (t, k = 0) => (k ? twin : trunk)[Math.round(t * 60)];
  const radius = (t, w = level.width) => w[0] * (1 - t) + w[1] * t;
  const boughs = level.boughs.map(([t, goal, len, rx, ry, off, back, k = 0], i) => ({ i, from: at(t, k), t, goal, ang: goal + off, len, rx, ry, back, wired: 0, snap: off === 0, sway: 0, fixed: false }));
  for (const [top, apex] of twin ? [[trunk[60], level.apex], [twin[60], level.twinApex]] : [[trunk[60], level.apex]]) boughs.push({ i: boughs.length, from: top, t: 1, goal: 90, ang: 90, len: 4, rx: apex[0], ry: apex[1], back: false, wired: 0, snap: true, sway: 0, fixed: true });
  const tip = (b, ang = b.ang) => [b.from[0] + Math.cos(ang * RAD) * b.len, b.from[1] - Math.sin(ang * RAD) * b.len * 0.9];

  // the goal, pad by pad: the points that want needles of that pad, and its own dotted outline
  const want = [], lines = [];
  for (const b of boughs) {
    const [tx, ty] = tip(b, b.goal), on = new Set();
    b.gx = tx; b.gy = ty;
    for (let y = -36; y <= 24; y++) for (let x = -50; x <= 50; x++) {
      if (inPad(x, y, b.rx, b.ry, 6)) on.add((Math.round(ty + y)) * W + Math.round(tx + x));
      if (x % 5 === 0 && y % 4 === 0 && inPad(x, y, b.rx, b.ry, -1)) want.push([tx + x, ty + y, b]);
    }
    const edge = [...on].filter((k) => !(on.has(k - 1) && on.has(k + 1) && on.has(k - W) && on.has(k + W))).map((k) => [k % W, k / W | 0]);
    edge.sort((p, q) => Math.atan2(p[1] - ty + 3, p[0] - tx) - Math.atan2(q[1] - ty + 3, q[0] - tx));
    lines.push({ b, edge, dots: edge.filter((_, i) => i % 6 < 3) });
  }

  /** tufts @type {any[]} */
  const tufts = [];
  for (const b of boughs) {
    const ph = rnd() * 6.3, wild = 0.34 + rnd() * 0.12;
    for (let row = -9; row <= 5; row++) for (let col = -13; col <= 13; col++) {
      const x = col * 5.2 + (row & 1 ? 2.6 : 0) + (rnd() - 0.5) * 1.6, y = row * 4.4 + (rnd() - 0.5) * 1.4;
      const core = inPad(x, y, b.rx, b.ry), a = Math.atan2(y, x);
      const g = (wild + 0.2 * Math.sin(a * 3 + ph) + 0.13 * Math.sin(a * 7 + ph * 2)) * 26;
      if (!core && (!inPad(x, y, b.rx, b.ry, Math.max(4, g)) || inPad(x, y, b.rx, b.ry, 2.4))) continue;
      tufts.push({ b, x, y, core, grow: 1, live: true, v: rnd() * 4 | 0, tone: rnd() < 0.24 ? 1 : rnd() < 0.3 ? -1 : 0, wx: 0, wy: 0 });
    }
  }
  tufts.sort((p, q) => p.y - q.y || p.x - q.x);

  // the trunk never moves: its px once
  const wood = [];
  const near = new Float32Array(W * H).fill(99);
  for (const [line_, w] of twin ? [[trunk, level.width], [twin, level.twinWidth]] : [[trunk, level.width]]) for (const [x, y, t] of line_) {
    const r = radius(t, w) + (t < 0.12 ? (0.12 - t) * 42 : 0);
    for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) {
      const X = Math.round(x + i), Y = Math.round(y + j), d = Math.hypot(X - x, Y - y) / r;
      if (d > 1 || Y > fy + 1 || X < 0 || Y < 0 || X >= W) continue;
      if (d < near[Y * W + X]) near[Y * W + X] = d;
    }
  }
  // bark: long plates with cracks between, like a turtle's back
  const plate = (x, y) => { let d1 = 99, d2 = 99, id = 0; const cx = Math.floor(x / 5), cy = Math.floor(y / 8); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = cx + i, v = cy + j, d = Math.hypot((u + 0.15 + 0.7 * hash(u, v)) * 5 - x, ((v + 0.15 + 0.7 * hash(v + 99, u)) * 8 - y) * 0.62); if (d < d1) { d2 = d1; d1 = d; id = hash(u + 7, v + 3); } else if (d < d2) d2 = d; } return d2 - d1 < 0.75 ? -2 : id > 0.66 ? 1 : id < 0.2 ? -1 : 0; };
  for (let y = 0; y <= Math.min(H - 1, fy + 1); y++) for (let x = 0; x < W; x++) {
    const d = near[y * W + x];
    if (d > 1) continue;
    let n = 0; for (let k = 1; k <= 8; k++) n += (near[y * W + x + k] <= 1 ? -1 : 0) + (near[y * W + x - k] <= 1 ? 1 : 0);
    const nx = Math.max(-1, Math.min(1, n / Math.max(3, level.width[0] * 0.9)));
    wood.push([x, y, 3 + plate(x, y), nx * 0.9, -0.15]);
  }
  // surface roots
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) for (let j = 0; j < 3 - (k / 4 | 0); j++) wood.push([Math.round(fx + s * (level.width[0] + 2 + k)), Math.round(fy + 1 - j + k * 0.1), j === 0 ? 2 : 3, s * 0.4, -0.6]);

  const limbs = boughs.filter((b) => !b.fixed);
  const T = { level, boughs, limbs, tufts, lines, match: 0, inside: 0, cover: 0, dirty: true, foot: level.foot, tip,
    /** where the tufts stand now */
    place() {
      for (const b of boughs) { const [x, y] = tip(b); b.x = x; b.y = y; }
      for (const t of tufts) { t.wx = t.b.x + t.x; t.wy = t.b.y + t.y; }
    },
    score() {
      T.place();
      let n = 0, good = 0;
      const grid = new Map();
      for (const t of tufts) if (t.live && t.grow > 0.4) {
        n++;
        if (T.isGood(t)) good++;
        const k = (t.wx / 8 | 0) + (t.wy / 8 | 0) * 64; (grid.get(k) ?? grid.set(k, []).get(k)).push(t);
      }
      let hit = 0;
      for (const [x, y, own] of want) {
        const gx = x / 8 | 0, gy = y / 8 | 0; let ok = false;
        for (let j = -1; j <= 1 && !ok; j++) for (let i = -1; i <= 1 && !ok; i++) for (const t of grid.get(gx + i + (gy + j) * 64) ?? []) if (t.b === own && (t.wx - x) ** 2 + (t.wy - y) ** 2 < 34) { ok = true; break; }
        if (ok) hit++;
      }
      T.inside = n ? good / n : 0; T.cover = hit / want.length;
      T.match = Math.round(100 * T.inside * T.cover);
      return T.match;
    },
    stars: (m = T.match) => PASS.filter((p) => m >= p).length,
    isGood: (t) => inPad(t.wx - t.b.gx, t.wy - t.b.gy, t.b.rx, t.b.ry, 2),
    /** the pad a place belongs to: the one whose goal or needles are nearest */
    padAt(x, y, reach = 1.7) { let best = null, d = reach; for (const b of boughs) for (const [cx, cy, k] of [[b.gx, b.gy, 1], [b.x, b.y, 1.1]]) { const q = Math.hypot((x - cx) / (b.rx + 6), (y - cy + 3) / (b.ry + 5)) * k; if (q < d) { d = q; best = b; } } return best; },
    /** The blades take what is out of its goal first, of any pad. Good needles go only where nothing else is in reach, and only of the pad `own`.
     *  @returns {any[]} */
    cut(x, y, own = null, reach = 8.5) {
      const near = tufts.filter((t) => t.live && Math.hypot(t.wx - x, t.wy - 2 - y) < reach), bad = near.filter((t) => !T.isGood(t));
      const off = bad.length ? bad : near.filter((t) => t.b === own && Math.hypot(t.wx - x, t.wy - 2 - y) < reach * 0.45);
      for (const t of off) { t.live = false; t.grow = 0; }
      if (off.length) T.dirty = true;
      return off;
    },
    /** a young shoot somewhere: a cluster of cut wild tufts grows again */
    sprout(r) {
      const dead = tufts.filter((t) => !t.live && !t.core);
      if (!dead.length) return null;
      const s = dead[r() * dead.length | 0];
      for (const t of dead) if (t.b === s.b && Math.hypot(t.x - s.x, t.y - s.y) < 8) { t.live = true; t.grow = 0.05; }
      return s;
    },
    /** core tufts a pad has lost */
    bare: (b) => { let n = 0; for (const t of tufts) if (t.b === b && t.core && !t.live) n++; return n; },
    water(x, y, r) {
      let n = 0;
      for (const t of tufts) if (!t.live && t.core && Math.hypot(t.wx - x, t.wy - y) < r) { t.live = true; t.grow = 0.05; n++; }
      return n;
    },
    growUp(dt) { let on = false; for (const t of tufts) if (t.live && t.grow < 1) { const a = t.grow * 3 | 0; t.grow = Math.min(1, t.grow + dt / 1.6); if ((t.grow * 3 | 0) !== a) on = true; } if (on) T.dirty = true; return on; },
    /** the finished tree: title and goal */
    finish() { for (const t of tufts) { t.live = t.core; t.grow = t.core ? 1 : 0; } for (const b of boughs) b.ang = b.goal; T.score(); T.dirty = true; },
    nearest(x, y, reach = 34) { let best = null, d = reach; for (const b of limbs) { const q = Math.min(Math.hypot((b.x - x) * 0.8, (b.y - y) * 1.3)); if (q < d) { d = q; best = b; } } return best; },
    paint(pb, hot = null) { paintTree(pb, T, wood, hot); T.dirty = false; },
  };
  T.score();
  return T;
}

const zWood = Z.PROP - 0.015, zPad = Z.PROP - 0.03;
function paintBough(pb, b, hot) {
  const [x0, y0] = b.from, x1 = b.x, y1 = b.y + b.sway * 0, n = Math.ceil(b.len * 1.3), r0 = b.fixed ? 2 : 3.2;
  const bow = b.len * 0.1;
  for (let k = 0; k <= n; k++) {
    const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bow, r = r0 * (1 - t) + 1.2 * t;
    for (let j = -3; j <= 3; j++) { if (Math.abs(j) > r) continue; const X = Math.round(x), Y = Math.round(y + j); pb.brush({ nx: 0, ny: Math.max(-1, Math.min(1, j / r)) * 0.8 }); pb.put(X, Y, C.BARK[hot ? 5 : j >= 2 ? 2 : 3 + (hash(X >> 1, Y) > 0.7 ? -1 : 0)]); }
    if (b.wired && k > 3 && k % 5 < 2) for (let j = -Math.ceil(r); j <= r; j++) { pb.brush({ nx: 0, ny: j / r * 0.5 }); pb.put(Math.round(x), Math.round(y + j), C.BARK[5]); }
  }
  // twigs that carry the pad
  for (let s = -1; s <= 1; s += 2) for (let k = 2; k < b.rx * 0.7; k++) { pb.brush({ nx: 0, ny: -0.3 }); pb.put(Math.round(x1 + s * k), Math.round(y1 + 2 - k * 0.12), C.BARK[2]); }
}
const MASK = new Uint8Array(W * H);
/** One pad's needles (the kept ones or the wild ones) in one dark outline, so that a pad never runs into the next. */
function paintPad(pb, T, b, core) {
  const sx = b.sway, list = T.tufts.filter((t) => t.b === b && t.live && t.core === core);
  if (!list.length) return;
  const fan = (t) => FANS[t.grow >= 1 ? 2 : t.grow > 0.45 ? 1 : 0][t.v], ramp = core ? C.PINE : C.LIME, lit = core ? LIT.PINE : LIT.LIME, last = ramp.length - 1, on = [];
  for (const t of list) { const X = Math.round(t.wx) + sx, Y = Math.round(t.wy); for (const [x, y] of fan(t)) { const k = (Y + y) * W + X + x; if (!MASK[k]) { MASK[k] = 1; on.push(k); } } }
  pb.brush({ mat: { ramp: lit, contrast: 0.6, cast: false }, nx: 0, ny: 0 });
  for (const k of on) for (const d of [1, -1, W, -W]) if (!MASK[k + d]) pb.put((k + d) % W, (k + d) / W | 0, ramp[0]);
  for (const k of on) MASK[k] = 0;
  pb.brush({ mat: { ramp: lit, contrast: 1.4, cast: false } });
  for (const t of list) {
    const body = (core ? 3 + (b.i % 2) : 2) + t.tone, X = Math.round(t.wx) + sx, Y = Math.round(t.wy), dx = Math.max(-1, Math.min(1, t.x / (b.rx + 6))), dy = Math.max(-1, Math.min(1, (t.y + b.ry * 0.25) / b.ry));
    for (const [x, y, k, nx, ny] of fan(t)) { pb.brush({ nx: Math.max(-1, Math.min(1, nx * 0.5 + dx * 0.6)), ny: Math.max(-1, Math.min(1, ny * 0.4 + dy * 0.7)) }); pb.put(X + x, Y + y, ramp[Math.max(core ? 1 : 2, Math.min(last, body + k - (dy > 0.5 ? 1 : 0)))]); }
  }
}
function paintTree(pb, T, wood, hot) {
  const bark = { mat: { ramp: LIT.BARK, contrast: 1.5, cast: false }, emis: 0, occ: OCC_CAST, ztest: false, ao: 0 };
  const pad = { z: zPad, occ: OCC_CAST, emis: 0, ztest: false, ao: 0 };
  for (const back of [true, false]) {
    if (!back) { pb.brush({ ...bark, z: zWood }); for (const [x, y, t, nx, ny] of wood) { pb.brush({ nx, ny }); pb.put(x, y, C.BARK[t]); } }
    for (const b of T.boughs) if (b.back === back) { pb.brush({ ...bark, z: zWood }); paintBough(pb, b, b === hot); pb.brush(pad); paintPad(pb, T, b, true); }
  }
  // what is to be cut lies over everything, whichever pad it grew from
  pb.brush(pad); for (const b of T.boughs) paintPad(pb, T, b, false);
}

/** the goal as a small ink drawing: put(x, y, strength 0..1) */
export function paintInk(level, put, cx, by, k) {
  const T = createTree(level), [fx, fy] = level.foot, q = rng(5);
  const mid = level.mid ?? 0;
  const X = (x) => Math.round(cx + (x - fx - mid) * k), Y = (y) => Math.round(by + (y - fy) * k);
  for (const b of T.boughs) { b.ang = b.goal; }
  T.place();
  for (const [pts, w0] of level.twin ? [[level.trunk, level.width[0]], [level.twin, level.twinWidth[0]]] : [[level.trunk, level.width[0]]]) for (const p of curve(pts, 160)) { const r = Math.max(1, Math.round((w0 * (1 - p[2]) + 2) * k)); for (let i = 0; i < r; i++) put(X(p[0] + fx) + i - (r >> 1), Y(p[1] + fy), 0.95); }
  for (const b of T.limbs) for (let t = 0; t <= 1; t += 0.02) put(X(b.from[0] + (b.x - b.from[0]) * t), Y(b.from[1] + (b.y - b.from[1]) * t), 0.8);
  for (const b of T.boughs) for (let y = -b.ry; y <= b.ry * 0.35; y += 1) for (let x = -b.rx; x <= b.rx; x += 1) if (inPad(x, y, b.rx, b.ry)) put(X(b.x + x), Y(b.y + y), y < -b.ry * 0.35 ? 0.5 : q() < 0.3 ? 0.65 : 0.8);
  const w = level.pot === 'tall' ? 15 : 30, h = level.pot === 'tall' ? 62 : 20;
  for (let y = 2; y < h; y++) for (let x = -w; x <= w; x++) if (y < 5 || Math.abs(x) < w - 3 - (y / h) * 4) put(X(fx + x), Y(fy + y), y < 5 ? 0.9 : 0.62);
}
