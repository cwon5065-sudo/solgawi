// 솔가위 — shape a pine bonsai to its goal before the sun is down. Engine: pixelcore.
import { createApp, setFrame, setStyle, bakeScene, Z, createWind, createLife, hexToLinear, materialId, makeStyle } from './engine/pixelcore.js';
import { createParticles } from './engine/particles.js';
import './src/sfx.js';
import { AIR } from './src/sfx.js';
import { LEVELS, PASS } from './src/levels.js';
import { C, LIT, env, lightAt } from './src/looks.js';
import { createTree, rng } from './src/tree.js';
import { paintRoom, paintGoal, paintLantern, paintPot, paintSky, startSky, LAMP, TABLE, WIN } from './src/room.js';
import { createHazards, S_AIR } from './src/hazards.js';
import { drawHud, hitUi, drawTool } from './src/hud.js';

const W = 480, H = 270;
setFrame(W, H); setStyle({ seed: 7 });
const TREE = { x: 112, y: 14, w: 256, h: 214 };                                    // the part of the play layer that is made anew
const SAVE = 'solgawi.v1';
const REFILL = 12;                                                                // seconds until the can has one more pour
const load = () => { try { return JSON.parse(localStorage.getItem(SAVE) || '{}') || {}; } catch { return {}; } };
const keep = (s) => { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* a private window: this visit only */ } };
const S_BIT = makeStyle({ z: Z.PROP - 0.06, occ: 0, emis: 0, outline: null, shade: 'flat' });
const PS_STYLES = { solid: makeStyle({ z: Z.PROP - 0.1, occ: 0, emis: 0, outline: null, shade: 'flat', mat: materialId({ unlit: true, cast: false }) }) };
const MAT = { pine: materialId({ ramp: LIT.PINE, cast: false }), lime: materialId({ ramp: LIT.LIME, cast: false }) };

/** keys, by the event so that nothing is lost between two ticks @type {string[]} */
const KEYS = [];
addEventListener?.('keydown', (e) => { if (!e.repeat) KEYS.push(e.code); if (['Space', 'Enter', 'Tab'].includes(e.code)) e.preventDefault(); });

