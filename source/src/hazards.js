// What gets in the gardener's way: magpies that fly before the tree, sparrows that strip it, gusts, caterpillars, showers.
// A level's `trouble` names what it has: { magpie, sparrow, gust, worm: { first, every, n }, rain: [from, to] } (seconds; rain: shares of the time).
import { createBody } from '../engine/body.js';
import { winged } from '../engine/body/winged.js';
import { CROW } from '../rows/winged.js';
import { Z, makeStyle, materialId } from '../engine/pixelcore.js';
import { C, LIT } from './looks.js';
import { WIN, TABLE } from './room.js';

const INKY = [0x0b0d16, 0x141a28, 0x1e2a3e, 0x2c4258, 0x44647a, 0x7898a4];
const MAGPIE = [CROW, { colors: { coat: INKY, pale: C.PAPER.slice(1), bill: INKY.slice(0, 4) }, tail: { len: 1.15 }, flight: { speed: 1.5 },
  marks: [{ on: 'trunk', s: [0, 0.62], ramp: 'pale', step: 1 }, { on: 'wing', u: [0.62, 0.92], ramp: 'pale', step: 1 }] }];
const SPARROW = [CROW, { colors: { coat: [0x2a1a18, 0x4c3430, 0x7a4c34, 0xa86c44, 0xcc9460, 0xe8c08c], pale: C.PAPER.slice(1), bill: C.BARK.slice(0, 4) }, head: { r: [0.23, 0.2, 0.19], eye: [0.1, 0.04, 0.12], beak: { len: 0.17, r: [0.08, 0.03], drop: 0.03 } },
  tail: { len: 0.5 }, beat: { like: 'quick', hz: 7 }, flight: { speed: 4 }, marks: [{ on: 'trunk', s: [0.1, 0.7], ramp: 'pale' }] }];
export const BIRD_COLORS = INKY;
/** in the last seconds nobody new comes: there would be no time to answer */
const LAST = 8;
/** what hangs in the air: its own tone, whatever the light */
export const S_AIR = makeStyle({ z: 0.3, occ: 0, emis: 0, outline: null, shade: 'flat', mat: materialId({ unlit: true, cast: false }) });
// nothing small or quick throws a shadow: it would run over the wall and the tree as a black flicker
const M_WORM = materialId({ ramp: LIT.CLAY, cast: false }), M_LEAF = materialId({ ramp: LIT.PINE, cast: false }), M_BIRD = materialId({ cast: false });
const S_WORM = makeStyle({ z: Z.PROP - 0.055, occ: 0, emis: 0, outline: null, shade: 'flat' });

/** how many come in one visit: the chance of 1, 2, 3 … birds, in per cent */
export const FLOCK = { sparrow: [20, 40, 30, 10], magpie: [60, 30, 10] };
/** a number of birds by those chances @param {number[]} odds @param {number} r 0..1 */
export function flockOf(odds, r) { let k = r * 100; for (let i = 0; i < odds.length; i++) if ((k -= odds[i]) < 0) return i + 1; return odds.length; }

export const NAMES = { magpie: '까치', sparrow: '참새', gust: '돌풍', worm: '송충이', rain: '소나기' };

