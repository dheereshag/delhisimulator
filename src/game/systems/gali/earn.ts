import type { SimState } from '../../types.ts';
import { goodwill, TIERS, tierOf } from '../../life/lane.ts';
import type { World } from '../world.ts';

/** From here on it is only for its own sake, and he should know that. */
function enough(world: World): void {
  world.toast('That is all the news for one day', { text: 'You can still help. The lane will be able to talk about it again tomorrow.' });
}

/** Applies a change and says out loud what it did to his name in the lane. On a festival nobody counts. */
export function earn(world: World, change: (state: SimState) => SimState, festive = false): void {
  const before = world.state.life.gali.respect;
  const news = goodwill(world.state);
  world.apply(change);
  const { respect } = world.state.life.gali;
  const gained = Math.round(respect - before);
  if (!gained) return;
  world.float(`${gained > 0 ? '+' : '−'}${Math.abs(gained)} respect`, gained > 0 ? 'good' : 'bad');
  if (tierOf(respect) <= tierOf(before)) return news && !festive && !goodwill(world.state) ? enough(world) : undefined;
  const { name, gives } = TIERS[tierOf(respect)];
  world.audio.cue('level-up', { volume: 0.12 });
  world.toast(`Lane No. 9 · ${name}`, { text: gives, tone: 'gold' });
}