const scene = (app) => {
  let baked, play, sky, base, life, wind, ps, rnd;
  const saved = load();
  /** everything the HUD reads */
  const G = { mode: 'title', level: LEVELS[0], tree: null, tool: 'cut', time: 0, left: 0, hour: 0.5, shown: 0, start: 0, water: 3, waterMax: 3, guide: true, mute: !!saved.mute, hot: null, grab: null, mouse: { x: -50, y: -50, down: false, touch: false },
    snip: 0, pour: 0, over: '', best: saved.best || {}, stars: saved.stars || {}, open: 1, result: null, note: '', noteT: 0, t: 0, ui: '', press: '' };
  const reopen = () => { G.open = 1; for (const l of LEVELS) if (G.stars[l.id] > 0) G.open = Math.max(G.open, Math.min(LEVELS.length, l.id + 1)); };
  reopen();
  let sprout = 0, skyT = -1, lanternStep = -1, swayT = 0, litter = [], beat = 0, bird = null, slide = 0, scoreT = 0, tickS = 99, bendS = 0, haz = null;
  const say = (id, pitch = 1, gain = 1) => { if (!G.mute) app.audio?.play(id, { pitch, gain }); };
  const store = () => keep({ best: G.best, stars: G.stars, mute: G.mute });
  const note = (s, t = 3) => { G.note = s; G.noteT = t; };

  const copy = (dst, src, r) => { for (const k of ['albedo', 'aux', 'mat']) { const n = k === 'mat' ? 2 : 4; for (let y = r.y; y < r.y + r.h; y++) { const a = (y * W + r.x) * n; dst[k].set(src[k].subarray(a, a + r.w * n), a); } } };
  const snapshot = () => ({ albedo: play.albedo.slice(), aux: play.aux.slice(), mat: play.mat.slice() });
  let room;
  /** pot and goal of a level on the clean room, kept as the ground the tree is painted on */
  function setStage(level, goal) {
    copy(play, room, { x: 0, y: 0, w: W, h: H });
    paintGoal(play, goal); paintPot(play, level);
    if (lanternStep > 0) paintLantern(play, lanternStep / 4);
    base = snapshot();
    app.renderer.updateLayerRect('play', 0, 0, W, H, true);
  }
  function repaint() { copy(play, base, TREE); G.tree.paint(play, G.hot && G.tool === 'bend' ? G.hot : null); app.renderer.updateLayerRect('play', TREE.x, TREE.y, TREE.w, TREE.h, true); }

  function toTitle() { haz.reset(null); G.mode = 'title'; G.level = LEVELS[1]; G.tree = createTree(G.level); G.tree.finish(); G.hour = 0.62; litter = []; G.result = null; setStage(G.level, null); repaint(); }
  function begin(level) {
    G.level = level; G.tree = createTree(level); G.mode = 'brief'; G.start = 0; G.time = level.time; G.left = level.time; G.water = G.waterMax = level.water ?? 3; G.refill = 0; haz.reset(level); G.tool = 'cut'; G.hour = 0; G.grab = G.hot = null; G.result = null;
    litter = []; sprout = level.sprout; rnd = rng(app.param('demo', false) ? level.id * 31 + 5 + app.param('luck', 0) * 977 : Math.random() * 2 ** 31 | 0);       // every round its own luck tickS = 99; G.first = G.tree.match; G.shown = G.tree.match;
    setStage(level, level); repaint(); say('pluck', 1); say('pluck', 1.5);
  }
  function finish() {
    if (G.mode !== 'play') return;
    const m = G.tree.score(), stars = G.tree.stars(m), points = m * 100 + (stars ? Math.round(G.left) * 20 : 0);
    G.grab = G.hot = null; G.mode = 'result'; slide = 0; haz.end();
    const was = G.best[G.level.id] || 0;
    G.result = { match: m, stars, points, left: Math.round(G.left), record: points > was && stars > 0, why: G.tree.inside < G.tree.cover ? 'over' : 'bare', at: 0 };
    if (stars) { G.best[G.level.id] = Math.max(was, points); G.stars[G.level.id] = Math.max(G.stars[G.level.id] || 0, stars); reopen(); }
    store(); say('bell', stars ? 1 : 0.7); G.tree.dirty = true;
    if (stars) for (const b of G.tree.boughs) ps.burst(ps.types.spark, b.x, b.y - 6, 5);
  }
  function command(id) {
    G.press = id; 
    if (id === 'mute') { G.mute = !G.mute; store(); return; }
    if (id.startsWith('go')) { const n = +id.slice(2); if (n <= G.open) { say('settle'); begin(LEVELS[n - 1]); } else { say('tap', 0.6); note('앞 단계를 먼저 통과하세요', 2); } return; }
    say('tap');
    if (id === 'home') toTitle();
    else if (id === 'retry') begin(G.level);
    else if (id === 'next') { const l = LEVELS[G.level.id]; l ? begin(l) : toTitle(); }
    else if (id === 'done') finish();
    else if (id === 'guide') G.guide = !G.guide;
    else if (id === 'start') { G.mode = 'play'; note(G.level.tip, 6); }
    else if (['cut', 'bend', 'water'].includes(id)) { G.tool = id; G.grab = null; G.hot = null; G.tree.dirty = true; }
  }
  const fall = (t) => { litter.push({ x: t.wx, y: t.wy, vx: (rnd() - 0.5) * 26, vy: -14 - rnd() * 20, a: rnd() * 6, core: t.core, rest: 0, floor: TABLE + 2 + rnd() * 9 }); if (litter.length > 110) litter.splice(litter.findIndex((l) => l.rest), 1); };

  function snipAt(x, y) {
    if (haz.covers(x, y)) return false;
    if (haz.snip(x, y)) { say('snip'); return true; }
    const off = G.tree.cut(x, y, G.pad);
    if (!off.length) return false;
    for (const t of off) fall(t);
    say('snip', 0.92 + rnd() * 0.2, 0.8);
    if (off.some((t) => G.tree.isGood(t)) && G.noteT <= 0 && off.filter((t) => G.tree.isGood(t)).length > 1) note('남길 잎을 잘랐어요. 물을 주면 다시 납니다', 2.4);
    return true;
  }
  function pourAt(x, y) {
    if (G.water <= 0) { note(`물이 차는 중이에요. ${Math.ceil((1 - G.refill) * REFILL)}초 뒤 한 칸`, 2); say('tap', 0.6); return; }
    G.water--; G.pour = 0.6; say('pour');
    const n = G.tree.water(x, y, 30);
    for (let i = 0; i < 3; i++) ps.burst(ps.types.drop, x - 10 + i * 10, y - 16, 7);
    note(n ? `잎 ${n}곳이 다시 자랍니다` : '이 근처에는 되살릴 잎이 없어요', 2);
  }

  /** ?demo=1: a gardener who plays by himself; for recordings and for the check that each level can be won */
  const bot = { i: 0, wait: 0, x: 240, y: 150, press: false, pause: 0, s: [0, 0, 0] };
  function demo(dt) {
    const M = G.mouse, T = G.tree;
    if (G.mode === 'title') { if ((bot.wait += dt) > 1) { bot.wait = 0; begin(LEVELS[app.param('level', 1) - 1]); } return; }
    if (G.mode === 'brief') { if ((bot.wait += dt) > 1.5) { bot.wait = 0; command('start'); } return; }
    if (G.mode !== 'play') return;
    if ((bot.pause -= dt) < 0) { bot.pause = 0.35; bot.s = [0, rnd() - 0.5, rnd() - 0.5]; }
    const shake = (k) => bot.s[k] * 2 * app.param('shake', 0);
    const go = (x, y, v) => { const d = Math.hypot(x - bot.x, y - bot.y), s = Math.min(1, v * dt / Math.max(0.01, d)); bot.x += (x - bot.x) * s; bot.y += (y - bot.y) * s; return d < 1.5; };
    const crooked = T.limbs.find((b) => Math.abs(b.ang - b.goal) > 1.5);
    M.down = false;
    const L = haz.list(), foe = app.param('noshoo', false) ? null : L.tits[0] || L.pies.find((q) => Math.hypot(q[0] - bot.x, q[1] - bot.y) < 24);
    const dry = app.param('nowater', false) || G.water <= 0 ? null : T.boughs.map((b) => [b, T.bare(b)]).sort((a, b) => b[1] - a[1]).find((q) => q[1] >= (G.left < 14 || T.inside > 0.97 ? 4 : 13));
    if (foe) { G.grab = null; bot.see = (bot.see ?? 0) + dt; if (bot.see > app.param('react', 0.5) && go(foe[0], foe[1], app.param('hand', 95) * 2.2)) { M.down = !bot.was; if (M.down) bot.see = 0; } }
    else if (L.worms[0] && !G.grab) { bot.see = 0; if (G.tool !== 'cut') command('cut'); if (go(L.worms[0][0], L.worms[0][1], app.param('hand', 95))) M.down = true; }
    else if (dry && !G.grab) { if (G.tool !== 'water') command('water'); if (go(dry[0].x, dry[0].y - 4, app.param('hand', 95))) M.down = !bot.was && T.bare(dry[0]) > 0; }
    else if (crooked) {
      bot.see = 0;
      if (G.tool !== 'bend') command('bend');
      if (G.grab !== crooked) { if (go(crooked.x, crooked.y, 160)) { M.down = true; G.grab = crooked; } } else { const [x, y] = T.tip(crooked, crooked.goal); M.down = true; go(x, y, 60); }
    } else {
      if (G.tool !== 'cut') command('cut');
      let best = null, d = 1e9;
      for (const t of T.tufts) if (t.live && t.grow > 0.4 && !T.isGood(t)) { const q = Math.hypot(t.wx - bot.x, t.wy - bot.y); if (q < d) { d = q; best = t; } }
      if (best) { const ox = best.x / (Math.hypot(best.x, best.y) || 1), oy = best.y / (Math.hypot(best.x, best.y) || 1); go(best.wx + ox * 4 + shake(1), best.wy - 2 + oy * 4 + shake(2), app.param('hand', 95)); M.down = d < 9; }
      else if (T.match >= app.param('goal', 96) && !haz.any()) command('done'); else go(240, 120, 60);
    }
    M.x = bot.x; M.y = bot.y;
  }

  const self = {
    camera: { x: 0, y: 0 },
    enter() {
      baked = bakeScene({ seed: 7, view: [W, H], size: [W, H], layers: [{ name: 'sky', z: 1, parallax: 1 }, { name: 'play', z: Z.SURFACE, parallax: 1 }],
        stages: [{ name: 'sky', paint(c) { startSky(c.layers.sky); paintSky(c.layers.sky, 0.5, 0); } }, { name: 'room', paint(c) { c.layers.play.needMat(); paintRoom(c.layers.play); } }] });
      play = baked.buffers.play; sky = baked.buffers.sky; play.relief = null;
      room = snapshot(); rnd = rng(5);
      lightAt(0.5); app.renderer.setEnvironment(env); app.renderer.preloadPalette('sol'); app.setLayers(baked);
      wind = createWind({ x: 10, gust: 16, seed: 3 });
      ps = createParticles({ capacity: 500, seed: 4, types: {
        drop: { blend: 'solid', burst: 8, angle: 90, spread: 50, speed: [30, 70], life: [0.3, 0.6], gravity: 260, size: [1.6, 1], alpha: [0.9, 0.5], colors: [0xb8d8d4, 0x98c6d2] },
        spark: { blend: 'solid', burst: 8, angle: -90, spread: 200, speed: [14, 46], life: [0.5, 1.1], gravity: 20, drag: 2, size: [1.8, 1], alpha: [1, 0], colors: [0xfffbe0, 0xffe08a] },
        puff: { blend: 'solid', burst: 5, angle: -90, spread: 200, speed: [16, 50], life: [0.25, 0.6], gravity: 60, drag: 3, size: [2, 1], alpha: [0.9, 0], colors: [C.PAPER[5], C.PAPER[3]] },
        needle: { blend: 'solid', burst: 4, angle: -90, spread: 160, speed: [20, 60], life: [0.3, 0.6], gravity: 160, wind: 1, size: [1.4, 1], alpha: [1, 0.6], colors: [C.LIME[4], C.LIME[3]] } } });
      haz = createHazards({ G, say, note, rnd: () => rnd(), burst: (k, x, y, n) => ps.burst(ps.types[k], x, y, n), fall: (q) => fall(q), loop: (id) => (G.mute ? null : app.audio?.loop(id, { gain: 0.35 })) });
      G.haz = haz;
      life = createLife({ wind, particles: ps, emit: ps.types, view: [W, H], seed: 7 });
      lanternStep = -1; toTitle();
      if (app.param('play', 0)) { begin(LEVELS[app.param('play', 1) - 1]); command('start'); }
    },
    update(dt) {
      G.t += dt; G.snip = Math.max(0, G.snip - dt); G.pour = Math.max(0, G.pour - dt); G.noteT = Math.max(0, G.noteT - dt);
      const P = app.input.pointer, M = G.mouse, robot = app.param('demo', false);
      if (!robot && P.x >= 0) { M.px = M.x; M.py = M.y; M.x = P.x; M.y = P.y; M.touch = P.type === 'touch'; }
      while (KEYS.length) {
        const k = KEYS.shift(), play_ = G.mode === 'play';
        if (k === 'KeyM') command('mute');
        else if (play_ && k === 'Digit1') command('cut'); else if (play_ && k === 'Digit2') command('bend'); else if (play_ && k === 'Digit3') command('water');
        else if (play_ && k === 'KeyG') command('guide'); else if (play_ && k === 'Enter') command('done');
        else if (G.mode !== 'title' && k === 'KeyR') command('retry'); else if (G.mode !== 'title' && k === 'Escape') command('home');
        else if (G.mode === 'title' && /^Digit[1-8]$/.test(k)) command('go' + k.slice(5)); else if (G.mode === 'title' && (k === 'Enter' || k === 'Space')) command('go' + G.open);
        else if (G.mode === 'brief' && (k === 'Enter' || k === 'Space')) command('start');
        else if (G.mode === 'result' && (k === 'Enter' || k === 'Space')) command(G.result.stars ? 'next' : 'retry');
      }
      G.over = hitUi(G, M.x, M.y);
      G.pad = G.mode === 'play' && !G.over ? G.grab || G.tree.padAt(M.x, M.y) : null;
      if (robot) demo(dt);
      const down = robot ? M.down : P.down; let pressed = robot ? M.down && !bot.was : P.pressed; bot.was = M.down;
      if (pressed && G.mode === 'play' && !G.over && haz.press(M.x, M.y)) { pressed = false; G.snip = 0.25; }
      if (pressed && !robot) { G.ui = G.over; G.press = ''; if (G.over) command(G.over); else if (G.mode === 'brief') { command('start'); G.ui = 'start'; } }
      if (!down) { G.ui = ''; G.press = ''; if (G.grab && !robot) { G.grab = null; } }

      if (G.mode === 'play') {
        const T = G.tree, free = down && !G.ui;
        if (G.tool === 'cut' && free) {
          // the blades close eight times a second while the hand is down: a pace, not an eraser
          if (G.snip <= 0) { if (haz.press(M.x, M.y, true)) say('snip', 1.15, 0.35); else if (!snipAt(M.x, M.y)) { if (pressed) say('snip', 1.15, 0.35); } G.snip = 0.125; }
        } else if (G.tool === 'water' && pressed && !G.over) pourAt(M.x, M.y);
        else if (G.tool === 'bend') {
          const hot = G.grab || (M.touch && !down ? null : T.nearest(M.x, M.y));
          if (hot !== G.hot) { G.hot = hot; T.dirty = true; }
          if (pressed && !robot && !G.over && hot) { G.grab = hot; G.off = [hot.x - M.x, hot.y - M.y]; }
          const b = G.grab;
          if (b && down) {
            const ox = robot ? 0 : G.off[0], oy = robot ? 0 : G.off[1];
            let to = Math.atan2(-(M.y + oy - b.from[1]) / 0.9, M.x + ox - b.from[0]) * 180 / Math.PI, d = ((to - b.ang + 540) % 360) - 180;
            to = Math.max(b.goal - 42, Math.min(b.goal + 42, b.ang + d));
            if (Math.abs(to - b.goal) < 3.2) to = b.goal;
            const step = Math.max(-110 * dt, Math.min(110 * dt, to - b.ang));
            if (Math.abs(step) > 0.05) {
              b.ang += step; b.wired = 1; T.dirty = true; scoreT = 1;
              if ((bendS += Math.abs(step)) > 7) { bendS = 0; say('bend', 0.9 + rnd() * 0.3, 0.5); }
              if (b.ang !== b.goal) b.snap = false;
            }
            if (b.ang === b.goal && !b.snap) { b.snap = true; say('settle'); T.place(); ps.burst(ps.types.spark, b.x, b.y - 8, 10); note('딱 맞았어요!', 1.4); }
          }
        }
        if (G.water >= G.waterMax) G.refill = 0;
        else if ((G.refill += dt / REFILL) >= 1) { G.refill = 0; G.water++; G.filled = 0.6; say('drop_in', 1, 0.6); }
        G.filled = Math.max(0, (G.filled || 0) - dt);
        if (T.growUp(dt)) scoreT = 1;
        if ((sprout -= dt * haz.rush()) <= 0) { sprout = G.level.sprout * (0.8 + rnd() * 0.5); T.sprout(rnd); }
        if (T.dirty || scoreT) { T.score(); scoreT = 0; }
        G.left = Math.max(0, G.left - dt); G.hour = 1 - G.left / G.time;
        const s = Math.ceil(G.left); if (s <= 10 && s < tickS && s > 0) { tickS = s; say('tick', s <= 3 ? 1.5 : 1); }
        if (G.left <= 0) finish();
      } else if (G.mode === 'result') { G.result.at += dt; if (G.result.at > 0.3 && G.hour > 0.95 && G.hour < 1.1) G.hour += dt * 0.05; }
      G.shown += Math.sign(G.tree.match - G.shown) * Math.min(Math.abs(G.tree.match - G.shown), 60 * dt);

      // the room answers the hour
      const lamp = Math.max(0, Math.min(4, Math.round((G.hour - 0.56) * 28)));
      if (lamp !== lanternStep) { lanternStep = lamp; paintLantern(play, lamp / 4); const r = { x: LAMP.x - 20, y: LAMP.y - 24, w: 40, h: 64 }; copy(base, play, r); app.renderer.updateLayerRect('play', r.x, r.y, r.w, r.h, false); if (lamp === 1 && G.mode === 'play') say('ignite', 1, 0.4); }
      if (G.t - skyT > 0.33 || G.t < skyT) { skyT = G.t; paintSky(sky, G.hour, G.t); app.renderer.updateLayerRect('sky', WIN.x - WIN.r - 2, WIN.y - WIN.r, WIN.r * 2 + 4, TABLE - WIN.y + WIN.r, false); }
      if ((swayT -= dt) <= 0) {
        const windy = haz.lean(0) !== null;
        swayT = windy ? 0.07 : 0.25;
        for (const b of G.tree.boughs) {
          // a pad goes one px at a time and rests before it goes back, or its dark outline shimmers
          const to = haz.lean(b.i) ?? (wind.at(b.x, b.y) + Math.sin(G.t * 1.3 + b.i * 0.9) * 0.3 > (b.sway ? 0.35 : 0.7) ? 1 : 0);
          if (to !== b.sway && (windy || G.t - (b.swayAt ?? -9) > 0.9)) { b.sway += Math.sign(to - b.sway); b.swayAt = G.t; G.tree.dirty = true; }
        }
      }
      haz.update(dt, G.mode === 'play');
      if (G.tree.dirty) repaint();
      for (const l of litter) if (!l.rest) {
        l.vy = Math.min(70, l.vy + 190 * dt); l.vx += (Math.sin(G.t * 5 + l.a) * 30 - l.vx) * dt * 2; l.x += l.vx * dt; l.y += l.vy * dt;
        if (l.y >= l.floor) { l.y = l.floor; l.rest = 1; }
      }
      if (!bird && rnd() < dt / 9 && G.hour < 0.9 && !G.level.trouble) { const d = rnd() < 0.5 ? 1 : -1; bird = { x: d > 0 ? 126 : 354, y: 46 + rnd() * 60, d, n: 2 + (rnd() * 3 | 0) }; }
      if (bird && ((bird.x += bird.d * 22 * dt) < 120 || bird.x > 360)) bird = null;
      const b0 = beat; beat += dt * 1.9;
      for (const [b, p] of AIR) { const k = Math.floor(b0 / 32) * 32 + b; if ((k >= b0 && k < beat) || (k + 32 >= b0 && k + 32 < beat)) say('pluck', p, 0.33); }
      life.update(dt, self.camera); ps.update(dt, null, wind.sample);
    },
    render(r) {
      lightAt(G.hour);
      r.batch.style(S_BIT);
      for (const l of litter) { const c = l.core ? C.PINE : C.LIME, k = l.core ? 4 : 3; r.batch.style({ mat: l.core ? MAT.pine : MAT.lime }); const f = l.rest ? 0 : Math.floor(G.t * 7 + l.a) & 1, x = Math.round(l.x), y = Math.round(l.y); if (f) { r.batch.rect(x, y - 2, 1, 5, c[k]); r.batch.rect(x + 1, y - 1, 1, 2, c[k + 1]); } else { r.batch.rect(x - 2, y, 5, 1, c[k]); r.batch.rect(x - 1, y - 1, 3, 1, c[k + 1]); } }
      if (bird) { r.batch.style(S_AIR); r.batch.style({ z: 0.9 }); for (let i = 0; i < bird.n; i++) { const x = Math.round(bird.x - bird.d * i * 9), y = Math.round(bird.y + (i % 2) * 5 + i * 2), up = Math.floor(G.t * 5 + i * 0.7) & 1; if (Math.hypot(x - WIN.x, y - WIN.y) > WIN.r - 5) continue; r.batch.rect(x - 1, y, 2, 1, 0x3a4278); r.batch.rect(x - 3, y + (up ? -1 : 1), 2, 1, 0x3a4278); r.batch.rect(x + 1, y + (up ? -1 : 1), 2, 1, 0x3a4278); } }
      // pollen in the window
      r.batch.style(S_AIR); for (let i = 0; i < 9; i++) { const k = (G.t * 0.05 + i * 0.37) % 1, x = WIN.x - 80 + ((i * 53 + G.t * 5) % 160), y = 205 - k * 150 + Math.sin(G.t + i * 2) * 4; if (Math.floor(G.t * 1.5 + i * 1.7) % 3) r.batch.rect(Math.round(x), Math.round(y), 1, 1, 0xfffbe0); }
      haz.draw(r);
      life.draw(r.batch, 0, r.camera); life.draw(r.batch, 1); ps.drawInto(r.batch, r.fx, PS_STYLES); life.drawFx(r.fx); life.lights(r);
      { const f = 1 + 0.03 * Math.round(Math.sin(G.t * 3.1) * 1.4); r.addLight({ x: LAMP.x, y: LAMP.y + 6, radius: 230, color: hexToLinear(0xffb878), intensity: (0.07 + 0.05 * Math.max(0, Math.min(1, (G.hour - 0.8) * 4))) * Math.max(0.002, lanternStep) * f, kind: 'point' }); }
    },
    drawUi(ui) { drawHud(ui, G); if (!G.mouse.touch || G.mouse.down || app.input.pointer.down) drawTool(ui, G); },
    inspect: () => ({ mode: G.mode, level: G.level.id, match: G.tree.match, first: G.first, left: +G.left.toFixed(1), tool: G.tool, hour: +G.hour.toFixed(2), result: G.result, stars: G.stars, water: G.water, foes: haz.any(), sparrows: haz.visits.sparrow.join(''), magpies: haz.visits.magpie.join(''), lean: haz.lean(0), see: haz.list(), bare: G.tree.boughs.map((b) => G.tree.bare(b)), inside: +G.tree.inside.toFixed(2), cover: +G.tree.cover.toFixed(2), boughs: G.tree.limbs.map((b) => [Math.round(b.x), Math.round(b.y), +(b.ang - b.goal).toFixed(1)]) }),
    boxes: () => { let x0 = 999, y0 = 999, x1 = 0; for (const t of G.tree.tufts) if (t.live) { x0 = Math.min(x0, t.wx - 7); x1 = Math.max(x1, t.wx + 7); y0 = Math.min(y0, t.wy - 9); } return [{ name: 'pine', x: x0, y: y0, w: x1 - x0, h: G.level.foot[1] - y0, hero: true }]; },
    life: () => (life ? life.stats : null),
  };
  return self;
};

