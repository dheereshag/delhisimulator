import { seasonOf, type SeasonId } from './calendar.ts';
import { daylight, formatClock } from './simulation.ts';
import { dayRoll, dustOn, outdoorAqi, rainOn, rainStrength, skyAt, temperatureAt, weatherOn, wetness, type Spell, type WeatherKind } from './weather.ts';

/** Icons for the weather, named after the kind except on a clear night. */
export type Look = WeatherKind | 'clear-night';

export interface Hour {
  hour: number;
  look: Look;
  temperature: number;
  aqi: number;
  /** 0 to 1. */
  rain: number;
}

export interface Forecast {
  day: number;
  kind: WeatherKind;
  high: number;
  low: number;
  /** Per cent, as printed. The department is always surer than it should be. */
  sure: number;
}

function lookAt(day: number, minute: number): Look {
  const sky = skyAt(day, minute);
  if (rainStrength(wetness(day, minute)) === 'cloudburst') return 'storm';
  if (sky.rain > 0.15) return 'rain';
  if (sky.dust > 0.25) return 'dust';
  if (sky.fog > 0.3) return 'fog';
  if (sky.smog > 0.55) return 'smog';
  if (sky.overcast > 0.5) return 'cloudy';
  if (daylight(minute) < 0.2) return 'clear-night';
  if (sky.heat > 0.3) return 'heat';
  return sky.smog > 0.3 ? 'haze' : 'clear';
}

/** Today by the hour, from now until midnight. These are right: the phone is looking out of the window. */
export function hoursLeft(day: number, minuteOfDay: number): Hour[] {
  const hours: Hour[] = [];
  for (let hour = Math.floor(minuteOfDay / 60); hour < 24; hour++) {
    const minute = hour * 60 + 30;
    hours.push({ hour, look: lookAt(day, minute), temperature: temperatureAt(day, minute), aqi: outdoorAqi(day, minute), rain: wetness(day, minute) });
  }
  return hours;
}

/** What a wrong forecast says instead. Always the more reassuring mistake. */
const MISTAKEN: Record<WeatherKind, WeatherKind> = {
  smog: 'haze', haze: 'clear', clear: 'cloudy', fog: 'haze', rain: 'clear', storm: 'cloudy', heat: 'clear', dust: 'heat', cloudy: 'rain',
};

/** One in ten is wrong about tomorrow, one in three about a week from now. */
const missChance = (ahead: number): number => 0.1 + 0.04 * (ahead - 1);

/** The first proper rain is promised honestly, or there would be no point in owning an umbrella. */
const HONEST_UNTIL = 5;

export function forecastFor(today: number, day: number): Forecast {
  const ahead = day - today;
  const { kind, high, low } = weatherOn(day);
  // One roll for each target day, so a forecast can only improve as the day comes nearer.
  const wrong = ahead > 0 && day > HONEST_UNTIL && dayRoll(day, 50) < missChance(ahead);
  const slip = Math.round((dayRoll(day, 51) * 2 - 1) * Math.min(3, ahead * 0.6));
  return { day, kind: wrong ? MISTAKEN[kind] : kind, high: high + slip, low: low + slip, sure: Math.round(97 - ahead * 4 - dayRoll(day, 52) * 6) };
}

export function weekAhead(today: number): Forecast[] {
  return Array.from({ length: 7 }, (_, i) => forecastFor(today, today + 1 + i));
}

const APOLOGIES = [
  'Yesterday we promised something else. The satellite had its lens cap on.',
  'Our forecast was correct. The weather was not.',
  'Several readers have written in. Several readers are wet. We hear you.',
  'We regret yesterday’s forecast. The intern’s knee has been recalibrated.',
  'Technically it did what we said, but forty kilometres away.',
];

/** The department explains itself the morning after getting it wrong. */
export function apology(day: number): string | null {
  if (day < 2 || forecastFor(day - 1, day).kind === weatherOn(day).kind) return null;
  return APOLOGIES[Math.floor(dayRoll(day, 53) * APOLOGIES.length)];
}

const span = ({ from, length }: Spell): string => `${formatClock(from)} to ${formatClock(from + length)}`;

const SUMMARIES: Record<WeatherKind, readonly string[]> = {
  smog: ['The sun is on leave. Something orange is filling in.', 'Visibility is good up to your own hand.', 'The air has a texture today. We are calling it body.'],
  haze: ['You can see the next street. Not the one after.', 'Slightly out of focus, like a holiday photograph.', 'The horizon has been moved closer for your convenience.'],
  clear: ['Nothing to report. Please enjoy it responsibly.', 'A blue sky. Three people called us to ask what it was.', 'Good weather. We are as surprised as you are.'],
  fog: ['Thick until ten. Trains are late, excuses are not.', 'Somewhere out there is a road. Take our word for it.', 'If you can read this sign, you have hit it.'],
  rain: ['Showers. The drains have been informed.', 'Rain. Please carry an umbrella to forget on the bus.', 'On and off. Mostly on, when you are out.'],
  storm: ['Cloudburst. Yesterday’s road may be today’s river.', 'The sky will clear its throat, and then speak.', 'Heavy rain. The new underpass will be tested.'],
  heat: ['The desert wind is blowing. Crows are sitting in the shade.', 'Eggs can be fried on the road. The road wins on taste.', 'Hot. Then, for a change, hot.'],
  dust: ['The desert is visiting. Shut the windows.', 'A brown afternoon. Laundry will need doing twice.', 'Close your eyes at about the time you would like to see.'],
  cloudy: ['Grey, and thinking about it.', 'The clouds are holding a meeting. No decision yet.', 'It could rain. So could any of us.'],
};

/** One line for the top of the app, with the times of whatever is still to come. */
export function summary(day: number, minuteOfDay: number): string {
  const { kind } = weatherOn(day);
  const spells = (kind === 'dust' ? dustOn(day) : rainOn(day)).filter(({ from, length }) => from + length > minuteOfDay);
  const words = SUMMARIES[kind][Math.floor(dayRoll(day, 54) * SUMMARIES[kind].length)];
  return words + (spells.length ? ` ${spells.map(span).join(', and ')}.` : '');
}

const AIR_ADVICE: readonly (readonly [upTo: number, words: string])[] = [
  [100, 'Breathe in. Tell your grandchildren.'],
  [200, 'Fine for walking, if you do not think about it.'],
  [300, 'Unwise to run. Cricket is somehow still on.'],
  [400, 'Wear a mask. Keep the purifier on and the door shut.'],
  [Infinity, 'Like a packet of cigarettes a day, without the social life. Mask on.'],
];

export function airAdvice(aqi: number): string {
  return AIR_ADVICE.find(([upTo]) => aqi <= upTo)![1];
}

export const SEASON_LINES: Record<SeasonId, string> = {
  smog: 'The city wears its own exhaust and lights lamps against it.',
  winter: 'Fog, peanuts, and everyone you know under one quilt.',
  spring: 'Three weeks when Delhi remembers it is a garden.',
  summer: 'Forty-four degrees. Mangoes are the apology.',
  monsoon: 'The sky pays all its dues at once. Peacocks dance. Potholes fill.',
};

export const seasonLine = (day: number): string => SEASON_LINES[seasonOf(day).id];

export const SUNRISE = 6 * 60 + 15;
export const SUNSET = 17 * 60 + 50;
