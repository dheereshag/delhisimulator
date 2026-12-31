import { lightAt } from '../light.ts';
import type { SimState } from '../types.ts';
import { powerCut, skyAt } from '../weather.ts';
import { playing, SCENES } from './cast.ts';

type Clock = Pick<SimState, 'day' | 'minuteOfDay'>;

/** When Khau Gali cooks. */
export const KHAU_HOURS = { open: 11 * 60, close: 23.5 * 60 } as const;
export const khauOpen = ({ minuteOfDay }: Clock): boolean => minuteOfDay >= KHAU_HOURS.open && minuteOfDay < KHAU_HOURS.close;

const SWINGS = SCENES.find(({ id }) => id === 'swings')!;

/** Whether there are children on the swings. */
export const playtime = ({ day, minuteOfDay }: Clock): boolean => playing(SWINGS, day, minuteOfDay / 60, skyAt(day, minuteOfDay).rain);

/** How brightly anything on a battery or its own supply lights itself. */
export const dusk = ({ day, minuteOfDay }: Clock): number => lightAt(day, minuteOfDay, skyAt(day, minuteOfDay)).lamps;

/** The same for anything on the mains, which is dark during load-shedding. */
export const mains = (clock: Clock): number => powerCut(clock.day, clock.minuteOfDay) ? 0 : dusk(clock);
