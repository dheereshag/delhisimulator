import { seasonOf, type SeasonId } from '../../calendar.ts';
import type { Overhead } from '../../places.ts';
import { dayRoll, skyOver, type Sky } from '../../weather.ts';
import { isLand, type Land } from './places.ts';

export type Season = 'autumn' | 'winter' | 'spring' | 'rainy' | 'summer';
const HERE: Readonly<Record<SeasonId, Season>> = { smog: 'autumn', winter: 'winter', spring: 'spring', summer: 'summer', monsoon: 'rainy' };
/** What the trees over there are wearing. */
export const seasonThere = (day: number): Season => HERE[seasonOf(day).id];

type Kind = 'clear' | 'cloudy' | 'rain' | 'drizzle' | 'snow' | 'four' | 'hot' | 'dusty';

const DAYS: Readonly<Record<Land, Readonly<Record<Season, readonly Kind[]>>>> = {
  tokyo: { autumn: ['clear', 'clear', 'cloudy', 'rain'], winter: ['clear', 'snow', 'cloudy', 'snow'], spring: ['clear', 'clear', 'cloudy', 'rain'], summer: ['hot', 'clear', 'rain', 'hot'], rainy: ['rain', 'rain', 'cloudy', 'rain'] },
  kyoto: { autumn: ['clear', 'clear', 'cloudy', 'drizzle'], winter: ['snow', 'snow', 'cloudy', 'clear'], spring: ['clear', 'clear', 'drizzle', 'clear'], summer: ['hot', 'clear', 'hot', 'rain'], rainy: ['rain', 'drizzle', 'rain', 'cloudy'] },
  alps: { autumn: ['clear', 'cloudy', 'clear', 'rain'], winter: ['snow', 'clear', 'snow', 'clear'], spring: ['clear', 'cloudy', 'rain', 'clear'], summer: ['clear', 'clear', 'cloudy', 'rain'], rainy: ['clear', 'rain', 'clear', 'cloudy'] },
  singapore: { autumn: ['four', 'four', 'clear', 'four'], winter: ['rain', 'four', 'four', 'cloudy'], spring: ['four', 'clear', 'four', 'hot'], summer: ['hot', 'four', 'four', 'clear'], rainy: ['four', 'four', 'hot', 'four'] },
  dubai: { autumn: ['clear', 'clear', 'hot', 'clear'], winter: ['clear', 'clear', 'cloudy', 'clear'], spring: ['hot', 'dusty', 'clear', 'hot'], summer: ['hot', 'hot', 'dusty', 'hot'], rainy: ['hot', 'hot', 'hot', 'dusty'] },
  london: { autumn: ['drizzle', 'cloudy', 'drizzle', 'clear'], winter: ['drizzle', 'snow', 'cloudy', 'drizzle'], spring: ['drizzle', 'clear', 'cloudy', 'drizzle'], summer: ['clear', 'drizzle', 'clear', 'cloudy'], rainy: ['drizzle', 'rain', 'drizzle', 'clear'] },
};

/** The one day in every trip on which the sky keeps its promise: he lands, and it does what the calendar says. */
export function dayThereIs(land: Land, day: number): Kind {
  const kinds = DAYS[land][seasonThere(day)];
  return kinds[Math.floor(dayRoll(day, 811 + land.length) * kinds.length)];
}

const LABELS: Readonly<Record<Kind, string>> = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', drizzle: 'Drizzle', snow: 'Snow', four: 'Storm at four', hot: 'Hot', dusty: 'Dust in the air' };
export const forecast = (land: Land, day: number): string => LABELS[dayThereIs(land, day)];

const ICONS: Readonly<Record<Kind, string>> = { clear: 'clear', cloudy: 'cloudy', rain: 'rain', drizzle: 'rain', snow: 'cold', four: 'storm', hot: 'heat', dusty: 'dust' };
/** The first line of a morning over there. */
export const skyCard = (land: Land, day: number): { icon: string; text: string; warm: number } =>
  ({ icon: ICONS[dayThereIs(land, day)], text: `${forecast(land, day)}, says the man on the screen, in a language I do not need for it.`, warm: warmthThere(land, day, 870) });

