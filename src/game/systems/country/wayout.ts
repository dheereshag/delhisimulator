import { wayout } from '../../art/country/wayout.ts';
import { WORLD_WIDTH } from '../../config.ts';
import { farmOf } from '../../life/farm.ts';
import { unlocked } from '../../life/quests/arrivals.ts';
import { MARKET_ROAD } from '../../surface.ts';
import { registerSprite } from '../../textures.ts';
import type { World } from '../world.ts';
import { BUS, busRuns, CITY_STOP, type Exits } from './exits.ts';

const LEAD = 'country-lead';
/** By now he has seen most of the market road. */
const HEARD_FROM = 3;

/** The city's side of the way out: a signboard, a bus stop, and somebody's voice on a clear morning. */
export function buildWayOut(world: World, exits: Exits): { hint(): void } {
  const { scene } = world;
  for (const [key, sprite] of Object.entries(wayout)) registerSprite(scene, key, sprite);
  const put = (key: string, x: number, y: number): void => void scene.add.image(x, y, key, 0).setOrigin(0.5, 1).setDepth(y);
  put('country-signpost', WORLD_WIDTH - 42, MARKET_ROAD.bottom + 16);
  put('country-bus-stop', CITY_STOP.x, CITY_STOP.y + 4);

  world.addSpot({
    id: 'country-bus-out', at: { x: CITY_STOP.x + 4, y: CITY_STOP.y + 6 }, radius: 24,
    prompt: () => busRuns(world.state) ? `Bus to Yellowfield · ₹${BUS.fare} · ${BUS.minutes} min` : 'Read the timetable',
    use: () => {
      if (!busRuns(world.state)) return world.speak('First bus at 5, last bus at 9. Somebody has added “perhaps” in pen.', 3200);
      if (world.state.balanceInr < BUS.fare) return world.speak('Twenty rupees, and I do not have them. The bus does not take potential.', 3200);
      exits.ride('village');
    },
  });

  return {
    hint() {
      const { state } = world;
      const due = state.day >= HEARD_FROM && unlocked(state, 'country') && !farmOf(state).cameOn;
      world.track(LEAD, due ? { title: 'See where the market road goes', detail: 'East, past the last sign', target: { x: WORLD_WIDTH - 42, y: MARKET_ROAD.middle }, icon: 'farm', tone: 'info', order: 90, offer: true } : null);
    },
  };
}
