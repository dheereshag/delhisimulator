import { mixColor } from '../../light.ts';
import { daylight } from '../../simulation.ts';
import type { Sky } from '../../weather.ts';
import type { Pix, Sprite } from '../pix.ts';

/** The colours overhead, from the top of the sky down to the roofs. */
export interface SkyTone { top: number; middle: number; low: number }

type Key = readonly [minute: number, top: number, middle: number, low: number];

/** A fine day over the roofs, one key per mood. */
const HOURS: readonly Key[] = [
  [0, 0x0c1238, 0x161d4c, 0x2c2c5e],
  [310, 0x0f1640, 0x232a62, 0x4c4076],
  [350, 0x2e4286, 0x8a6f9e, 0xf0a184],
  [385, 0x5484c4, 0xd8a6b0, 0xffcf8c],
  [440, 0x5a9ad8, 0xa4cde6, 0xffe6b4],
  [600, 0x3f8cd8, 0x7dbdea, 0xcdeaf0],
  [840, 0x3f8ad4, 0x84c0e8, 0xd8ebe6],
  [960, 0x4c8cd0, 0xa2c8dc, 0xffe6ac],
  [1020, 0x5b7fc4, 0xeab48e, 0xffc25a],
  [1052, 0x5160ae, 0xea7f70, 0xffa040],
  [1078, 0x3c4590, 0xb95a88, 0xff7f4c],
  [1105, 0x262f70, 0x6a4a8e, 0xd4667a],
  [1140, 0x151d50, 0x322f6e, 0x66487c],
  [1190, 0x0c1238, 0x161d4c, 0x2c2c5e],
  [1440, 0x0c1238, 0x161d4c, 0x2c2c5e],
];

const smooth = (share: number): number => share * share * (3 - 2 * share);

function fineSky(minute: number): SkyTone {
  const next = Math.max(1, HOURS.findIndex(([at]) => at > minute));
  const [from, ...early] = HOURS[next - 1];
  const [to, ...late] = HOURS[next];
  const share = smooth((minute - from) / (to - from));
  const [top, middle, low] = early.map((color, i) => mixColor(color, late[i], share));
  return { top, middle, low };
}

const CLOUD = { day: [0x8f9cab, 0xa9b2ba, 0xc4c8c8], night: [0x10142e, 0x1a1f3c, 0x2a2b44] } as const;
const SMOKE = { day: [0xa99a86, 0xc7ab7e, 0xd9b57c], night: [0x1c1830, 0x2f2538, 0x4a3846] } as const;

/** What the weather leaves of it. Smoke lies on the roofs, cloud covers everything. */
export function skyTone(minuteOfDay: number, weather: Pick<Sky, 'overcast' | 'smog' | 'fog' | 'dust'>): SkyTone {
  const fine = fineSky(minuteOfDay);
  const day = daylight(minuteOfDay);
  const cover = Math.max(weather.overcast * 0.85, weather.fog * 0.85);
  const smoke = Math.max(weather.smog * 0.72, weather.dust * 0.95);
  const layer = (color: number, i: number, share: number): number => {
    const grey = mixColor(CLOUD.night[i], CLOUD.day[i], day);
    const brown = mixColor(SMOKE.night[i], SMOKE.day[i], day);
    return mixColor(mixColor(color, grey, cover), brown, smoke * share);
  };
  return { top: layer(fine.top, 0, 0.55), middle: layer(fine.middle, 1, 0.85), low: layer(fine.low, 2, 1) };
}

export const hex = (color: number): string => '#' + color.toString(16).padStart(6, '0');
export const lighter = (color: number, by: number): number => mixColor(color, 0xffffff, by);
export const darker = (color: number, by: number): number => mixColor(color, 0x120e24, by);

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BANDS = 26;

function band({ top, middle, low }: SkyTone, index: number): number {
  const share = Math.min(1, index / (BANDS - 1));
  return share < 0.55 ? mixColor(top, middle, share / 0.55) : mixColor(middle, low, (share - 0.55) / 0.45);
}

export interface Sun { x: number; y: number; reach: number; color: number; power: number }

/** Bands of colour that melt into each other through a checked pattern, brighter around the sun. */
export function paintSky(p: Pix, w: number, h: number, tone: SkyTone, sun?: Sun): void {
  const colors = Array.from({ length: BANDS + 1 }, (_, i) => band(tone, i));
  const warm = sun && colors.map(color => mixColor(color, sun.color, 0.55 * sun.power));
  for (let y = 0; y < h; y++) {
    const at = y / (h - 1) * (BANDS - 1);
    for (let x = 0; x < w; x++) {
      const edge = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      const index = Math.floor(at) + (at % 1 > edge ? 1 : 0);
      const near = sun ? (1 - Math.hypot(x - sun.x, (y - sun.y) * 1.5) / sun.reach) * 1.3 : 0;
      put(p, x, y, (near > edge ? warm! : colors)[index]);
    }
  }
}

