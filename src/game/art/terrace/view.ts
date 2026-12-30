import { mixColor } from '../../light.ts';
import { daylight } from '../../simulation.ts';
import type { Sky } from '../../weather.ts';
import { Pix } from '../pix.ts';
import { darker, hex, horizonHaze, lighter, paintSky, skyTone, type SkyTone } from './heavens.ts';
import { COLONY, FAR, paintColony, paintColonyLights, paintFar, paintFarLights, TRACK_UP, type Skyline, type Tones } from './skyline.ts';
import { ROOF } from './roof.ts';

/** The strip of sky and city above the neighbours’ roofs. */
export const VIEW = { w: ROOF.w, h: 118 } as const;
const ROWS = { far: { x: -60, bottom: 98 }, colony: { x: -30, bottom: 118 } } as const;
/** Top of the coaches when a train is on the line. */
export const TRAIN_Y = ROWS.colony.bottom - TRACK_UP - 7;

/** Where the sun stands over the roofs, from the left edge. It goes down behind the flats that are always nearly ready. */
function sunAt(minuteOfDay: number): { x: number; y: number } | null {
  const share = (minuteOfDay - 372) / 706;
  if (share < 0 || share > 1) return null;
  return { x: Math.round(90 + 300 * share), y: Math.round(92 - 118 * Math.sin(share * Math.PI) ** 0.8) };
}

/** Paints a colour so that it looks right again once the night has been laid over it. */
function beforeShade(color: number, shade: number, alpha: number): number {
  const channel = (shift: number): number => Math.max(0, Math.min(255, (((color >> shift) & 255) - ((shade >> shift) & 255) * alpha) / (1 - alpha)));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/** What the scene lays over the ground at night, and how thickly. */
const NIGHT = { color: 0x0b1030, alpha: 0.48 } as const;

export function toneFor(minuteOfDay: number, weather: Sky): SkyTone {
  const { top, middle, low } = skyTone(minuteOfDay, weather);
  const alpha = NIGHT.alpha * (1 - daylight(minuteOfDay));
  const lift = (color: number): number => beforeShade(color, NIGHT.color, alpha);
  return { top: lift(top), middle: lift(middle), low: lift(low) };
}

export function paintHeaven(p: Pix, minuteOfDay: number, weather: Sky, tone: SkyTone): void {
  const at = sunAt(minuteOfDay);
  const power = at ? weather.sun * Math.min(1, 0.3 + Math.max(0, at.y - 20) / 60) : 0;
  const red = at ? Math.max(0, Math.min(1, (at.y - 30) / 55)) : 0;
  const glow = mixColor(0xfff2c0, 0xffb050, red);
  paintSky(p, VIEW.w, VIEW.h, tone, at && power > 0.06 ? { ...at, reach: 70 + 90 * red, color: glow, power } : undefined);
  // Thick air over the whole picture brings a copper sun of its own.
  const thick = Math.max(weather.smog, weather.dust, weather.fog * 0.6) > 0.35;
  if (!at || thick || weather.overcast > 0.6) return;
  const disc = hex(mixColor(0xfffbe8, 0xffd27a, red));
  p.oval(at.x, at.y, 12, 12, disc, 0.25);
  p.oval(at.x, at.y, 9, 9, disc);
}

const tones = (tone: SkyTone, share: number, dark: number): Tones => {
  const face = horizonHaze(tone, share, dark);
  return { light: hex(lighter(face, 0.13)), face: hex(face), shade: hex(darker(face, 0.22)) };
};

/** A finished row laid into the view, cut off at its edges. */
function lay(p: Pix, row: Pix, { x, bottom }: { x: number; bottom: number }, keep: (x: number, y: number) => boolean = () => true): void {
  for (let j = 0; j < row.h; j++) {
    for (let i = 0; i < row.w; i++) {
      const k = (j * row.w + i) * 4;
      const [left, top] = [x + i, bottom - row.h + j];
      if (!row.data[k + 3] || left < 0 || left >= p.w || top < 0 || top >= p.h || !keep(left, top)) continue;
      p.data.set(row.data.subarray(k, k + 4), (top * p.w + left) * 4);
    }
  }
}

const drawn = ({ w, h }: Skyline, draw: (p: Pix) => void): Pix => {
  const row = new Pix(w, h);
  draw(row);
  return row;
};

export function paintCity(p: Pix, tone: SkyTone): void {
  lay(p, drawn(FAR, row => paintFar(row, tones(tone, 0.25, 0.18))), ROWS.far);
  lay(p, drawn(COLONY, row => paintColony(row, tones(tone, 0.5, 0.42), tones(tone, 0.35, 0.3))), ROWS.colony);
}

const PLAIN: Tones = { light: '#ffffff', face: '#ffffff', shade: '#ffffff' };

/** Every lit window as a picture of its own, minus those behind something on our side of the lane. */
export function paintWindows(p: Pix, covered: (x: number, y: number) => boolean): void {
  const far = drawn(FAR, row => paintFar(row, PLAIN));
  const colony = drawn(COLONY, row => paintColony(row, PLAIN, PLAIN));
  const inFront = (x: number, y: number): boolean => {
    const [i, j] = [x - ROWS.colony.x, y - ROWS.colony.bottom + COLONY.h];
    return j >= 0 && colony.data[(j * COLONY.w + i) * 4 + 3] > 0;
  };
  lay(p, drawn(FAR, row => paintFarLights(row, far)), ROWS.far, (x, y) => !covered(x, y) && !inFront(x, y));
  lay(p, drawn(COLONY, row => paintColonyLights(row, colony)), ROWS.colony, (x, y) => !covered(x, y));
}
