import { dayOfYear, festivalOn, seasonOf, YEAR, yearOf, type SeasonId } from './calendar.ts';
import type { Overhead } from './places.ts';

export type WeatherKind = 'smog' | 'haze' | 'clear' | 'fog' | 'rain' | 'storm' | 'heat' | 'dust' | 'cloudy';

export interface Weather {
  kind: WeatherKind;
  label: string;
  /** Outdoor air at its worst hour. */
  aqi: number;
  /** Warmest and coolest of the day. */
  high: number;
  low: number;
  /** 0 to 1. How hard it is falling, thick it is lying or strong it is blowing. */
  strength: number;
  /** Positive blows east. Pixels a second for whatever drifts. */
  wind: number;
}

/** A stretch of a day, in minutes since midnight, when something falls, blows or fails. */
export interface Spell {
  from: number;
  length: number;
  peak: number;
}

/** Everything the light, the sounds and the drawings need to know about one minute. All shares run from 0 to 1. */
export interface Sky {
  rain: number;
  fog: number;
  smog: number;
  dust: number;
  /** Heat above the road. */
  heat: number;
  /** How much of the sky is covered. */
  overcast: number;
  /** Separate clouds with sun between them, for their shadows. */
  clouds: number;
  /** What gets through of the sun, whatever the hour. */
  sun: number;
  /** Water lying on the ground. */
  puddles: number;
  thunder: boolean;
  /** Pixels a second, east positive, gusts included. */
  wind: number;
}

type Pattern = readonly [kind: WeatherKind, chance: number];

const PATTERNS: Record<SeasonId, readonly Pattern[]> = {
  smog: [['smog', 5], ['haze', 3], ['clear', 3], ['cloudy', 1]],
  winter: [['fog', 5], ['smog', 1], ['clear', 4], ['cloudy', 1], ['rain', 1]],
  spring: [['clear', 6], ['haze', 1], ['rain', 2], ['cloudy', 1]],
  summer: [['heat', 6], ['dust', 3], ['clear', 1], ['storm', 1]],
  monsoon: [['rain', 5], ['storm', 3], ['cloudy', 1], ['clear', 2]],
};

const RANGE: Record<SeasonId, readonly [low: number, high: number, aqi: number]> = {
  smog: [19, 31, 380], winter: [7, 18, 330], spring: [15, 28, 190], summer: [28, 40, 230], monsoon: [26, 34, 90],
};

const LABELS: Record<WeatherKind, string> = {
  smog: 'Smog', haze: 'Haze', clear: 'Clear', fog: 'Dense fog', rain: 'Rain', storm: 'Thunderstorm', heat: 'Heatwave',
  dust: 'Dust storm', cloudy: 'Cloudy',
};

/** A first fortnight that shows what the city can do. The cloudburst on day 5 catches him on the way home from work. */
const FIRST_DAYS: readonly WeatherKind[] = [
  'smog', 'haze', 'clear', 'cloudy', 'storm', 'clear', 'haze', 'smog', 'smog', 'clear', 'haze', 'fog', 'fog', 'clear',
];

/** Festivals deserve the right sky, and so does the day the monsoon breaks. */
const FIXED: Partial<Record<number, WeatherKind>> = {
  7: 'haze', 14: 'clear', 21: 'fog', 28: 'clear', 34: 'heat', 35: 'clear', 42: 'clear', 46: 'storm', 49: 'rain', 56: 'clear',
};

const DULL: ReadonlySet<WeatherKind> = new Set(['smog', 'haze', 'fog', 'cloudy', 'rain', 'storm']);
const LONGEST_RUN = 3;
const FIRST_STORM = 5;

const clamp = (value: number): number => Math.max(0, Math.min(1, value));
const between = (low: number, high: number, roll: number): number => low + (high - low) * roll;

/** Repeatable 0 to 1 for a day and a purpose, so reloading never rerolls the sky. */
export function dayRoll(day: number, salt: number): number {
  let n = Math.imul(day * 374761393 + salt * 668265263, 1274126177) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1597334677) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function pick(patterns: readonly Pattern[], roll: number): WeatherKind {
  const total = patterns.reduce((sum, [, chance]) => sum + chance, 0);
  let left = roll * total;
  for (const [kind, chance] of patterns) if ((left -= chance) < 0) return kind;
  return patterns[0][0];
}

// --- Which kind of day it is ---

const fixedKind = (day: number): WeatherKind | undefined => FIRST_DAYS[day - 1] ?? FIXED[dayOfYear(day)];

/** How many days on one side of a day (step -1 for before) pass a test, up to the longest run allowed. */
function runOf(kindOf: (day: number) => WeatherKind | undefined, day: number, step: 1 | -1, test: (kind: WeatherKind) => boolean): number {
  let run = 0;
  for (let kind = kindOf(day + step); run < LONGEST_RUN && kind && test(kind); kind = kindOf(day + step * (run + 1))) run++;
  return run;
}

