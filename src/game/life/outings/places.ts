import type { SimState } from '../../types.ts';
import { patchLife } from '../index.ts';
import type { Outings } from '../outings.ts';

/** The five places the metro goes for no good reason. */
export const TRIPS = {
  chandni: { name: 'Old Delhi', line: 'yellow', km: 24, minutes: 55, known: 'Wires, rickshaws, spices and stuffed flatbread', postcard: 'A lane so narrow that the sky is a rumour', first: 'The sky here belongs to the telephone company. Everything under it is for sale, and all of it smells of lunch.' },
  indiagate: { name: 'India Gate', line: 'yellow', km: 21.5, minutes: 50, known: 'Lawns, balloons, ice cream and the evening lights', postcard: 'The arch, with somebody’s thumb', first: 'I know it from every calendar and every biscuit tin. Nobody ever mentioned that you may lie down in front of it.' },
  cp: { name: 'Connaught Place', line: 'blue', km: 19, minutes: 40, known: 'White columns, old books, cold milk and buskers', postcard: 'Columns, columns, a dog, columns', first: 'It is one big circle. Nobody can get lost in a circle. I give myself ten minutes.' },
  hauzkhas: { name: 'The lake fort', line: 'magenta', km: 20, minutes: 45, known: 'Ruins, deer, rowing boats and people with easels', postcard: 'The lake at five o’clock, being smug', first: 'I have lived in this city for years, and it had a lake. Somebody could have said something.' },
  dillihaat: { name: 'The craft market', line: 'yellow', km: 26, minutes: 55, known: 'Potters, dancers and the cooking of many states', postcard: 'Forty shawls and one tired husband', first: 'Half the country is behind this wall, and every bit of it is cooking.' },
} as const satisfies Record<string, { name: string; line: LineId; km: number; minutes: number; known: string; postcard: string; /** What he says at the top of the stairs, once. */ first: string }>;

export type LineId = 'blue' | 'yellow' | 'magenta';
export type TripId = keyof typeof TRIPS;
export const TRIP_IDS = Object.keys(TRIPS) as TripId[];
export const isTrip = (id: string | null | undefined): id is TripId => !!id && Object.hasOwn(TRIPS, id);

export const patchOutings = (state: SimState, change: Partial<Outings>): SimState => patchLife(state, 'outings', change);

export const withItem = (list: readonly string[], item: string): string[] => list.includes(item) ? [...list] : [...list, item];

export const foundIt = ({ life }: SimState, id: string): boolean => life.outings.found.includes(id);
export const find = (state: SimState, id: string): SimState => patchOutings(state, { found: withItem(state.life.outings.found, id) });
