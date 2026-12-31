import { place } from '../../art/gali/plan.ts';
import { applyEffects } from '../../life/effects.ts';
import { remember, type Occasion } from '../../life/festivals.ts';
import type { FestivalId } from '../../calendar.ts';
import type { Spot, World } from '../world.ts';

/** On Kanta's step, under a steel lid. */
const STEP = place({ x: 530, y: 166 });

const KEPT: Record<FestivalId, readonly [says: string, note: string]> = {
  diwali: ['"You missed the lamps. I put one by for you, and four sweets. There were six."', 'Diwali, from a plate. Kanta’s lamp burned on my step a day late, and three people stopped to ask.'],
  gurpurab: ['"From the big kitchen. I told them it was for somebody who works too much. They gave me two."', 'I missed the free lunch, and it came to me. That is how good it is.'],
  lohri: ['"Peanuts. They were hot at the time."', 'No bonfire this year. A pocketful of peanuts, one of them burnt, which I kept.'],
  holi: ['"Hold still." She puts one thumb of yellow on my cheek. "There. Now you were there."', 'My whole Holi is one yellow thumbprint. It suits me.'],
  league: ['"You missed it. Rohit has acted the whole match for me in the passage. Twice. I was the wicket."', 'I did not see the final. I have since heard it from half the lane, and in none of the versions was there wind.'],
  eid: ['"Imran’s mother sent this. She says you are thin, and she has never even met you."', 'A bowl of sweet noodles with a plate on top, and on the plate my name. Spelled three ways.'],
  rakhi: ['"The post came while you were out. Red thread, purple envelope, nine exclamation marks."', 'Guddi’s thread came by post. I tied it with my teeth.'],
  independence: ['"One flag, one sweet. The kite is from Pinky. She says that it is only a little bit torn."', 'A paper flag in the pen mug, and a kite with a plaster on it.'],
};
const STARTS = [7 * 60, 23 * 60] as const;

const LINE = 'festival-plate';

const spots = new WeakMap<World, Spot>();

/** Whoever missed a festival is not told off. Somebody has kept him a plate, for three days. */
export function plate(world: World, occasion: Occasion | null): void {
  const old = spots.get(world);
  if (old) world.removeSpot(old);
  spots.delete(world);
  world.track(LINE, occasion && { title: 'A plate from Kanta', detail: `${occasion.festival.name} · in Lane No. 9`, icon: 'plate', target: STEP, order: 15, offer: true });
  if (!occasion) return;
  const [says, note] = KEPT[occasion.id];
  spots.set(world, world.addSpot({
    id: 'festival-plate', at: STEP, radius: 20, speaker: 'Kanta',
    prompt: () => world.state.minuteOfDay >= STARTS[0] && world.state.minuteOfDay < STARTS[1] ? 'Take what Kanta has kept for you' : null,
    use: () => {
      world.apply(state => remember(applyEffects(state, { hp: 5, fun: 8 }), occasion, note, [], true));
      world.speak(says, 5000);
      world.audio.cue('clank', { volume: 0.06 });
      plate(world, null);
    },
  }));
}
