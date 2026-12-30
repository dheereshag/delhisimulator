import { formatClock } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { journeyOf, onTrip } from '../journey.ts';
import { COUNTRY_NAMES } from './questions.ts';
import { wakesAt } from './arrival.ts';
import { WAKE } from './hall.ts';
import { at, ticketOf } from './state.ts';

const USUAL = 7 * 60;
const NIGHT_OWL = 2 * 60;

/** The plane he has to catch when he goes to bed now, whichever side of midnight it is. */
function catching(state: SimState): boolean {
  const from = ticketOf(state)?.from;
  if (from === undefined || onTrip(state) || !at(state, 'home')) return false;
  return state.minuteOfDay >= 12 * 60 ? from === state.day + 1 : from === state.day && state.minuteOfDay < WAKE - 10;
}

/** When the bed lets go of him, and whether something has to ring for it. */
export function wakingUp(state: SimState): { minute: number; rings: boolean } {
  if (catching(state)) return { minute: WAKE, rings: true };
  const body = wakesAt(state);
  // Whoever goes back to bed after that sleeps until the bell.
  const early = body < USUAL && (state.minuteOfDay >= 12 * 60 || state.minuteOfDay < NIGHT_OWL);
  return early ? { minute: body, rings: false } : { minute: USUAL, rings: true };
}

/** What he says when the night has let go of him long before the bell, at home. */
export function awakeEarly(state: SimState): string {
  const last = journeyOf(state).past.at(-1);
  const where = last ? COUNTRY_NAMES[last.country] : 'another country';
  return `${formatClock(state.minuteOfDay)}, and wide awake. I have been unpacked. My body has not, and it still keeps the hours of ${where}.`;
}
