// Sounds made on the spot.
import { defineSound } from '../engine/pixelcore.js';
const nz = (ctx, out, t, len, f, q, g, type = 'bandpass') => {
  const n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let s = 12345;
  for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823 - 1) * (1 - i / n) ** 2; }
  const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), a = ctx.createGain(); src.buffer = b; fl.type = type; fl.frequency.value = f; fl.Q.value = q; a.gain.value = g;
  src.connect(fl); fl.connect(a); a.connect(out); src.start(t);
};
const tone = (ctx, out, t, f, len, g, type = 'sine', f2 = f) => {
  const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len);
  a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + 0.02);
};
defineSound('snip', (c, o, t, p, g) => { nz(c, o, t, 0.035, 5200 * p, 2.5, 0.5 * g); nz(c, o, t + 0.045, 0.05, 3600 * p, 3, 0.7 * g); tone(c, o, t + 0.045, 2900 * p, 0.05, 0.06 * g, 'triangle'); return 0.12; });
defineSound('bend', (c, o, t, p, g) => { for (let i = 0; i < 3; i++) nz(c, o, t + i * 0.03, 0.03, (500 + i * 140) * p, 9, 0.5 * g); return 0.14; });
defineSound('settle', (c, o, t, p, g) => { tone(c, o, t, 784 * p, 0.25, 0.16 * g, 'triangle'); tone(c, o, t + 0.07, 1175 * p, 0.4, 0.14 * g, 'triangle'); return 0.5; });
defineSound('pour', (c, o, t, p, g) => { for (let i = 0; i < 9; i++) { nz(c, o, t + i * 0.05, 0.06, 1400 + (i * 613) % 1700, 5, 0.22 * g); tone(c, o, t + i * 0.055, 700 + (i * 397) % 600, 0.05, 0.03 * g, 'sine', 1300); } return 0.6; });
defineSound('pluck', (c, o, t, p, g) => { const f = 196 * p; tone(c, o, t, f, 1.5, 0.15 * g, 'triangle'); tone(c, o, t, f * 2.003, 0.7, 0.05 * g); tone(c, o, t, f * 3.01, 0.25, 0.03 * g); nz(c, o, t, 0.02, 2400, 1, 0.08 * g); return 1.6; });
defineSound('bell', (c, o, t, p, g) => { for (const [m, l, a] of [[1, 2.8, 0.22], [2.01, 1.9, 0.1], [2.74, 1.2, 0.07], [4.1, 0.6, 0.04]]) tone(c, o, t, 220 * p * m, l, a * g); return 3; });
defineSound('tick', (c, o, t, p, g) => { nz(c, o, t, 0.02, 1800 * p, 8, 0.6 * g); return 0.03; });
defineSound('tap', (c, o, t, p, g) => { tone(c, o, t, 520 * p, 0.07, 0.12 * g, 'triangle', 390 * p); return 0.1; });
defineSound('caw', (c, o, t, p, g) => { for (let i = 0; i < 3; i++) { nz(c, o, t + i * 0.11, 0.07, 1900 * p, 4, 0.55 * g); tone(c, o, t + i * 0.11, 760 * p, 0.07, 0.05 * g, 'sawtooth', 560 * p); } return 0.4; });
defineSound('tweet', (c, o, t, p, g) => { for (let i = 0; i < 2; i++) tone(c, o, t + i * 0.1, 2700 * p, 0.07, 0.07 * g, 'sine', 3900 * p); return 0.25; });
defineSound('peck', (c, o, t, p, g) => { nz(c, o, t, 0.02, 2600 * p, 6, 0.9 * g); nz(c, o, t + 0.07, 0.03, 1500 * p, 4, 0.5 * g); return 0.12; });
defineSound('pop', (c, o, t, p, g) => { tone(c, o, t, 300 * p, 0.09, 0.2 * g, 'triangle', 900 * p); return 0.12; });
defineSound('drop_in', (c, o, t, p, g) => { tone(c, o, t, 620 * p, 0.09, 0.16 * g, 'sine', 1250 * p); tone(c, o, t + 0.08, 880 * p, 0.12, 0.1 * g, 'sine', 1500 * p); return 0.25; });
// a slow air in five notes: [beat, pitch over G]
const S = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3];
export const AIR = [[0, S[0]], [2, S[3]], [3, S[4]], [4, S[5]], [7, S[4]], [8, S[3]], [10, S[1]], [11, S[2]], [12, S[3]], [16, S[1]], [18, S[4]], [19, S[5]], [20, S[6]], [22, S[5]], [24, S[3]], [26, S[2]], [27, S[1]], [28, S[0]], [30, S[0] / 2]];
