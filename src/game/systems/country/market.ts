import { fairOpen } from '../../life/farm/market.ts';
import { spot, type Land, type Part } from './land.ts';
import { Scale } from './market/scale.ts';
import { stalls } from './market/stalls.ts';
import type { Tractor } from './tractor.ts';
import { turnWheel, wheelRide } from './work/wheel.ts';

const TICKET = 30;

/** The ground at Sweetwell: a scale every day, a market on Wednesdays, and a wheel when the season ends. */
export function marketplace(land: Land, tractor: Tractor): Part {
  new Scale(land, tractor);
  stalls(land);
  return wheel(land);
}

/** Turns by itself all evening, and stops for him. */
function wheel(land: Land): Part {
  const { world, works } = land;
  let [clock, riding] = [0, false];
  spot(land, 'wheel', { x: 1908, y: 880 }, 30, () => fairOpen(world.state) ? `The big wheel · ₹${TICKET}` : null, () => {
    if (world.state.balanceInr < TICKET) return world.speak('Thirty rupees to go nowhere, slowly. I will watch.', 2800);
    riding = true;
    works.start(wheelRide(land, () => { riding = false; }));
  });
  return {
    update(dt) {
      if (!fairOpen(world.state) || riding) return;
      clock += dt;
      turnWheel(land, clock * 0.5);
    },
  };
}