const view = document.getElementById('view');
view.style.touchAction = 'none'; view.style.cursor = 'none';
// small windows: the picture is drawn at the next whole scale and brought to the window's size, so it always fills it
const fit = () => {
  const d = devicePixelRatio || 1, f = Math.min(innerWidth * d / W, innerHeight * d / H), n = Math.ceil(f);
  const s = f < 8 && f > 0 && !Number.isInteger(f) ? [W * n / d, H * n / d, f / n] : null;
  Object.assign(view.style, s ? { position: 'absolute', width: `${s[0]}px`, height: `${s[1]}px`, left: `${(innerWidth - s[0]) / 2}px`, top: `${(innerHeight - s[1]) / 2}px`, transform: `scale(${s[2]})`, imageRendering: Number.isInteger(f) ? 'pixelated' : 'auto' }
    : { position: 'static', width: '100vw', height: '100vh', transform: 'none', imageRendering: 'pixelated' });
};
if (typeof innerWidth === 'number' && view.getBoundingClientRect && !new URLSearchParams(location.search).has('paused')) { fit(); addEventListener('resize', fit); }
// let the page paint its line of text before the graphics card is asked to get ready (a second or more on a first visit)
if (typeof requestAnimationFrame === 'function' && !new URLSearchParams(location.search).has('paused')) await Promise.race([new Promise((go) => requestAnimationFrame(() => setTimeout(go, 30))), new Promise((go) => setTimeout(go, 300))]);
const app = await createApp({ canvas: view, width: W, height: H, seed: 7, rendererOptions: { nopasses: 'gi,shafts' }, scenes: { main: scene }, initial: 'main', audio: { manifest: {} } });
if (globalThis.__px) globalThis.__px.life = () => app.scene.life();
app.start();
document.getElementById('wait')?.remove();
