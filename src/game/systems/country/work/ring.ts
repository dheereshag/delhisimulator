import { POSE } from '../../../art/landmarks/folk.ts';
import { bid, bidder, tell, type Lot } from '../../../life/farm/bidding.ts';
import type { World } from '../../world.ts';
import { villager, type Who } from '../cast.ts';
import type { Figure } from '../figure.ts';
import { stand, type Task } from './task.ts';

const [BEAT, FIRST, HAND] = [1.35, 1.6, 0.7];
/** Beats of falling prices before the ring turns to somebody else’s onions. */
const LAST = 5;

/** What is in the ring. `left` is for when he walks away from it. */
export interface Sale { sacks: number; name: string; fair: number; lot: Lot; sold: (price: number) => void; left: () => void }

/** Three traders, one price. He says “sold” when he likes it, or when he sees the ear. */
export function auction(world: World, traders: readonly Figure[], { sacks, name, fair, lot: opened, sold, left }: Sale): Task {
  let lot = opened;
  let [clock, next, hand, falling] = [0, FIRST, 0, 0];
  let [word, up] = ['', -1];
  const [, sleeper] = traders;

  function beat(): void {
    const before = lot.price;
    const over = lot.over;
    up = bidder(lot);
    lot = bid(lot);
    next = clock + BEAT;
    if (lot.over) {
      falling++;
      word = over ? 'Going down' : 'No more hands';
      return world.audio.cue('error', { volume: 0.05 });
    }
    hand = clock + HAND;
    word = `₹${lot.price}`;
    world.audio.cue('pop', { volume: 0.12, rate: 0.9 + (lot.price / fair - 0.7) * 0.8 });
    world.float(`+${lot.price - before}`, 'good', traders[up].image);
  }

  function pose(): void {
    const scratches = tell(lot) && clock > next - BEAT * 0.62;
    for (const [i, trader] of traders.entries()) {
      const still = i === 1 ? POSE.sit : null;
      const wanted = i === up && clock < hand ? POSE.cheer : i === 1 && scratches ? POSE.eat : still;
      if (trader.pose !== wanted) trader.stand(wanted, 'left');
    }
    sleeper.image.setAngle(scratches ? Math.sin(clock * 22) * 3 : 0);
  }

  stand(world, { x: 2012, y: 844 }, { x: 1, y: 0 });
  return {
    view: () => ({
      title: `${sacks} sacks of ${name.toLowerCase()}`, stats: [['A sack', `₹${lot.price}`], ['Everybody knows', `₹${fair}`]],
      hint: 'Press E to say “sold”. The hands go up until they do not. Watch the one who is asleep.', shout: word || undefined, tone: lot.over ? 'bad' : 'gold',
      meters: [{ label: 'Against a fair price', value: Math.min(1, lot.price / fair / 1.25), tone: lot.price >= fair ? 'good' : 'gold' }],
    }),
    update(dt, { pressed }) {
      clock += dt;
      if (clock > next) beat();
      pose();
      return pressed && clock > 0.6 || falling >= LAST;
    },
    end(done) {
      for (const [i, trader] of traders.entries()) trader.stand(i === 1 ? POSE.sit : null, 'left').image.setAngle(0);
      if (!done) return left();
      const buyer = traders[Math.max(0, up)];
      world.shout(lot.price >= fair ? `“${lot.price}. My wife must not hear of this.”` : `“${lot.price}. A pleasure. Truly, a pleasure.”`, buyer.image, villager(buyer.who as Who).name, 3400);
      sold(lot.price);
    },
  };
}
