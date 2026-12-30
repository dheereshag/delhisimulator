import type { Pix } from '../pix.ts';
import { CANVAS } from './ground.ts';

/** How a match looks at one time of day. */
export interface Hour {
  /** From the top of the picture to the roofs. */
  sky: readonly string[];
  cloud: readonly [light: string, dark: string];
  /** Multiplies everything that is not the sky. */
  tint: number;
  /** 0 to 1. Lit windows, the bulbs over the pitch, stars. */
  lamps: number;
  sun?: readonly [x: number, y: number, color: string];
}

export const HOURS = {
  day: { sky: ['#5fa3cf', '#79b6d9', '#96c8e0', '#b4d8e4', '#d3e4de'], cloud: ['#f6f8f4', '#c9dbe2'], tint: 0xffffff, lamps: 0 },
  gold: { sky: ['#6b93bf', '#8fa9c4', '#c0b6ae', '#eec28a', '#ffd792'], cloud: ['#ffe9c0', '#e0a87f'], tint: 0xffeac8, lamps: 0, sun: [-40, -30, '#fff3c4'] },
  dusk: { sky: ['#2f3566', '#4b4580', '#85578f', '#cf6f7c', '#f7a66a'], cloud: ['#e08a86', '#6f4f86'], tint: 0xc9a8b8, lamps: 0.85, sun: [-30, -6, '#ffd27a'] },
  night: { sky: ['#0e1230', '#141a3e', '#1c2450', '#2a3060', '#3d3a63'], cloud: ['#3a406e', '#232a55'], tint: 0x8086b8, lamps: 1 },
  smog: { sky: ['#a89a86', '#b7a78e', '#c6b498', '#d3c0a0', '#dfcca9'], cloud: ['#d6c6a8', '#bba98c'], tint: 0xf2e2c4, lamps: 0.15, sun: [60, -52, '#fff0c0'] },
  cloudy: { sky: ['#77858f', '#8a97a0', '#9da8ae', '#b0b8ba', '#c3c8c4'], cloud: ['#c6cdd0', '#7f8c96'], tint: 0xdfe4e6, lamps: 0.1 },
} satisfies Record<string, Hour>;

export type HourId = keyof typeof HOURS;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Bands of colour woven into each other, a low sun, and stars when there is no sun. */
export function paintSky(p: Pix, { sky, cloud, lamps, sun }: Hour): void {
  const tall = CANVAS.up + 6;
  for (let y = 0; y < tall; y++) {
    const at = Math.min(0.999, Math.max(0, (y - 60) / (tall - 60))) * (sky.length - 1);
    for (let x = 0; x < p.w; x++) {
      const weave = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      p.dot(x, y, sky[Math.min(sky.length - 1, Math.floor(at) + (at % 1 > weave ? 1 : 0))]);
    }
  }
  if (lamps > 0.9) for (let i = 0; i < 130; i++) p.dot((i * 379) % p.w, (i * 97) % (tall - 60), '#f4f0d8', 0.4 + (i % 5) * 0.14);
  if (sun) sunDisc(p, p.w / 2 + sun[0], CANVAS.up + sun[1], sun[2]);
  for (const [x, y, size] of [[210, 150, 20], [430, 205, 15], [640, 120, 24], [760, 228, 13], [930, 168, 20], [1100, 210, 14], [90, 226, 13]]) puff(p, x, y, size, cloud);
}

function sunDisc(p: Pix, x: number, y: number, color: string): void {
  for (const [r, alpha] of [[34, 0.08], [24, 0.12], [16, 0.2]]) p.oval(x, y, r, r, color, alpha);
  p.oval(x, y, 10, 10, color);
}

/** A flat-bottomed cloud. */
function puff(p: Pix, x: number, y: number, size: number, [light, dark]: readonly [string, string]): void {
  const lumps = [[-1.5, 0.1, 0.5], [-0.7, -0.25, 0.75], [0.25, -0.4, 0.9], [1.15, -0.1, 0.6], [1.8, 0.12, 0.35]];
  for (const [color, drop] of [[dark, 2], [light, 0]] as const) {
    for (const [dx, dy, r] of lumps) p.oval(x + Math.round(dx * size), y + Math.round(dy * size) + drop, Math.round(r * size), Math.round(r * size * 0.5), color, 0.85);
  }
}
