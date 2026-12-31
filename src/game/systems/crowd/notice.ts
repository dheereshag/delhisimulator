import { lookId, LOOKS_IN_ALL, noticed, rumour } from '../../city/looks.ts';
import { changeNeeds } from '../../life/needs.ts';
import { gain } from '../../life/skills.ts';
import type { World } from '../world.ts';

const LOOKING_IS_FUN = 3;
const EYES_OPEN = 60;

/** Writes something down in his head. True the first time. */
export function remember(world: World, id: string, fun = 0): boolean {
  if (world.state.learned.includes(id)) return false;
  world.apply(state => changeNeeds({ ...state, learned: [...state.learned, id] }, { fun }));
  return true;
}

/** Counts one of the things in the city that repay a second glance. */
export function notice(world: World, id: string, name: string): void {
  if (!remember(world, lookId(id), LOOKING_IS_FUN)) return;
  const seen = noticed(world.state);
  world.audio.cue('pop');
  const next = rumour(world.state, world.player);
  if (next) return world.toast(`Noticed ${name} · ${seen} of ${LOOKS_IN_ALL}`, { text: next, icon: 'eye' });
  world.apply(state => gain(state, 'charm', EYES_OPEN));
  world.audio.cue('level-up');
  world.toast('Nothing left unnoticed', { text: 'You know this place now. Charm goes up.', tone: 'gold', icon: 'eye' });
}
