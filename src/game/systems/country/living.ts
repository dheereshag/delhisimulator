import { HOUSE } from '../../art/country/plan.ts';
import { mine } from '../../life/farm.ts';
import { has } from '../../life/farm/house.ts';
import { sleepOut } from '../../life/rooftop.ts';
import { isBedtime } from '../../simulation.ts';
import { raining } from '../../weather.ts';
import { Bonfire } from './bonfire.ts';
import { Inside } from './inside.ts';
import { spot, type Land, type Part } from './land.ts';
import { Party } from './party.ts';
import { salmaAndBalli } from './wedding.ts';

/** What a house is for once it stands. */
export function living(land: Land): Part {
  const { world } = land;
  const fire = new Bonfire(land);
  const inside = new Inside(world);
  const party = new Party(land, fire, salmaAndBalli(land, fire));

  spot(land, 'door', { x: HOUSE.x - 20, y: HOUSE.y + 8 }, 22, () => mine(world.state) && has(world.state, 'room') ? 'Go in' : null, () => inside.enter());
  cot(land);

  return {
    light: power => inside.light(power),
    refresh: () => inside.refresh(),
    update(dt) {
      party.update(dt);
      if (fire.burning) fire.update(dt);
    },
  };
}

/** The bed in the garden, which is only a bed at night and in dry weather. */
function cot(land: Land): void {
  const { world, folk } = land;
  const lieDown = (): string => isBedtime(world.state.minuteOfDay) ? 'Sleep under the stars · until 6 AM' : 'Lie down on the string bed';
  spot(land, 'cot', { x: 330, y: 694 }, 20, () => mine(world.state) && has(world.state, 'garden') ? lieDown() : null, () => {
    if (!isBedtime(world.state.minuteOfDay)) return world.speak('Five minutes. Then an ant came and explained that it was hers.', 3200);
    if (raining(world.state.day, world.state.minuteOfDay)) return world.speak('The bed is having a bath. I will leave it to it.', 3000);
    world.pass(sleepOut, () => { folk.settle(); world.speak('The sky went pink, one field at a time.', 4000); });
  });
}
