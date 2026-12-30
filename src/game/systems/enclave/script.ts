import { applyEffects, type Effects } from '../../life/effects.ts';
import { rupees } from '../../format.ts';
import type { OutfitId, SimState } from '../../types.ts';
import { perform, type Line } from '../office/script.ts';
import type { Point, World } from '../world.ts';
import type { Script } from './stories/types.ts';

export interface Speaker { name: string; at: Point }
/** Finds whoever a line belongs to, by id. */
export type Find = (who: string) => Speaker | null;

const TAGGED = /^([a-z]+): (.*)$/s;

/** Turns written lines into spoken ones. */
export function lines(says: Script, by: Speaker, find: Find = () => null): Line[] {
  return says.map(text => {
    if (text.startsWith('> ')) return { text: text.slice(2) };
    const [, who, words] = TAGGED.exec(text) ?? [];
    return who ? { text: words, by: find(who) ?? by } : { text, by };
  });
}

export function converse(world: World, says: Script, by: Speaker, then: () => void = () => {}, find?: Find): void {
  if (says.length) perform(world, lines(says, by, find), then);
  else then();
}

/** Changes his clothes, and shows it at once. On a scooter the scene looks after that when he gets off. */
export function wear(world: World, outfit: OutfitId, change: (state: SimState) => SimState = state => state): void {
  world.apply(state => ({ ...change(state), outfit }));
  const { player, state: { riding, pushing } } = world;
  if (!riding && !pushing) player.setTexture('aman-' + outfit, player.frame.name);
}

/** Money and energy, in small letters over his head, so that nothing changes behind his back. */
export function feel(world: World, effects: Effects = {}, then: (state: SimState) => SimState = state => state): void {
  world.apply(state => then(applyEffects(state, effects)));
  const { cash = 0, xp = {} } = effects;
  if (cash) {
    world.audio.play('cash');
    world.float(`${cash > 0 ? '+' : '−'}${rupees(Math.abs(cash))}`, cash > 0 ? 'good' : 'bad');
  } else if (Object.keys(xp).length) world.float('+' + Object.keys(xp).map(skill => skill[0].toUpperCase() + skill.slice(1)).join(', '), 'info');
}
