// What lies over the picture: goal line, clock, match, tools, panels. Exact colours, whole px.
import { text, textWidth } from './text.js';
import { LEVELS, PASS } from './levels.js';
import { WIN, SCROLL } from './room.js';
import { NAMES } from './hazards.js';
const INK = 0x1a1418, PLATE = 0x2a1e20, LINE = 0x8a5138, CREAM = 0xf3ead2, DIM = 0xa8977c, GOLD = 0xffd070, LIME = 0xc4dc58, RED = 0xe0704c;

const art = (s) => { const rows = s.trim().split('\n').map((r) => r.trim()), w = rows[0].length, out = []; rows.forEach((r, y) => { for (let x = 0; x < w;) { const c = r[x]; let n = 1; while (x + n < w && r[x + n] === c) n++; if (c !== '.') out.push([x, y, n, c]); x += n; } }); return out; };
const INKS = { k: INK, s: 0xdfe6e4, g: 0x9aa8ac, r: 0xc2533c, d: 0x7c2e28, o: 0xd88a4a, y: 0xf4c078, b: 0x6fb0c8, w: 0xffffff, l: LIME };
const stamp = (ui, a, x, y, tint = 0) => { for (const [i, j, n, c] of a) ui.rect(x + i, y + j, n, 1, tint || INKS[c]); };
const ICON = {
  cut: art(`
  ..kk.........kk.
  .ksgk.......ksgk
  .ksgk......ksgk.
  ..ksgk....ksgk..
  ..ksgk...ksgk...
  ...ksgk.ksgk....
  ...ksgkksgk.....
  ....ksksgk......
  .....kskk.......
  ...kkrkrkkk.....
  ..krrrkkrrrk....
  .krkkrkkrkkrk...
  .krkkrkkrkkrk...
  .krrrdk.kdrrk...
  ..kddk...kddk...
  ...kk.....kk....`),
  bend: art(`
  ......kkkkk.....
  ....kkooookkk...
  ...kooykkkyook..
  ..kook.....kook.
  ..koykkkkkkkyok.
  .kookoooooook.ok
  .koykoykkkyokkok
  .kokkok...kokook
  .kokkok...kokook
  .koykoykkkyokok.
  .kookoooooookok.
  ..koykkkkkkkyok.
  ..kook.....kook.
  ...kooykkkyook..
  ....kkoooookk...
  ......kkkkk.....`),
  water: art(`
  ................
  ....kkkk........
  ...kykkyk.......
  ..kyk..kyk...kk.
  ..kyk..kyk..kyyk
  ..kkkkkkkk.kook.
  .kyyyyyyyykkok..
  .koooooooookok..
  .kyoooooooooyk..
  .kyooooooooyk...
  .kyoooooooyk....
  .koooooooook....
  .kddoooooddk....
  ..kkkkkkkkk.....
  ................
  ................`),
};
const SHUT = art(`
  .....kk.........
  ....ksgk........
  ....ksgk........
  ....ksgk........
  ....ksgk........
  ....ksgk........
  ....ksgk........
  .....ksk........
  .....ksk........
  ...kkrkrkkk.....
  ..krrrkkrrrk....
  .krkkrkkrkkrk...
  .krkkrkkrkkrk...
  .krrrdk.kdrrk...
  ..kddk...kddk...
  ...kk.....kk....`);

