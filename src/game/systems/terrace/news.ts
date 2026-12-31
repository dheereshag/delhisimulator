import { heardWind, windNews } from '../../life/kites.ts';
import { auntyTakesIn, dryFor, terraceOf } from '../../life/rooftop.ts';
import type { SimState } from '../../types.ts';
import { skyAt } from '../../weather.ts';
import type { World } from '../world.ts';
import { DAMP } from './spots.ts';

const moment = ({ day, minuteOfDay }: SimState): number => day * 1440 + minuteOfDay;
const rainAt = ({ day, minuteOfDay }: SimState): number => skyAt(day, minuteOfDay).rain;

/** Dries or soaks what hangs on the line, wherever he is, and says so when it starts to rain. */
export function minding(world: World, before: SimState, upHere: boolean): void {
  if (!terraceOf(world.state).hung.length) return;
  const started = rainAt(before) < DAMP && rainAt(world.state) >= DAMP;
  if (started && !upHere) world.apply(auntyTakesIn);
  if (!terraceOf(world.state).hung.length) {
    return world.toast('Aunty took your washing in', { text: 'Folded. By colour. She has questions about the vest.', tone: 'good', icon: 'laundry' });
  }
  if (started) world.toast('Rain, and your washing is on the roof', { text: 'Run. Or let it have a second wash.', tone: 'bad', icon: 'laundry' });
  const minutes = moment(world.state) - moment(before);
  if (minutes > 0) world.apply(state => dryFor(state, minutes));
}

/** On an afternoon with a good wind, once. */
export function windy(world: World): void {
  if (!windNews(world.state)) return;
  world.apply(heardWind);
  const text = terraceOf(world.state).open ? 'Kites are up all over the neighbourhood. The pool is bigger too.' : 'Kites are up over your building. Somebody has a key to that terrace.';
  world.toast('Fine wind this evening', { text, icon: 'kite' });
}