/** Rolls until the day brings no fourth grey one in a row and no fourth of the same. */
function drawKind(day: number, before: (day: number) => WeatherKind | undefined): WeatherKind {
  const season = seasonOf(day).id;
  const fits = (test: (kind: WeatherKind) => boolean): boolean =>
    runOf(before, day, -1, test) + 1 + runOf(fixedKind, day, 1, test) <= LONGEST_RUN;
  for (const salt of [1, 31, 32, 33, 34]) {
    const kind = pick(PATTERNS[season], dayRoll(day, salt));
    if (fits(other => other === kind) && (!DULL.has(kind) || fits(other => DULL.has(other)))) return kind;
  }
  return season === 'summer' ? 'heat' : 'clear';
}

const years = new Map<number, WeatherKind[]>();

function kindsIn(year: number): WeatherKind[] {
  const known = years.get(year);
  if (known) return known;
  const first = (year - 1) * YEAR + 1;
  const kinds: WeatherKind[] = [];
  for (let day = first; day < first + YEAR; day++) kinds.push(fixedKind(day) ?? drawKind(day, other => kinds[other - first]));
  years.set(year, kinds);
  return kinds;
}

const kindOn = (day: number): WeatherKind => day < 1 ? 'clear' : kindsIn(yearOf(day))[dayOfYear(day) - 1];

const isWet = (kind: WeatherKind): boolean => kind === 'rain' || kind === 'storm';

/** Rain washes the air; a bright calm winter day after Diwali does not. */
const AIR_FACTOR: Record<WeatherKind, number> = {
  smog: 1.09, haze: 0.8, clear: 0.55, fog: 1, rain: 0.35, storm: 0.4, heat: 0.95, dust: 1.45, cloudy: 0.7,
};

const WARMTH: Partial<Record<WeatherKind, number>> = { heat: 3, dust: 1, rain: -5, storm: -4, fog: -3 };

function airOn(day: number, kind: WeatherKind): number {
  if (day === 1) return 414;
  // Smoke from last night's fireworks hangs over the morning after Diwali.
  const hangover = dayOfYear(day) === 8 ? 1.15 : 1;
  const washed = isWet(kindOn(day - 1)) ? 0.6 : 1;
  const air = RANGE[seasonOf(day).id][2] * AIR_FACTOR[kind] * hangover * washed * between(0.92, 1.08, dayRoll(day, 2));
  return Math.round(Math.max(46 + dayRoll(day, 15) * 20, Math.min(499, air)));
}

/** Blowing one way or the other, and never quite still. */
function breezeOn(day: number, kind: WeatherKind): number {
  const roll = dayRoll(day, 6) * 2 - 1;
  const strongest = kind === 'storm' || kind === 'dust' ? 90 : 34;
  return Math.round(Math.sign(roll || 1) * between(8, strongest, Math.abs(roll)));
}

export function weatherOn(day: number): Weather {
  const kind = kindOn(day);
  const [low, high] = RANGE[seasonOf(day).id];
  const warmth = WARMTH[kind] ?? 0;
  return {
    kind,
    label: LABELS[kind],
    aqi: airOn(day, kind),
    high: Math.round(high + warmth + dayRoll(day, 3) * 3),
    low: Math.round(low + warmth / 2 + dayRoll(day, 4) * 3),
    strength: 0.45 + dayRoll(day, 5) * 0.55,
    wind: breezeOn(day, kind),
  };
}

// --- When it happens ---

/** Two showers in different parts of the day: something light, and something to stand under a shop for. */
function showers(day: number): Spell[] {
  const starts = [6 * 60, 10 * 60, 14.5 * 60, 18.5 * 60];
  const light = Math.floor(dayRoll(day, 7) * 4);
  const proper = (light + 1 + Math.floor(dayRoll(day, 8) * 3)) % 4;
  const spells = [
    { from: starts[light] + dayRoll(day, 9) * 50, length: between(70, 130, dayRoll(day, 10)), peak: between(0.24, 0.36, dayRoll(day, 11)) },
    { from: starts[proper] + dayRoll(day, 12) * 50, length: between(90, 180, dayRoll(day, 13)), peak: between(0.5, 0.78, dayRoll(day, 14)) },
  ];
  return light < proper ? spells : spells.reverse();
}

/** One cloudburst, most often on the way home. */
function cloudburst(day: number): Spell {
  if (day === FIRST_STORM) return { from: 17 * 60 + 20, length: 165, peak: 1 };
  return { from: between(15 * 60, 19 * 60, dayRoll(day, 12)), length: between(80, 150, dayRoll(day, 13)), peak: between(0.9, 1, dayRoll(day, 14)) };
}