function plate(ui, x, y, w, h, line = LINE, fill = PLATE) { ui.rect(x + 1, y, w - 2, h, line); ui.rect(x, y + 1, w, h - 2, line); ui.rect(x + 1, y + 1, w - 2, h - 2, fill); }
function star(ui, x, y, on, s = 1) { const r = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.']; r.forEach((l, j) => { for (let i = 0; i < 7; i++) if (l[i] === '#') ui.rect(x + i * s, y + j * s, s, s, on ? GOLD : 0x5a4440); }); }
function button(ui, G, id, label, x, y, w, h, { on = false, off = false, strong = false } = {}) {
  const over = G.over === id && !off, down = G.press === id && G.ui === id, d = down ? 1 : 0;
  plate(ui, x, y + d, w, h, on || over ? GOLD : LINE, off ? 0x221a1c : strong ? (over ? 0xa84c34 : 0x8c3c2c) : over ? 0x46302c : PLATE);
  if (label) text(ui, label, x + w / 2, y + d + ((h - 13) >> 1), { align: 'center', color: off ? 0x6c5c54 : over || on ? 0xfff6dc : CREAM, font: strong ? 'b' : 'r' });
}
const TOOLS = [['cut', '가위', 128], ['bend', '철사', 194], ['water', '물', 260]];
/** the buttons of a mode: [id, x, y, w, h] */
function regions(G) {
  const r = [['mute', 452, 244, 20, 20]];
  if (G.mode === 'title') for (const l of LEVELS) r.push([`go${l.id}`, 364, 23 + (l.id - 1) * 16, 108, 15]);
  else r.push(['home', 8, 244, 34, 20]);
  if (G.mode === 'play') { for (const [id, , x] of TOOLS) r.push([id, x, 241, 62, 25]); r.push(['done', 330, 241, 70, 25], ['guide', 46, 244, 44, 20]); }
  if (G.mode === 'brief') r.push(['start', 196, 241, 88, 25]);
  if (G.mode === 'result') { if (G.result.stars) r.push(['next', 366, 120, 102, 20], ['retry', 366, 143, 102, 18]); else r.push(['retry', 366, 120, 102, 20]); }
  return r;
}
export function hitUi(G, x, y) { for (const [id, a, b, w, h] of regions(G)) if (x >= a && x < a + w && y >= b && y < b + h) return id; return ''; }

/** a colour for each pad's goal, far apart from its neighbours' */
const PADS = [0xfff2c0, 0xff9ec4, 0x8ce8ff, 0xffb454, 0xd0b4ff, 0xff8a70, 0x9cffc0, 0xffffff];
function goalLine(ui, G) {
  const draw = (l, hot) => {
    const c = PADS[l.b.i % PADS.length], px = hot ? l.edge : l.dots;
    for (const [x, y] of px) ui.rect(x - 1, y - 1, 3, 3, INK, hot ? 0.9 : 0.55);
    for (const [x, y] of px) ui.rect(x, y, 1, 1, c);
  };
  for (const l of G.tree.lines) if (l.b !== G.pad) draw(l, false);
  for (const l of G.tree.lines) if (l.b === G.pad) draw(l, true);
}
export function drawHud(ui, G) {
  const spot = Object.fromEntries(regions(G).map((r) => [r[0], r.slice(1)]));
  if ((G.mode === 'play' && G.guide) || G.mode === 'brief') goalLine(ui, G);
  button(ui, G, 'mute', '', ...spot.mute);
  { const [x, y] = spot.mute; ui.rect(x + 5, y + 8, 3, 4, CREAM); ui.rect(x + 8, y + 6, 2, 8, CREAM); if (G.mute) { for (let i = 0; i < 4; i++) { ui.rect(x + 12 + i, y + 8 + i, 1, 1, RED); ui.rect(x + 15 - i, y + 8 + i, 1, 1, RED); } } else { ui.rect(x + 12, y + 8, 1, 4, CREAM); ui.rect(x + 14, y + 6, 1, 8, CREAM); } }
  if (G.mode === 'title') {
    const cx = SCROLL.x + SCROLL.w / 2;
    ['솔', '가', '위'].forEach((c, i) => text(ui, c, cx - 7, SCROLL.y + 11 + i * 29, { font: 't', scale: 2, color: 0x2c2622, align: 'center' }));
    text(ui, '솔', cx - 7, SCROLL.y + 11, { font: 't', scale: 2, color: 0x2f5a3c, align: 'center' });
    ['분', '재', '다', '듬', '기'].forEach((c, i) => text(ui, c, SCROLL.x + SCROLL.w - 14, SCROLL.y + 14 + i * 14, { color: 0x8c3c2c, align: 'center' }));
    plate(ui, 360, 6, 116, 147);
    text(ui, '수형을 고르세요', 418, 9, { align: 'center', color: DIM });
    for (const l of LEVELS) {
      const [x, y, w, h] = spot[`go${l.id}`], off = l.id > G.open;
      button(ui, G, `go${l.id}`, '', x, y, w, h, { off });
      text(ui, `${l.id} ${l.name}`, x + 6, y - 1, { color: off ? 0x6c5c54 : CREAM, font: 'b' });
      if (off) text(ui, '잠김', x + w - 6, y - 1, { align: 'right', color: 0x6c5c54 }); else for (let i = 0; i < 3; i++) star(ui, x + w - 30 + i * 9, y + 4, (G.stars[l.id] || 0) > i);
    }
    text(ui, '해가 지기 전에 소나무를 목표 모양으로 다듬으세요', 240, 247, { align: 'center', color: CREAM, shadow: INK });
    return;
  }
  button(ui, G, 'home', '처음', ...spot.home);
  text(ui, `${G.level.id}단계 ${G.level.name}`, SCROLL.x + SCROLL.w / 2, 4, { align: 'center', color: CREAM, font: 'b', shadow: INK });

  if (G.mode !== 'result') {
    // the clock: a sun that runs down a line
    plate(ui, 362, 6, 110, 48);
    text(ui, '남은 시간', 369, 9, { color: DIM });
    const s = Math.ceil(G.left), low = s <= 10 && G.mode === 'play';
    text(ui, `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, 466, 9, { align: 'right', font: 'b', color: low && (G.t * 4 | 0) % 2 ? RED : CREAM });
    const f = G.left / G.time, x0 = 372, w = 90; ui.rect(x0, 40, w, 3, 0x4a3634); ui.rect(x0, 40, Math.round(w * f), 3, low ? RED : GOLD);
    const sx = x0 + Math.round(w * f); ui.rect(sx - 2, 37, 5, 9, low ? RED : GOLD); ui.rect(sx - 4, 39, 9, 5, low ? RED : GOLD); ui.rect(sx - 3, 38, 7, 7, low ? RED : GOLD); ui.rect(sx - 2, 39, 2, 2, 0xfff6dc);
    plate(ui, 362, 58, 110, 54);
    text(ui, '목표 일치', 369, 61, { color: DIM });
    const m = Math.round(G.shown), n = PASS.filter((p) => m >= p).length;
    text(ui, `${m}%`, 466, 61, { align: 'right', font: 'b', color: n ? LIME : CREAM });
    ui.rect(372, 82, 90, 5, 0x4a3634); ui.rect(372, 82, Math.round(90 * m / 100), 5, n ? LIME : 0xb0a080);
    PASS.forEach((p, i) => { const x = 372 + Math.round(90 * p / 100); ui.rect(x, 79, 1, 11, CREAM); star(ui, x - 3 + (i === 0 ? -5 : i === 2 ? 3 : -1), 95, m >= p); });
  }
  if (G.mode === 'brief') {
    plate(ui, 128, 177, 224, 58);
    text(ui, `${G.level.name}  ${G.level.hanja}`, 240, 181, { align: 'center', font: 'b', color: GOLD });
    text(ui, `점선 모양에 ${PASS[0]}% 넘게 맞추면 통과`, 240, 199, { align: 'center' });
    text(ui, `제한 시간 ${G.level.time}초${G.level.trouble ? ' · ' + (G.level.id === 8 ? '모두 등장' : Object.keys(G.level.trouble).map((k) => NAMES[k]).join(', ')) : ''}`, 240, 216, { align: 'center', color: DIM });
    button(ui, G, 'start', '시작', ...spot.start, { strong: true });
    return;
  }
  if (G.mode === 'play') {
    // a thirsty pad: a drop hops over it
    if (G.water > 0) for (const b of G.tree.boughs) if (G.tree.bare(b) >= 7 && !G.haz?.sits(b)) { const x = Math.round(b.x), y = Math.round(b.y - b.ry - 17 + (Math.floor(G.t * 4) % 2)); ui.rect(x - 1, y - 1, 3, 1, INK); ui.rect(x - 2, y, 5, 2, INK); ui.rect(x - 3, y + 2, 7, 5, INK); ui.rect(x - 2, y + 7, 5, 1, INK); ui.rect(x, y, 1, 2, 0x9ad4e8); ui.rect(x - 1, y + 2, 3, 1, 0x9ad4e8); ui.rect(x - 2, y + 3, 5, 3, 0x6fb0c8); ui.rect(x - 1, y + 6, 3, 1, 0x6fb0c8); ui.rect(x - 1, y + 3, 1, 2, 0xffffff); }
    for (const [id, name] of TOOLS) {
      const [x, y, w, h] = spot[id], on = G.tool === id;
      button(ui, G, id, '', x, y, w, h, { on });
      stamp(ui, ICON[id], x + 5, y + 4);
      text(ui, name, x + 25, y + 6, { color: on ? 0xfff6dc : CREAM });
      if (id === 'water') for (let i = 0, n = G.waterMax, g = n > 3 ? 4 : 6, w = n > 3 ? 3 : 4; i < n; i++) {
        // full, filling from below, or empty
        const X = x + 41 + i * g, full = i < G.water, up = full ? 7 : i === G.water ? Math.floor((G.refill || 0) * 7) : 0, c = full ? (G.filled > 0 && i === G.water - 1 ? 0xffffff : 0x6fb0c8) : 0x4a7c90;
        for (let j = 0; j < 7; j++) ui.rect(j < 2 ? X + 1 : X, y + 8 + j, j < 2 ? w - 2 : w, 1, j >= 7 - up ? c : 0x4a3634);
      }
    }
    button(ui, G, 'done', '완성', ...spot.done, { strong: true });
    button(ui, G, 'guide', '점선', ...spot.guide, { on: G.guide });
  }
  if (G.mode === 'result') {
    const R = G.result;
    plate(ui, 360, 6, 114, 160, R.stars ? GOLD : LINE);
    text(ui, R.stars === 3 ? '명품 분재' : R.stars === 2 ? '훌륭해요' : R.stars ? '통과' : '아쉬워요', 417, 11, { align: 'center', font: 'b', color: R.stars ? GOLD : CREAM });
    for (let i = 0; i < 3; i++) star(ui, 384 + i * 24, 29, R.stars > i && R.at > 0.25 + i * 0.3, 2);
    const row = (k, v, y, c = CREAM) => { text(ui, k, 368, y, { color: DIM }); text(ui, v, 466, y, { align: 'right', color: c }); };
    row('목표 일치', `${R.match}%`, 50); row('남은 시간', `${R.left}초`, 65);
    if (R.stars) row(R.record ? '새 기록' : '점수', String(R.points), 80, R.record ? GOLD : CREAM);
    text(ui, R.stars ? (G.level.id === LEVELS.length ? '모든 수형 완성!' : '') : R.why === 'over' ? '덜 잘랐어요' : '잎이 모자라요', 417, R.stars ? 98 : 88, { align: 'center', color: R.stars ? LIME : RED });
    if (R.stars) { button(ui, G, 'next', G.level.id === LEVELS.length ? '처음으로' : '다음 수형', ...spot.next, { strong: true }); button(ui, G, 'retry', '다시 하기', ...spot.retry); } else button(ui, G, 'retry', '다시 하기', ...spot.retry, { strong: true });
  }
  if (G.noteT > 0 && G.note && G.mode === 'play') { const w = textWidth(G.note) + 16, x = Math.round(240 - w / 2); plate(ui, x, 221, w, 17, LINE, INK); text(ui, G.note, 240, 223, { align: 'center' }); }
}
/** the hand: blades, wire or can, where the pointer is */
export function drawTool(ui, G) {
  const x = Math.round(G.mouse.x), y = Math.round(G.mouse.y);
  if (x < 0) return;
  if (G.mode !== 'play' || G.over) { ['#.....', '##....', '###...', '####..', '#####.', '######', '###...', '#..#..', '...##.'].forEach((r, j) => { for (let i = 0; i < 6; i++) if (r[i] === '#') { ui.rect(x + i + 1, y + j + 1, 1, 1, INK); } }); ['#.....', '##....', '###...', '####..', '#####.', '######', '###...', '#..#..', '...##.'].forEach((r, j) => { for (let i = 0; i < 6; i++) if (r[i] === '#') ui.rect(x + i, y + j, 1, 1, CREAM); }); return; }
  if (G.tool === 'cut') {
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; ui.rect(Math.round(x + Math.cos(a) * 7), Math.round(y + Math.sin(a) * 7), 1, 1, k & 1 ? INK : 0xffffff); }
    stamp(ui, G.snip > 0.06 ? SHUT : ICON.cut, x - 5, y + 2);
  } else if (G.tool === 'bend') { const c = G.grab ? GOLD : CREAM; for (const [i, j, w, h] of [[-5, -5, 4, 1], [-5, -5, 1, 4], [2, -5, 4, 1], [5, -5, 1, 4], [-5, 5, 4, 1], [-5, 2, 1, 4], [2, 5, 4, 1], [5, 2, 1, 4]]) { ui.rect(x + i + 1, y + j + 1, w, h, INK); ui.rect(x + i, y + j, w, h, c); } stamp(ui, ICON.bend, x + 7, y + 4); }
  else { for (let k = 0; k < 40; k++) if (k % 3) { const a = k * Math.PI / 20; ui.rect(Math.round(x + Math.cos(a) * 30), Math.round(y + Math.sin(a) * 30), 1, 1, 0xb8e0ec); } stamp(ui, ICON.water, x - 20, y - 18 + (G.pour > 0 ? 3 : 0)); }
}
