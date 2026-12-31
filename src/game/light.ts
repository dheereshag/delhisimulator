import { seasonOf, type SeasonId } from './calendar.ts';
import { daylight } from './simulation.ts';
import type { Sky } from './weather.ts';

export type Rgb = readonly [r: number, g: number, b: number];

/** How the whole picture is coloured. `gain` multiplies, `lift` is added to the shadows. */
export interface Grade {
  gain: Rgb;
  lift: Rgb;
  saturation: number;
  contrast: number;
}

export interface Light {
  /** 0 at night, 1 in full daylight, less under a heavy sky. Shades the street and dims the windows. */
  day: number;
  /** Lamps, headlights and signs. They come on in fog and storms too. */
  lamps: number;
  /** Direct sunshine: shadows on the ground and the patch on his floor. */
  sun: number;
  /** Low, warm light at both ends of a fine day. */
  gold: number;
  /** The colour overhead, for windows, puddles and the terrace. */
  sky: number;
  grade: Grade;
}

type Key = readonly [minute: number, gain: Rgb, lift: Rgb, sky: number];

/** A fine day from midnight to midnight, one key per mood of the light. */
const HOURS: readonly Key[] = [
  [0, [0.98, 0.97, 1.08], [0, 0, 0.012], 0x18204a],
  [300, [0.98, 0.97, 1.08], [0, 0, 0.012], 0x18204a],
  [345, [0.92, 0.94, 1.14], [0.01, 0, 0.03], 0x4a5594],
  [380, [1.12, 0.95, 0.99], [0.035, 0.004, 0.025], 0xeda39a],
  [420, [1.13, 1.02, 0.88], [0.02, 0.01, 0], 0xf7d3a0],
  [540, [1.03, 1.01, 0.96], [0, 0, 0], 0xb9dcec],
  [720, [1, 1, 1], [0, 0, 0], 0xa9d6ee],
  [930, [1.04, 1.01, 0.94], [0, 0, 0], 0xb8d8e4],
  [1010, [1.13, 1.02, 0.83], [0.015, 0.004, 0], 0xf6d59a],
  [1055, [1.2, 0.97, 0.75], [0.04, 0.006, 0.02], 0xffa35c],
  [1080, [1.12, 0.9, 0.92], [0.04, 0, 0.04], 0xe8718a],
  [1108, [0.93, 0.94, 1.16], [0.012, 0.006, 0.036], 0x5a5cae],
  [1150, [0.94, 0.95, 1.14], [0, 0, 0.026], 0x27306a],
  [1200, [0.98, 0.97, 1.08], [0, 0, 0.012], 0x18204a],
  [1440, [0.98, 0.97, 1.08], [0, 0, 0.012], 0x18204a],
];

type Tint = readonly [gain: Rgb, saturation: number, contrast: number];

const SEASON_TINT: Record<SeasonId, Tint> = {
  smog: [[1.03, 1, 0.94], 0.94, 1],
  winter: [[0.97, 1, 1.05], 0.92, 1.02],
  spring: [[1.01, 1.02, 0.99], 1.14, 1.03],
  summer: [[1.05, 1.02, 0.93], 0.96, 1.07],
  monsoon: [[0.98, 1.03, 1], 1.15, 1.02],
};

/** What each thing in the air does to the picture at full strength. */
const AIR_TINT: Record<'rain' | 'overcast' | 'smog' | 'fog' | 'dust' | 'heat', Tint> = {
  rain: [[0.93, 0.98, 1.05], 0.95, 1.04],
  overcast: [[0.9, 0.95, 1.01], 0.86, 1],
  smog: [[1.04, 0.98, 0.86], 0.84, 0.95],
  fog: [[1, 1.01, 1.03], 0.8, 0.96],
  dust: [[1.14, 0.95, 0.7], 0.8, 0.97],
  heat: [[1.06, 1.03, 0.95], 0.92, 1.05],
};