/** A wall of dust in the afternoon. */
function duststorm(day: number): Spell {
  return { from: between(14.5 * 60, 17 * 60, dayRoll(day, 12)), length: between(90, 150, dayRoll(day, 13)), peak: between(0.75, 1, dayRoll(day, 14)) };
}

export function rainOn(day: number): Spell[] {
  const kind = kindOn(day);
  if (kind === 'rain') return showers(day);
  if (kind === 'storm') {
    const drizzle = { from: 8 * 60 + 5, length: 75, peak: 0.3 };
    return day === FIRST_STORM || dayRoll(day, 7) < 0.4 ? [drizzle, cloudburst(day)] : [cloudburst(day)];
  }
  if (kind !== 'dust') return [];
  // Eleven drops, enough to turn the dust on every car into mud.
  const { from, length } = duststorm(day);
  return [{ from: from + length - 10, length: 25, peak: 0.24 }];
}

/** The wind raises the dust just before the rain settles it. */
export function dustOn(day: number): Spell[] {
  const kind = kindOn(day);
  if (kind === 'dust') return [duststorm(day)];
  if (kind !== 'storm') return [];
  const { from } = cloudburst(day);
  return [{ from: from - 45, length: 52, peak: 0.6 }];
}

/** 0 to its peak and back, over the given minutes at either end. */
function presence({ from, length, peak }: Spell, minute: number, rise: number, fall: number): number {
  return peak * clamp(Math.min((minute - from) / rise, (from + length - minute) / fall));
}

/** Showers come and go, and breathe while they last. */
export function wetness(day: number, minuteOfDay: number): number {
  let wet = 0;
  for (const spell of rainOn(day)) {
    const lull = 0.86 + 0.14 * Math.cos((minuteOfDay - spell.from) / 11);
    wet = Math.max(wet, presence(spell, minuteOfDay, 12, 22) * lull);
  }
  return wet;
}

export const raining = (day: number, minuteOfDay: number): boolean => wetness(day, minuteOfDay) > 0.15;

export type RainStrength = 'dry' | 'drizzle' | 'rain' | 'cloudburst';

export function rainStrength(wet: number): RainStrength {
  if (wet <= 0.15) return 'dry';
  return wet < 0.4 ? 'drizzle' : wet < 0.8 ? 'rain' : 'cloudburst';
}

const SOAK_STEP = 10;
const SOAK_HOURS = 12;

/** Water on the ground: fills within half an hour of real rain and takes the rest of the day to dry. */
export function puddles(day: number, minuteOfDay: number): number {
  let water = 0;
  for (let ago = SOAK_HOURS * 60; ago >= 0; ago -= SOAK_STEP) {
    const at = minuteOfDay - ago;
    const [when, minute] = at < 0 ? [day - 1, at + 1440] : [day, at];
    if (when < 1) continue;
    const drying = minute > 9 * 60 && minute < 17 * 60 ? 0.045 : 0.022;
    water = clamp(water + wetness(when, minute) * 0.32 - drying);
  }
  return water;
}

const HANDOVER = 120;

/** Weather does not change at the stroke of midnight: one day hands over to the next between ten and two. */
function drift(day: number, minute: number, valueOf: (day: number, minute: number) => number): number {
  const share = (minute + HANDOVER) / (2 * HANDOVER);
  if (minute < HANDOVER && day > 1) return between(valueOf(day - 1, minute + 1440), valueOf(day, minute), share);
  if (minute > 1440 - HANDOVER) return between(valueOf(day, minute), valueOf(day + 1, minute - 1440), share - 1440 / (2 * HANDOVER));
  return valueOf(day, minute);
}

/** Coldest just before dawn, warmest around three. */
function warmthOn(day: number, minute: number): number {
  const { high, low } = weatherOn(day);
  return low + (high - low) * (1 + Math.cos((minute - 15 * 60) / 1440 * Math.PI * 2)) / 2;
}

export function temperatureAt(day: number, minuteOfDay: number): number {
  return Math.round(drift(day, minuteOfDay, warmthOn) - 4 * wetness(day, minuteOfDay));
}

/** Traffic and cold air make mornings and evenings worse. The first day is bad from end to end. */
function smokeOn(day: number, minute: number): number {
  const { aqi } = weatherOn(day);
  const rush = Math.max(0, Math.cos((minute - 8 * 60) / 1440 * Math.PI * 4));
  return day === 1 ? aqi : aqi * (0.84 + 0.16 * rush);
}

/** A shower knocks it down. */
export function outdoorAqi(day: number, minuteOfDay: number): number {
  return Math.round(drift(day, minuteOfDay, smokeOn) * (1 - 0.35 * wetness(day, minuteOfDay)));
}

// --- The sky as a whole ---

