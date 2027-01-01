// Hangul pixel text on a UiBatch: glyph bitmaps of src/glyphs.js, whole px.
import { GLYPHS } from './glyphs.js';
const cache = new Map();
function glyph(f, c) {
  const k = f + c;
  let g = cache.get(k);
  if (g !== undefined) return g;
  const s = GLYPHS[f].g[c.codePointAt(0)];
  if (!s) { cache.set(k, null); return null; }
  const [adv, w, h, x, y, hex] = s, bits = new Uint8Array(w * h);
  hex.split('.').forEach((row, j) => { const n = row.length * 4, v = parseInt(row, 16); for (let i = 0; i < w; i++) bits[j * w + i] = Math.floor(v / 2 ** (n - 1 - i)) & 1; });
  g = { adv, w, h, x, y, bits };
  cache.set(k, g);
  return g;
}
export function textWidth(s, font = 'r', scale = 1) { let w = 0; for (const c of s) w += glyph(font, c)?.adv ?? 6; return (w - 1) * scale; }
export function text(ui, s, x, y, { font = 'r', color = 0xf3ead2, align = 'left', shadow = -1, scale = 1, alpha = 1 } = {}) {
  s = String(s);
  const w = textWidth(s, font, scale);
  let px = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
  for (const c of s) {
    const g = glyph(font, c);
    if (!g) { px += 6 * scale; continue; }
    if (g.w) {
      if (shadow >= 0) ui.bitmap(g.bits, g.w, g.h, px + (g.x + 1) * scale, y + (g.y + 1) * scale, shadow, alpha, scale);
      ui.bitmap(g.bits, g.w, g.h, px + g.x * scale, y + g.y * scale, color, alpha, scale);
    }
    px += g.adv * scale;
  }
  return w;
}