/** @param {any} X { G, say, note, rnd(), burst(type, x, y, n, angle), fall(tuft), loop(id) } */
export function createHazards(X) {
  const body = (row, size, z, name) => createBody({ built: winged(), row, size, z, name, tone: 'form', mat: M_BIRD });
  const pies = [0, 1, 2].map((i) => ({ kind: 'magpie', B: body(MAGPIE, 92, 0.31, `pie${i}`), M: null, on: false }));
  const tits = [0, 1, 2, 3].map((i) => ({ kind: 'sparrow', B: body(SPARROW, 66, Z.PROP - 0.06, `tit${i}`), M: null, on: false }));
  const worms = [];
  const gust = { warn: 0, blow: 0, dir: 1, lines: [], leaves: [], gap: 0, hum: 0 };
  const HERALD = 2;                                                               // seconds of small wind before a gust
  const rain = { on: false, drops: Array.from({ length: 120 }, (_, i) => [i * 61 % 208, i * 97 % 200, 190 + (i * 37) % 70]) };
  /** who is still to fly in of the visit under way: [second, send] @type {any[]} */
  const queue = [], visits = { sparrow: [], magpie: [] };
  let T = {}, t = 0, next = {}, rainLoop = null, told = {};
  const tree = () => X.G.tree, G = X.G;
  const tell = (k, s, sec = 3.4) => { if (!told[k]) { told[k] = 1; X.note(s, sec); } };
  const side = () => (X.rnd() < 0.5 ? -1 : 1);

  function sendPie() {
    const p = pies.find((q) => !q.on); if (!p) return;
    const d = side(), b = tree().boughs[X.rnd() * tree().boughs.length | 0], x0 = d > 0 ? -50 : 530, cx = Math.max(200, Math.min(280, b.x)), cy = Math.max(66, Math.min(170, b.y)), r = 34;
    // in, one or two rounds before the crown, and out
    const rounds = 1 + (X.rnd() * 2 | 0), way = (u) => {
      if (u < 0.3) { const k = u / 0.3; return [x0 + (cx - x0) * k, 60 + (cy + r * 0.55 - 60) * k * k]; }
      if (u < 0.75) { const a = Math.PI / 2 - d * (u - 0.3) / 0.45 * Math.PI * 2 * rounds; return [cx + Math.cos(a) * r * 1.5, cy + Math.sin(a) * r * 0.55]; }
      const k = (u - 0.75) / 0.25; return [cx + (480 - x0 * 1 - cx) * k, cy + r * 0.55 + (40 - cy) * k * k];
    };
    p.on = true; p.flee = false; p.age = 0; p.in = 5.2 + rounds * 1.6;
    p.M = p.B.live({ x: x0, y: 60, face: d, life: 1, seed: X.rnd() * 99 | 0 }); p.M.follow(way, { in: p.in, land: false });
    X.say('caw', 1, 0.5); tell('magpie', '까치가 앞을 가려요. 눌러서 쫓아내세요');
  }
  function sendTit(n = 1) {
    const p = tits.find((q) => !q.on); if (!p) return;
    const pads = tree().boughs.filter((b) => !tits.some((q) => q.on && q.b === b)), wormy = pads.find((b) => worms.some((w) => w.b === b));
    const full = pads.map((b) => [b, tree().tufts.filter((q) => q.b === b && q.live && q.core).length]).sort((a, b) => b[1] - a[1]);
    if (!full.length) return;
    const b = wormy || full[X.rnd() * Math.min(3, full.length) | 0][0], d = side();
    Object.assign(p, { on: true, b, state: 'in', left: Math.ceil((T.sparrow.pecks ?? 7) * [1, 1, 0.75, 0.6][n - 1]), wait: 0, off: (X.rnd() - 0.5) * b.rx * 0.8, d });
    p.y0 = b.ry * 0.85;
    p.M = p.B.live({ x: d > 0 ? 110 : 370, y: 20 + X.rnd() * 40, face: d, life: 1, seed: X.rnd() * 99 | 0 });
    p.M.fly(b.x + p.off, b.y - p.y0, { in: 1.5 });
    X.say('tweet', 0.95 + X.rnd() * 0.2, 0.6);
  }
  function shoo(p, x) {
    if (p.flee || p.state === 'out') return;
    const M = p.M, d = x !== undefined && x > M.x ? -1 : x !== undefined ? 1 : side();
    if (p.kind === 'magpie') { p.flee = true; p.age = 0; p.in = 1.5; M.fly(d > 0 ? 540 : -60, 10, { in: 1.3, land: false }); X.say('caw', 1.2, 0.8); }
    else { p.state = 'out'; p.wait = 0; M.fly(d > 0 ? 400 : 80, -24, { in: 1, land: false }); X.say('tweet', 1.35, 0.7); }
    X.burst('puff', M.x, M.y - 5, 5);
  }
  function strip(p) {
    // one bite: what grows round the beak
    const M = p.M, bx = M.x + Math.cos(M.yaw || 0) * 9, w = worms.find((q) => q.b === p.b && Math.abs(q.x - bx) < 26);
    if (w) { worms.splice(worms.indexOf(w), 1); X.say('pop', 1, 0.7); X.note('참새가 송충이를 잡았어요!', 2); p.left = 0; return; }
    let best = null, d = 1e9;
    for (const q of tree().tufts) if (q.live && q.b === p.b && q.core) { const k = Math.hypot(q.wx - bx, (q.wy - M.y - 2) * 1.2); if (k < d) { d = k; best = q; } }
    if (!best) { p.left = 0; return; }
    for (const q of tree().tufts) if (q.live && q.b === p.b && Math.hypot(q.wx - best.wx, q.wy - best.wy) < 6.4) { q.live = false; q.grow = 0; if (X.rnd() < 0.5) X.fall(q); }
    tree().dirty = true; X.say('peck', 0.9 + X.rnd() * 0.3, 0.7); X.burst('needle', bx, M.y - 2, 4);
    tell('sparrow', '참새가 잎을 쪼아요! 눌러 쫓고 물로 되살리세요', 4.2);
  }
  function blow() {
    gust.blow = 1.5; X.say('whoosh', 0.6, 0.9);
    const limbs = [...tree().limbs].filter((b) => b !== G.grab).sort(() => X.rnd() - 0.5).slice(0, T.gust.n ?? 2);
    for (const b of limbs) b.push = Math.max(b.goal - 34, Math.min(b.goal + 34, b.ang + side() * (15 + X.rnd() * 9))) - b.ang;
    for (const p of tits) if (p.on) shoo(p);
  }

  const H = {
    reset(level) {
      T = level ? level.trouble || {} : {}; t = 0; told = {}; worms.length = queue.length = visits.sparrow.length = visits.magpie.length = 0; gust.warn = gust.blow = 0; gust.lines.length = gust.leaves.length = 0; H.stopRain();
      for (const p of [...pies, ...tits]) p.on = false;
      next = Object.fromEntries(['magpie', 'sparrow', 'gust', 'worm'].map((k) => [k, T[k] ? T[k].first : Infinity]));
    },
    stopRain() { if (rain.on) { rain.on = false; rainLoop?.stop?.(0.4); rainLoop = null; } },
    /** the round is over: who is here leaves */
    end() { for (const p of [...pies, ...tits]) if (p.on) shoo(p); next = { magpie: 1e9, sparrow: 1e9, gust: 1e9, worm: 1e9 }; queue.length = 0; gust.warn = 0; H.stopRain(); },
    /** A press: is somebody there to be scared? Blades that are held and only pass by (`held`) scare a sparrow that sits and eats, nobody in the air.
     *  @returns {boolean} */
    press(x, y, held = false) {
      for (const p of tits) if (p.on && p.state !== 'out' && (!held || p.state === 'eat') && Math.hypot(p.M.x - x, p.M.y - 10 - y) < (held ? 11 : 20)) { shoo(p, x); return true; }
      if (!held) for (const p of pies) if (p.on && !p.flee && Math.hypot((p.M.x - x) / 30, (p.M.y - y) / 20) < 1) { shoo(p, x); return true; }
      return false;
    },
    /** a bird before the blades: they do not close */
    covers: (x, y) => pies.some((p) => p.on && Math.hypot((p.M.x - x) / 26, (p.M.y - y) / 17) < 1),
    /** the blades reach a caterpillar @returns {boolean} */
    snip(x, y) { const i = worms.findIndex((w) => Math.hypot(w.x - x, w.y - y) < 9); if (i < 0) return false; const w = worms[i]; worms.splice(i, 1); X.burst('puff', w.x, w.y, 6); X.say('pop', 0.8, 0.8); X.note('송충이를 잡았어요', 1.5); return true; },
    /** how far the wind leans pad i now, whole px: a tremble before the gust, a hard lean in it; null = calm */
    lean(i) {
      if (gust.blow > 0) return gust.dir * (gust.blow < 0.25 ? 1 : gust.blow < 0.5 ? 2 : 3);
      if (gust.warn <= 0) return null;
      // a slow rocking that grows: 0 1 0 1 … then 1 2 1 2
      const u = HERALD - gust.warn + i * 0.11;
      return gust.dir * (Math.sin(u * 5.2) > 0 ? 1 : 0) + gust.dir * (u > 1.15 ? 1 : 0);
    },
    rush: () => (rain.on ? 3.2 : 1),
    update(dt, playing) {
      if (playing) {
        t += dt;
        for (const [k, send] of [['magpie', sendPie], ['sparrow', sendTit]]) if (t >= next[k]) {
          // one visit: how many is drawn by the odds; they come one behind the other
          const n = flockOf(FLOCK[k], X.rnd()); visits[k].push(n);
          for (let i = 0; i < n; i++) queue.push([t + i * (k === 'magpie' ? 0.8 : 0.4), () => send(n)]);
          next[k] = t + T[k].every * (0.85 + X.rnd() * 0.3); }
        while (queue.length && queue.some((q) => q[0] <= t)) { const i = queue.findIndex((q) => q[0] <= t), q = queue.splice(i, 1)[0]; if (G.left > LAST) q[1](); }
        if (t >= next.gust && G.left > LAST + HERALD) { gust.warn = HERALD; gust.gap = 0; gust.hum = 1; gust.dir = side(); next.gust = t + T.gust.every * (0.9 + X.rnd() * 0.2); X.note('바람이 일기 시작해요. 곧 돌풍이 붑니다', 2); X.say('whoosh', 0.35, 0.25); }
        if (gust.warn > 0) {
          // the small wind: a few short breaths and loose needles, more of them and faster as the gust comes near
          const k = 1 - gust.warn / HERALD;
          if ((gust.gap -= dt) <= 0) {
            gust.gap = 0.17 - 0.1 * k;
            gust.lines.push([gust.dir > 0 ? 124 : 356, 34 + X.rnd() * 170, 110 + 110 * k + X.rnd() * 40, 8 + 9 * k + X.rnd() * 5, 1]);
            const b = tree().boughs[X.rnd() * tree().boughs.length | 0];
            if (X.rnd() < 0.8) gust.leaves.push([b.x + (X.rnd() - 0.5) * b.rx, b.y - b.ry * 0.5, 60 + 70 * k + X.rnd() * 30, X.rnd() * 6]);
          }
          if (gust.hum && k > 0.5) { gust.hum = 0; X.say('whoosh', 0.45, 0.45); }
          if ((gust.warn -= dt) <= 0) blow();
        }
        if (t >= next.worm && worms.length < 3) { const b = tree().boughs[X.rnd() * tree().boughs.length | 0], d = side(); worms.push({ b, u: -d * b.rx * 0.9, d, x: b.x, y: b.y, eat: 1, age: 0 }); next.worm = t + T.worm.every * (0.85 + X.rnd() * 0.3); tell('worm', T.sparrow ? '송충이다! 가위로 잡거나 참새에게 맡기세요' : '송충이가 잎을 먹어요. 가위로 잡으세요', 4); }
        if (T.rain) { const f = 1 - G.left / G.time, on = f >= T.rain[0] && f < T.rain[1]; if (on && !rain.on) { rain.on = true; rainLoop = X.loop('rain'); X.note('소나기! 새순이 빨리 자라요', 3); } else if (!on && rain.on) { H.stopRain(); G.water = Math.min(G.waterMax, G.water + 2); X.note('비가 그쳤어요. 물통이 2칸 찼습니다', 3); } }
      }
      if (gust.blow > 0) {
        gust.blow -= dt;
        for (const b of tree().limbs) if (b.push) { const s = Math.sign(b.push) * Math.min(Math.abs(b.push), 40 * dt); b.ang += s; b.push -= s; b.snap = false; tree().dirty = true; if (Math.abs(b.push) < 0.01) b.push = 0; }
        if (gust.lines.length < 26) gust.lines.push([gust.dir > 0 ? 120 : 360, 30 + X.rnd() * 180, 300 + X.rnd() * 160, 10 + X.rnd() * 22]);
      }
      for (const l of gust.lines) l[0] += gust.dir * l[2] * dt;
      gust.lines = gust.lines.filter((l) => l[0] > 100 && l[0] < 380);
      for (const l of gust.leaves) { l[0] += gust.dir * l[2] * dt; l[3] += dt * 7; l[1] += (8 + Math.sin(l[3]) * 22) * dt; }
      if (gust.leaves.length) gust.leaves = gust.leaves.filter((l) => l[0] > 90 && l[0] < 390);
      for (const p of pies) if (p.on) { p.M.step(dt); p.age += dt; if (p.age > p.in) p.on = false; else if (!p.flee) for (const q of tits) if (q.on && q.state !== 'out' && Math.hypot(q.M.x - p.M.x, q.M.y - p.M.y) < 26) shoo(q, p.M.x); }
      for (const p of tits) if (p.on) {
        const M = p.M; M.step(dt); p.wait += dt;
        if (p.state === 'in') { if (!M.flying && p.wait > 0.6) { p.state = 'eat'; p.wait = 0.35; } else if (p.wait > 4) p.state = 'eat'; }
        else if (p.state === 'eat') {
          if (Math.hypot(M.x - p.b.x - p.off, M.y - p.b.y + p.y0) > 9) { shoo(p); continue; }              // the bough moved under it
          if (p.wait > 0.72 && !p.dip) { M.go('peck', 0.1); p.dip = true; }
          if (p.wait > 0.9) { strip(p); M.go('perch', 0.14); p.dip = false; p.wait = 0; if (--p.left <= 0 || !playing) shoo(p); }
        } else if (p.wait > 1.1) p.on = false;
      }
      for (const w of worms) {
        w.u += w.d * 4.2 * dt; if (Math.abs(w.u) > w.b.rx * 0.92) w.d = -Math.sign(w.u); w.age += dt;
        w.x = w.b.x + w.u; w.y = w.b.y - w.b.ry * 0.5 * Math.sqrt(Math.max(0, 1 - (w.u / w.b.rx) ** 2)) - 1;
        if (playing && (w.eat -= dt) <= 0) { w.eat = 0.55; for (const q of tree().tufts) if (q.live && q.core && q.b === w.b && Math.hypot(q.wx - w.x, q.wy - w.y) < 5.5) { q.live = false; q.grow = 0; tree().dirty = true; X.burst('needle', w.x, w.y, 2); break; } }
      }
    },
    draw(r) {
      if (rain.on) { r.batch.style(S_AIR); r.batch.style({ z: 0.9 }); for (const [x, y, v] of rain.drops) { const Y = WIN.y - WIN.r + (y + Math.floor(G.t * v * 1.6)) % 206, X0 = Math.round(WIN.x - 104 + ((x + Y * 0.12) % 208)); if (Math.hypot(X0 - WIN.x, Y - WIN.y) < WIN.r - 4 && Y < TABLE - 6) r.batch.rect(X0, Y, 1, 9, 0xeaf0dc); } }
      if (gust.lines.length) { r.batch.style(S_AIR); for (const [x0, y0, , l0, small] of gust.lines) {
          // a breath of wind: a stroke with a curled head, over a darker one so that it reads on a pale sky
          const x = Math.round(x0), y = Math.round(y0), l = Math.round(l0), d = gust.dir, seg = small ? [[0, 0, l], [l, -1, 1], [l + 1, -2, 1], [l + 1, -3, 1], [l - 1, -4, 2], [l - 2, -3, 1]] : [[0, 0, l]];
          for (const [c, dy] of [[0x7a9ea8, 1], [0xfffbe0, 0]]) for (const [u, v, n] of seg) r.batch.rect(d > 0 ? x + u : x - u - n + 1, y + v + dy, n, 1, c);
        } }
      if (gust.leaves.length) { r.batch.style(S_WORM); r.batch.style({ mat: M_LEAF }); for (const [x, y, , a] of gust.leaves) { const flat = Math.sin(a) > 0; r.batch.rect(Math.round(x), Math.round(y), flat ? 5 : 2, flat ? 2 : 4, C.PINE[a % 2 > 1 ? 5 : 3]); } }
      for (const w of worms) {
        r.batch.style(S_WORM); const k = Math.floor(w.age * 4) & 3;
        for (let i = 0; i < 5; i++) { const x = Math.round(w.x - w.d * i * 2), up = (i === 2 && k > 1) ? 2 : ((i === 1 || i === 3) && k > 1) ? 1 : 0, y = Math.round(w.y) - up; r.batch.style({ mat: M_WORM }); r.batch.rect(x, y - 2, 2, 3, i === 0 ? C.CLAY[1] : C.CLAY[i & 1 ? 3 : 5]); }
      }
      for (const p of tits) if (p.on) p.M.draw(r);
      for (const p of pies) if (p.on) p.M.draw(r);
    },
    list: () => ({ pies: pies.filter((p) => p.on && !p.flee).map((p) => [p.M.x, p.M.y]), tits: tits.filter((p) => p.on && p.state === 'eat').map((p) => [p.M.x, p.M.y - 9]), worms: worms.map((w) => [w.x, w.y]) }),
    sits: (b) => tits.some((p) => p.on && p.b === b && p.state !== 'out'),
    visits,
    any: () => queue.length + worms.length + tits.filter((p) => p.on).length + pies.filter((p) => p.on).length,
  };
  return H;
}