/** Lies thickest at dawn, is gone by about ten, and creeps back in the evening. */
function fogAt(day: number, minute: number): number {
  const { kind, strength } = weatherOn(day);
  const morning = clamp((10.2 * 60 - minute) / 170);
  const evening = clamp((minute - 20.5 * 60) / 180) * 0.7;
  if (kind === 'fog') return Math.max(morning, evening) * between(0.8, 1, strength);
  return seasonOf(day).id === 'winter' ? Math.max(morning, evening) * 0.24 : 0;
}

const COVER: Record<WeatherKind, number> = {
  smog: 0.3, haze: 0.15, clear: 0, fog: 0.5, rain: 0.7, storm: 0.45, heat: 0, dust: 0.2, cloudy: 0.85,
};
const CLOUDS: Record<WeatherKind, number> = {
  smog: 0, haze: 0.2, clear: 0.8, fog: 0, rain: 0.4, storm: 0.7, heat: 0.15, dust: 0.1, cloudy: 0.5,
};

/** Clouds gather for an hour before the first drop. */
function overcastAt(day: number, minute: number, rain: number): number {
  let cover = drift(day, minute, when => COVER[kindOn(when)]);
  for (const { from, length, peak } of rainOn(day)) {
    cover = Math.max(cover, clamp(Math.min((minute - from + 70) / 60, (from + length + 60 - minute) / 60)) * Math.min(1, 0.5 + peak * 0.5));
  }
  return clamp(Math.max(cover, rain * 1.3));
}

function heatAt(day: number, minute: number): number {
  const sunUp = clamp(Math.min((minute - 10 * 60) / 90, (18 * 60 - minute) / 90));
  return clamp((temperatureAt(day, minute) - 36) / 7) * sunUp;
}

/** Gusts swell and drop; a dust storm or a cloudburst leans on everything. */
function windAt(day: number, minute: number, push: number): number {
  const wind = drift(day, minute, when => weatherOn(when).wind);
  const clock = day * 1440 + minute;
  const gust = 1 + 0.3 * Math.sin(clock / 3.1) + 0.2 * Math.sin(clock / 1.3);
  return Math.sign(wind) * (Math.abs(wind) * gust + push * 120);
}

/** `air` is the share of the city’s smoke that reaches the place. */
export function skyAt(day: number, minuteOfDay: number, air = 1): Sky {
  const { kind } = weatherOn(day);
  const rain = wetness(day, minuteOfDay);
  const fog = drift(day, minuteOfDay, fogAt);
  const smog = clamp((outdoorAqi(day, minuteOfDay) * air - 130) / 290);
  const dust = Math.max(0, ...dustOn(day).map(spell => presence(spell, minuteOfDay, 18, 25)));
  const heat = heatAt(day, minuteOfDay);
  const overcast = overcastAt(day, minuteOfDay, rain);
  return {
    rain, fog, smog, dust, heat, overcast,
    clouds: drift(day, minuteOfDay, when => CLOUDS[kindOn(when)]) * (1 - smog * 0.7) * clamp(1.6 - overcast * 1.6),
    sun: (1 - 0.9 * overcast) * (1 - 0.55 * smog) * (1 - 0.85 * fog) * (1 - 0.8 * dust),
    puddles: puddles(day, minuteOfDay),
    thunder: kind === 'storm' && rain > 0.4,
    wind: windAt(day, minuteOfDay, Math.max(dust, kind === 'storm' ? rain * 0.6 : 0)),
  };
}

/** What other countries get until somebody gives them weather of their own. */
const FAIR: Sky = {
  rain: 0, fog: 0, smog: 0, dust: 0, heat: 0, overcast: 0, clouds: 0.5, sun: 1, puddles: 0, thunder: false, wind: 14,
};

/** The sky over a place. Under a roof it is still Delhi's, for the windows. */
export const skyOver = (place: Overhead, day: number, minuteOfDay: number, air = 1): Sky => place === 'elsewhere' ? FAIR : skyAt(day, minuteOfDay, air);

// --- Electricity ---

/** When the transformer gives up: on hot evenings when every fan comes on, and in storms. Never on a festival. */
export function powerCutOn(day: number): Spell | null {
  if (festivalOn(day)) return null;
  const summer = seasonOf(day).id === 'summer';
  const length = between(40, 85, dayRoll(day, 21));
  if (kindOn(day) === 'storm') return day > 7 && dayRoll(day, 20) < 0.7 ? { from: cloudburst(day).from + 25, length, peak: 1 } : null;
  if (!summer || (dayOfYear(day) !== 34 && dayRoll(day, 20) > 0.6)) return null;
  return { from: between(19 * 60 + 20, 21 * 60, dayRoll(day, 22)), length, peak: 1 };
}

export function powerCut(day: number, minuteOfDay: number): boolean {
  const cut = powerCutOn(day);
  return !!cut && minuteOfDay >= cut.from && minuteOfDay < cut.from + cut.length;
}
