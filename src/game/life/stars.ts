import type { SeasonId } from '../calendar.ts';
import { seasonOf } from '../calendar.ts';
import { skyAt } from '../weather.ts';

/** A figure in the sky over the roofs. Points are in pixels from its own top left corner. */
export interface Figure {
  name: string;
  also: string;
  seasons: readonly SeasonId[];
  points: readonly (readonly [x: number, y: number])[];
  lines: readonly (readonly [from: number, to: number])[];
  line: string;
}

/** What stands over Delhi in the evening, by season. */
export const FIGURES = {
  mriga: {
    name: 'Mriga', also: 'Orion', seasons: ['winter', 'smog'],
    points: [[12, 4], [34, 7], [18, 24], [23, 23], [28, 22], [14, 42], [36, 40]],
    lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1]],
    line: 'A deer, a hunter, or three stars in a row. It depends on which grandmother you ask.',
  },
  krittika: {
    name: 'Krittika', also: 'the Pleiades', seasons: ['winter', 'smog'],
    points: [[6, 8], [11, 5], [16, 7], [14, 12], [9, 13], [20, 10]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5]],
    line: 'Six sisters who share one flat. I have seen the listing.',
  },
  rohini: {
    name: 'Rohini', also: 'Aldebaran', seasons: ['winter', 'spring'],
    points: [[6, 6], [14, 14], [20, 20], [26, 13], [34, 4]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
    line: 'Rohini. Also a metro station. Only one of them is on time.',
  },
  saptarishi: {
    name: 'Saptarishi', also: 'the Plough', seasons: ['spring', 'summer'],
    points: [[4, 8], [16, 5], [26, 11], [37, 17], [40, 29], [57, 31], [58, 18]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    line: 'Seven wise men. In a flat of seven somebody has to be the one who washes the pan.',
  },
  dhruva: {
    name: 'Dhruva', also: 'the Pole Star', seasons: ['smog', 'winter', 'spring', 'summer', 'monsoon'],
    points: [[8, 6], [16, 12], [24, 15], [32, 14], [33, 23], [42, 21], [41, 12]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    line: 'The boy who asked for a place nobody could move him from. He got it. I have a rental agreement for eleven months.',
  },
  vrishchik: {
    name: 'Vrishchik', also: 'Scorpius', seasons: ['summer', 'monsoon'],
    points: [[42, 3], [44, 10], [41, 17], [34, 15], [28, 24], [24, 34], [16, 40], [7, 38], [5, 31]],
    lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]],
    line: 'A scorpion with a red heart. It takes up half the south, like an office park.',
  },
  abhijit: {
    name: 'Abhijit', also: 'Vega', seasons: ['monsoon', 'summer'],
    points: [[10, 4], [16, 11], [9, 14], [12, 26], [20, 23]],
    lines: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 1]],
    line: 'Abhijit. Every office has one, and he is always that bright.',
  },
  shravana: {
    name: 'Shravana', also: 'Altair', seasons: ['monsoon'],
    points: [[6, 5], [14, 12], [20, 18], [26, 24], [36, 12], [6, 28]],
    lines: [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5]],
    line: 'The month is named after it. All that rain, for one star.',
  },
} as const satisfies Record<string, Figure>;

export type FigureId = keyof typeof FIGURES;

export const FIGURE_IDS = Object.keys(FIGURES) as FigureId[];

export const upTonight = (day: number): FigureId[] =>
  FIGURE_IDS.filter(id => (FIGURES[id].seasons as readonly SeasonId[]).includes(seasonOf(day).id));

/** 0 when there is nothing but orange, 1 on the night after the rain. */
export function clearness(day: number, minuteOfDay: number): number {
  const { smog, fog, dust, overcast } = skyAt(day, minuteOfDay);
  return Math.max(0, 1 - Math.max(smog * 1.1, fog * 1.4, dust * 2, overcast * 1.5));
}

export const starry = (minuteOfDay: number): boolean => minuteOfDay >= 1170 || minuteOfDay < 300;
