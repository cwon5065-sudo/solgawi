// Ramps, palette, sky by the hour, light by the hour.
import { setFrame, rampFrom, lampRamp, buildPalette, registerPalette, hexToLinear, keyLight, mergeEnv } from '../engine/pixelcore.js';
setFrame(480, 270);
const LAMP = 0xffc488, DUSK = 0x7c8ed8;
export const C = {
  WALL: rampFrom([0x1c211f, 0x626a58, 0x9ba084, 0xc6c4a0], 7),
  WOOD: rampFrom([0x120c10, 0x4a2a24, 0x8a5138, 0xc88a5c], 7),
  PINE: rampFrom([0x08141a, 0x1a3a34, 0x356044, 0x6c9450, 0xa9c070], 8),
  LIME: rampFrom([0x1c3a24, 0x5c8a2c, 0xa8cc3c, 0xe8f080], 6),
  BARK: rampFrom([0x150e12, 0x4c3430, 0x8c6450, 0xc69a78], 6),
  GLAZE: rampFrom([0x14262c, 0x3e6a6c, 0x7ea89c, 0xcfe2cc], 6),
  CLAY: rampFrom([0x200f12, 0x6a3228, 0xa85a3e, 0xdc9a6c], 6),
  PAPER: rampFrom([0x2c2622, 0x8c7c66, 0xd0c09c, 0xf2e8cc], 6),
};
/** a ramp in white light, in the lamp's and in the blue of the evening */
export const LIT = Object.fromEntries(Object.entries(C).map(([k, r]) => [k, [r, lampRamp(r, LAMP), lampRamp(r, DUSK)]]));
// per state: six sky tones from the zenith to the horizon, then the far, middle and near ridge
export const SKY = [
  [0x5d9cc4, 0x78b0cc, 0x98c6d2, 0xb8d8d4, 0xd4e6d6, 0xeaf0dc, 0x9dbcc0, 0x7aa0a4, 0x5a8486],
  [0x6296c6, 0x80aacc, 0xa0bfcf, 0xc2d2cb, 0xe0e0c6, 0xf4ecca, 0xa4b8ba, 0x8099a0, 0x607c84],
  [0x6a8fc0, 0x8aa4c6, 0xa9b8c6, 0xccccc0, 0xe8dcb8, 0xf8e8b8, 0xa8b0b0, 0x868f94, 0x636f78],
  [0x7a86b4, 0x9c98b8, 0xc0a8ac, 0xe2b894, 0xf4cc88, 0xfce098, 0xb49c98, 0x907c82, 0x6a6070],
  [0x6c6a9c, 0x94749c, 0xc0828c, 0xe2946c, 0xf4ac5c, 0xfcc868, 0xa87878, 0x80606e, 0x5a4a60],
  [0x545088, 0x76588c, 0xa06880, 0xca7868, 0xe49458, 0xf4b460, 0x86627a, 0x645068, 0x463e58],
  [0x3a4278, 0x524a82, 0x705482, 0x94627a, 0xb4746c, 0xcc8c68, 0x5c5070, 0x464260, 0x333450],
  [0x222c58, 0x2c3664, 0x3a4270, 0x4c4e7a, 0x605e84, 0x746c8c, 0x38406a, 0x2a3054, 0x1e2440],
];
export const SUN = [0xfffbe0, 0xffe08a, 0xff9a4c];
registerPalette('sol', buildPalette({ colors: [...SUN, 0x0b0d16, 0x141a28, 0x1e2a3e, 0x2c4258, 0x44647a, 0x7898a4, 0x2a1a18, 0x7a4c34, 0xa86c44, 0xcc9460, 0xe8c08c], ramps: [...Object.values(LIT).flat(), ...SKY] }));

const mix = (a, b, t) => a + (b - a) * t;
// hour 0 … 1.15: [hour, key colour, key strength, azimuth, elevation, fill]
const HOURS = [
  [0, 0xfff2da, 0.74, 122, 46, [0.46, 0.5, 0.54]], [0.35, 0xfff0cc, 0.76, 132, 44, [0.45, 0.47, 0.5]],
  [0.6, 0xffdca0, 0.7, 146, 38, [0.42, 0.42, 0.46]], [0.8, 0xffb46c, 0.58, 158, 30, [0.34, 0.33, 0.44]],
  [1, 0xd88878, 0.3, 164, 28, [0.3, 0.32, 0.5]], [1.2, 0x7088d0, 0.14, 120, 45, [0.24, 0.28, 0.5]],
].map((h) => [h[0], hexToLinear(h[1]), ...h.slice(2)]);
export const env = mergeEnv({
  palette: 'sol', litClamp: 1, ambient: { near: [0.46, 0.5, 0.54], far: [0.46, 0.5, 0.54], form: 0.35 },
  sun: { color: [1, 0.9, 0.75], intensity: 0.95 }, gi: { sky: [0, 0, 0], intensity: 0.5 }, fog: { density: 0 },
  bloom: { threshold: 1, intensity: 0.35, halo: 0 }, grade: { dither: 0 }, lights: { dither: 0 },
}, keyLight({ azimuth: 118, elevation: 48, caster: 30 }));
env.sun.cast.spread = 0;
/** writes the light of an hour into env */
export function lightAt(h) {
  let i = 0;
  while (i < HOURS.length - 2 && h > HOURS[i + 1][0]) i++;
  const a = HOURS[i], b = HOURS[i + 1], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
  // the sun goes in a dozen steps and its shadows have clean edges: turned a hair every frame, they crawl as a black shimmer
  const hs = Math.round(h * 12) / 12;
  let j = 0;
  while (j < HOURS.length - 2 && hs > HOURS[j + 1][0]) j++;
  const p = HOURS[j], q = HOURS[j + 1], az = mix(p[3], q[3], Math.max(0, Math.min(1, (hs - p[0]) / (q[0] - p[0])))) * Math.PI / 180;
  for (let k = 0; k < 3; k++) { env.sun.color[k] = mix(a[1][k], b[1][k], t); env.ambient.near[k] = env.ambient.far[k] = mix(a[5][k], b[5][k], t); }
  env.sun.intensity = mix(a[2], b[2], t);
  const up = Math.sin(az), side = -Math.cos(az);
  env.sun.dir[0] = side; env.sun.dir[1] = up;
}