const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
const mixRgb = (from: Rgb, to: Rgb, share: number): Rgb => [mix(from[0], to[0], share), mix(from[1], to[1], share), mix(from[2], to[2], share)];
const smooth = (share: number): number => share * share * (3 - 2 * share);

export const toRgb = (color: number): Rgb => [(color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255];
export const toColor = ([r, g, b]: Rgb): number =>
  [r, g, b].reduce((sum, channel) => sum * 256 + Math.round(255 * Math.max(0, Math.min(1, channel))), 0);
export const mixColor = (from: number, to: number, share: number): number => toColor(mixRgb(toRgb(from), toRgb(to), share));

function hourLight(minuteOfDay: number): { gain: Rgb; lift: Rgb; sky: number } {
  const next = Math.max(1, HOURS.findIndex(([minute]) => minute > minuteOfDay));
  const [from, gain, lift, sky] = HOURS[next - 1];
  const [to, laterGain, laterLift, laterSky] = HOURS[next];
  const share = smooth((minuteOfDay - from) / (to - from));
  return { gain: mixRgb(gain, laterGain, share), lift: mixRgb(lift, laterLift, share), sky: mixColor(sky, laterSky, share) };
}

function tinted(grade: Grade, [gain, saturation, contrast]: Tint, share: number): Grade {
  const [r, g, b] = mixRgb([1, 1, 1], gain, share);
  return {
    ...grade,
    gain: [grade.gain[0] * r, grade.gain[1] * g, grade.gain[2] * b],
    saturation: grade.saturation * mix(1, saturation, share),
    contrast: grade.contrast * mix(1, contrast, share),
  };
}

/** Cloud and haze take the colour out of dawn and dusk; the season and the air put their own in. */
function gradeAt(day: number, minuteOfDay: number, sky: Sky): Grade {
  const { gain, lift } = hourLight(minuteOfDay);
  const veil = Math.max(sky.overcast, sky.fog * 0.8, sky.dust);
  const start = { gain: mixRgb(gain, [1, 1, 1], veil * 0.7), lift: mixRgb(lift, [0, 0, 0], veil * 0.7), saturation: 1.04, contrast: 1.02 };
  let grade: Grade = tinted(start, SEASON_TINT[seasonOf(day).id], 1);
  for (const air of Object.keys(AIR_TINT) as (keyof typeof AIR_TINT)[]) grade = tinted(grade, AIR_TINT[air], sky[air]);
  return grade;
}

const GREY_SKY = 0x9aa3ab;
const SMOG_SKY = 0xc3a980;

function skyColor(minuteOfDay: number, day: number, sky: Sky): number {
  const clear = hourLight(minuteOfDay).sky;
  const bright = 0.16 + 0.84 * day;
  const covered = mixColor(clear, mixColor(0x0d1130, GREY_SKY, bright), Math.max(sky.overcast * 0.85, sky.fog * 0.9));
  return mixColor(covered, mixColor(0x241d2c, SMOG_SKY, bright), Math.max(sky.smog * 0.6, sky.dust * 0.9));
}

export function lightAt(day: number, minuteOfDay: number, sky: Sky): Light {
  const full = daylight(minuteOfDay);
  const gloom = Math.max(sky.overcast * 0.34, sky.rain * 0.42, sky.dust * 0.4, sky.fog * 0.16);
  const shining = full * (1 - gloom);
  const low = Math.max(0, 1 - Math.abs(minuteOfDay - (minuteOfDay < 720 ? 400 : 1050)) / 85);
  return {
    day: shining,
    lamps: Math.max(1 - full, Math.min(0.75, Math.max(0, gloom - 0.12) * 2.4), sky.fog > 0.5 ? 0.6 : 0),
    sun: full * sky.sun,
    gold: smooth(low) * Math.min(1, sky.sun * 1.3),
    sky: skyColor(minuteOfDay, full, sky),
    grade: gradeAt(day, minuteOfDay, sky),
  };
}