const bump = (minute: number, from: number, to: number, ease = 40): number =>
  Math.max(0, Math.min(1, (minute - from) / ease, (to - minute) / ease));

/** 0 to 1: how hard it is falling, as rain or as snow. */
export function falling(land: Land, day: number, minute: number): number {
  const kind = dayThereIs(land, day);
  const start = 480 + Math.round(dayRoll(day, 823) * 240);
  if (kind === 'four') return bump(minute, 945, 1035, 12);
  if (kind === 'rain') return 0.62 * Math.max(bump(minute, start, start + 230), bump(minute, 1040, 1420));
  if (kind === 'drizzle') return 0.26 * Math.max(bump(minute, start - 60, start + 200), bump(minute, 930, 1260));
  if (kind === 'snow') return 0.55 * Math.max(bump(minute, 300, 760), bump(minute, 930, 1440));
  return 0;
}

const OVERCAST: Readonly<Record<Kind, number>> = { clear: 0, cloudy: 0.55, rain: 0.8, drizzle: 0.6, snow: 0.62, four: 0.1, hot: 0, dusty: 0.15 };

export const snowing = (land: Land, day: number, minute: number): number => dayThereIs(land, day) === 'snow' ? falling(land, day, minute) : 0;

/** The sky over there at one minute, for the light, the drawings and the sounds. */
export function skyThere(land: Land, day: number, minute: number): Sky {
  const kind = dayThereIs(land, day);
  const fall = falling(land, day, minute);
  const rain = kind === 'snow' ? 0 : fall;
  const before = kind === 'snow' ? 0 : Math.max(...[20, 45, 80].map((ago, i) => falling(land, day, minute - ago) * (0.95 - i * 0.22)), rain);
  const overcast = Math.max(OVERCAST[kind], kind === 'four' ? Math.max(fall, bump(minute, 900, 1070, 50)) * 0.92 : 0);
  return {
    rain, fog: 0, smog: 0, dust: kind === 'dusty' ? 0.3 : 0, heat: kind === 'hot' ? Math.max(0, bump(minute, 600, 1020, 120)) * 0.7 : 0,
    overcast, clouds: kind === 'cloudy' ? 0.9 : 0.5, sun: 1 - overcast * 0.85, puddles: Math.min(1, before * 1.3), thunder: kind === 'four' && fall > 0.8, wind: land === 'london' ? 26 : 12,
  };
}

/** The sky over any stage, his own city's or another. */
export const skyAround = (stage: string | null, place: Overhead, day: number, minute: number, air = 1): Sky =>
  isLand(stage) ? skyThere(stage, day, minute) : skyOver(place, day, minute, air);

const WARMTH: Readonly<Record<Land, Readonly<Record<Season, readonly [low: number, high: number]>>>> = {
  tokyo: { autumn: [9, 17], winter: [-1, 7], spring: [9, 18], summer: [21, 29], rainy: [20, 26] }, kyoto: { autumn: [7, 17], winter: [-2, 6], spring: [7, 18], summer: [21, 31], rainy: [20, 27] },
  alps: { autumn: [4, 13], winter: [-9, 0], spring: [4, 14], summer: [12, 23], rainy: [11, 20] }, singapore: { autumn: [25, 31], winter: [24, 30], spring: [25, 32], summer: [26, 32], rainy: [25, 31] },
  dubai: { autumn: [21, 31], winter: [15, 25], spring: [22, 34], summer: [30, 42], rainy: [31, 41] }, london: { autumn: [7, 13], winter: [1, 7], spring: [7, 15], summer: [14, 24], rainy: [13, 21] },
};

export function warmthThere(land: Land, day: number, minute: number): number {
  const [low, high] = WARMTH[land][seasonThere(day)];
  const share = (1 - Math.cos((minute - 270) / 1440 * Math.PI * 2)) / 2;
  return Math.round(low + (high - low) * share - (land === 'alps' ? 0 : falling(land, day, minute) * 3));
}

/** What there is to breathe. The first morning, one notices one's own nose. */
const AIR: Readonly<Record<Land, number>> = { tokyo: 38, kyoto: 26, alps: 9, singapore: 47, dubai: 92, london: 41 };
export const airThere = (land: Land): number => AIR[land];
