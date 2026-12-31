/** A year is eight weeks, so every festival lands on a Sunday and something is always just ahead. */
export const YEAR = 56;

export const SEASONS = [
  { id: 'smog', name: 'Smog season', from: 1 },
  { id: 'winter', name: 'Winter', from: 12 },
  { id: 'spring', name: 'Spring', from: 23 },
  { id: 'summer', name: 'Summer', from: 34 },
  { id: 'monsoon', name: 'Monsoon', from: 46 },
] as const;

export type SeasonId = typeof SEASONS[number]['id'];

export const FESTIVALS = {
  7: { id: 'diwali', name: 'Diwali', tease: 'Lamps, sweets and rockets after sunset' },
  14: { id: 'gurpurab', name: 'The Guru’s birthday', tease: 'Free lunch for the whole city. Volunteers welcome' },
  21: { id: 'lohri', name: 'Bonfire Night', tease: 'Fire, peanuts and drums on the cricket ground at dusk' },
  28: { id: 'holi', name: 'Holi', tease: 'Wear nothing you love. Colours until 2 PM' },
  35: { id: 'league', name: 'Street Cup final', tease: 'The whole neighbourhood will be at the cricket ground' },
  42: { id: 'eid', name: 'Eid', tease: 'Imran is expecting you, hungry' },
  49: { id: 'rakhi', name: 'Sisters’ Day', tease: 'Guddi is coming to Delhi' },
  56: { id: 'independence', name: 'Independence Day', tease: 'Every roof in Delhi is flying a kite' },
} as const;

export type Festival = typeof FESTIVALS[keyof typeof FESTIVALS];
export type FestivalId = Festival['id'];

/** 1 to 56. */
export function dayOfYear(day: number): number {
  return (day - 1) % YEAR + 1;
}

export function yearOf(day: number): number {
  return Math.floor((day - 1) / YEAR) + 1;
}

export function seasonOf(day: number): typeof SEASONS[number] {
  const today = dayOfYear(day);
  return [...SEASONS].reverse().find(({ from }) => today >= from)!;
}

export function festivalOn(day: number): Festival | null {
  return FESTIVALS[dayOfYear(day) as keyof typeof FESTIVALS] ?? null;
}

/** The next one after today, and how many days away it is. */
export function nextFestival(day: number): { festival: Festival; day: number; inDays: number } {
  let next = day + 1;
  while (!festivalOn(next)) next++;
  return { festival: festivalOn(next)!, day: next, inDays: next - day };
}

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const weekday = (day: number): typeof WEEKDAYS[number] => WEEKDAYS[day % 7];
