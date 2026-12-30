import { rupees } from '../../format.ts';
import { place } from '../../art/airport/plan.ts';
import { applyEffects } from '../../life/effects.ts';
import { comeHome, touchDown } from '../../life/flights/arrival.ts';
import { ALLOWANCE } from '../../life/flights/fares.ts';
import { ticketOf } from '../../life/flights/state.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { World } from '../world.ts';
import { LANDINGS } from './arrivals.ts';
import { HOMEWARD, type HomewardId } from './arrivals/outside.ts';

/** Wheels on the ground, clock on their time, and the first queue. */
export function passOver(world: World): void {
  world.apply(touchDown);
  const { x, y } = place(LANDINGS.passport!);
  world.teleport(x, y);
}

/** The road home, and the key in his own door. */
export function rideHome(world: World, way: HomewardId): string {
  const { price, minutes, line } = HOMEWARD[way];
  const { business } = ticketOf(world.state) ?? {};
  world.apply(state => comeHome(applyEffects(advanceMinutes(state, minutes), { cash: -Math.min(price, state.balanceInr) })));
  if (business) world.toast('The slides are in', { text: `Day money: ${rupees(ALLOWANCE)} for every day away. “Useful,” says the boss, about slide two.`, icon: 'cash', tone: 'good' });
  return line;
}