/** Straight into the picture, because a whole sky dot by dot takes too long. */
function put(p: Pix, x: number, y: number, color: number): void {
  const i = (y * p.w + x) * 4;
  p.data[i] = color >> 16;
  p.data[i + 1] = (color >> 8) & 255;
  p.data[i + 2] = color & 255;
  p.data[i + 3] = 255;
}

// --- Clouds ---

/** From the lit crown to the flat shaded belly. */
export type CloudTones = readonly [crown: string, light: string, mid: string, belly: string];

export function cloudTones({ top, middle, low }: SkyTone, day: number): CloudTones {
  const white = mixColor(mixColor(middle, 0x9aa4d0, 0.4), 0xffffff, 0.25 + 0.65 * day);
  return [mixColor(white, low, 0.25), mixColor(white, low, 0.5), mixColor(low, middle, 0.55), mixColor(middle, top, 0.5)].map(hex) as unknown as CloudTones;
}

type Puff = readonly [x: number, y: number, r: number];

/** A row of big puffs along the base with smaller ones climbing on top of them. */
function puffs(w: number, h: number, seed: number): Puff[] {
  const wobble = (i: number, salt: number): number => Math.abs(Math.sin(i * 12.9 + seed * 7.7 + salt * 3.1) * 437.5) % 1;
  const count = Math.max(4, Math.round(w / 13));
  const heap: Puff[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const swell = Math.sin(t * Math.PI) ** 0.8;
    const r = h * (0.13 + 0.17 * swell + 0.08 * wobble(i, 1));
    const x = w * (0.09 + 0.82 * t);
    heap.push([x, h * 0.84 - r * 0.55, r]);
    const layers = Math.round(swell * 3 * (0.5 + 0.6 * wobble(i, 2)));
    for (let k = 1; k <= layers; k++) {
      const size = r * (1 - k * 0.16);
      heap.push([x + (wobble(i, k + 3) - 0.5) * r * 1.3, Math.max(size + 1, h * 0.84 - r * 0.6 - k * h * 0.17), size]);
    }
  }
  return heap;
}

/** How much light from the top left falls on the front of the heap at a point, or null beside it. */
function litAt(heap: readonly Puff[], x: number, y: number): number | null {
  let front = -Infinity;
  let light: number | null = null;
  for (const [cx, cy, r] of heap) {
    const z = r * r - (x - cx) ** 2 - (y - cy) ** 2;
    if (z < 0 || Math.sqrt(z) + cy * 0.35 < front) continue;
    front = Math.sqrt(z) + cy * 0.35;
    light = ((cx - x) * 0.55 + (cy - y) * 0.8 + Math.sqrt(z) * 0.3) / r;
  }
  return light;
}

/** A heap of round puffs on a flat base that lies in the shade. */
export function cloud(w: number, h: number, seed: number, tones: CloudTones): Sprite {
  const heap = puffs(w, h, seed);
  return {
    w, h,
    draw: (p) => {
      for (let y = 0; y < h * 0.86; y++) {
        for (let x = 0; x < w; x++) {
          const within = Math.abs(x - w / 2) < w * (0.4 + 0.05 * Math.sin(y * 0.9 + seed)) && y > h * 0.62;
          const light = litAt(heap, x + 0.5, y + 0.5) ?? (within ? 0 : null);
          if (light === null) continue;
          const belly = Math.max(0, Math.min(1, (y / h - 0.42) / 0.26));
          const lit = light * (1 - belly * 0.85) + 0.42 - (y / h) * 0.78 + ((x + y) & 1 ? 0.07 : -0.07);
          p.dot(x, y, tones[lit > 0.55 ? 0 : lit > 0.2 ? 1 : lit > -0.18 ? 2 : 3]);
        }
      }
    },
  };
}

/** Thin high cloud, drawn out by the wind. */
export function wisp(w: number, seed: number, tones: CloudTones): Sprite {
  return {
    w, h: 9,
    draw: (p) => {
      for (let i = 0; i < 5; i++) {
        const from = Math.round(w * (0.04 + ((i * 0.37 + seed * 0.21) % 0.5)));
        const length = Math.round(w * (0.28 + ((i * 0.23 + seed * 0.13) % 0.25)));
        p.rect(from, 1 + i * 1.6, Math.min(length, w - from), 1, tones[i % 2], 0.75);
        p.rect(from + 5, 2 + i * 1.6, Math.max(2, Math.min(length, w - from) - 12), 1, tones[2], 0.5);
      }
    },
  };
}

/** The sun as it stands over the roofs, white hot at noon and a red coin at six. */
export const sunDisc: Sprite = {
  w: 34, h: 34,
  draw: (p) => {
    p.oval(17, 17, 16, 16, '#ffffff', 0.12);
    p.oval(17, 17, 13, 13, '#ffffff', 0.2);
    p.oval(17, 17, 10, 10, '#ffffff');
    p.oval(16, 15, 7, 6, '#ffffff');
  },
};

export const horizonHaze = (tone: SkyTone, share: number, dark = 0): number => darker(mixColor(tone.low, tone.top, share), dark);
