import { Hands } from './gali/hands.ts';
import { Bazaar } from './leisure/bazaar.ts';
import { Garden } from './leisure/garden.ts';
import { Seat } from './leisure/kit.ts';
import { Park } from './leisure/park.ts';
import { Pit } from './leisure/pit.ts';
import { Sketchbook } from './leisure/sketchbook.ts';
import { Temple } from './leisure/temple.ts';
import { Villages } from './leisure/villages.ts';
import type { System, World } from './world.ts';

/** Everything on the ring road that is done for its own sake: wrestling, sitting, laughing, swinging and haggling. */
export function createLeisure(world: World): System {
  let hands: Hands;
  let seat: Seat;
  let pit: Pit;
  let villages: Villages;
  let temple: Temple;
  let garden: Garden;
  let park: Park;
  let book: Sketchbook;
  return {
    create() {
      hands = new Hands(world);
      seat = new Seat(world);
      pit = new Pit(world);
      villages = new Villages(world);
      temple = new Temple(world, hands, seat);
      garden = new Garden(world, hands, seat);
      park = new Park(world, hands, seat);
      book = new Sketchbook(world, hands);
      new Bazaar(world);
    },
    update(dt) {
      hands.update(dt);
      seat.update();
      villages.update(dt);
      temple.update(dt);
      garden.update(dt);
      park.update(dt);
      book.update(dt);
    },
    time(before) {
      pit.time(before);
      temple.time(before);
    },
    destroy() {
      hands.drop();
      seat.rise();
      temple.destroy();
      garden.destroy();
      book.destroy();
    },
  };
}
