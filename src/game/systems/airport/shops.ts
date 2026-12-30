import { HALL, place, SEATS, STALLS } from '../../art/airport/plan.ts';
import { rupees } from '../../format.ts';
import { affords, applyEffects } from '../../life/effects.ts';
import { NAP } from '../../life/flights/hall.ts';
import { BOOKS, DOSA, DUTY, type Ware } from '../../life/flights/shops.ts';
import { note, once } from '../../life/flights/state.ts';
import { stow } from '../../life/journey.ts';
import { advanceMinutes } from '../../simulation.ts';
import { Clutter } from '../garage/props.ts';
import { pass, perform } from '../office/script.ts';
import type { World } from '../world.ts';
import { Flyer, prop, says, type Stage } from './people.ts';

const COUNTER = HALL.wall + 20;
const DOORMAN = 'The man at the lounge';

/** A dosa for the price of a chair, and a door for people who fly forwards. */
export class Shops implements Stage {
  private readonly clutter: Clutter;
  private readonly keepers: Flyer[];
  private readonly doorman: Flyer;
  private tries = 0;

  constructor(private readonly world: World) {
    const clutter = this.clutter = new Clutter(world);
    this.keepers = ([['dosa', STALLS.dosa], ['books', STALLS.books], ['duty', STALLS.duty]] as const).map(([look, x]) => new Flyer(world, look, place({ x: x - 8, y: COUNTER - 8 })));
    this.doorman = new Flyer(world, 'doorman', place({ x: STALLS.lounge - 28, y: COUNTER + 2 }));
    clutter.image(prop(world, 'stand', place({ x: STALLS.lounge + 28, y: COUNTER + 6 })));
    for (const x of [-8, 16]) clutter.image(prop(world, 'rope-red', place({ x: STALLS.lounge + x, y: COUNTER + 16 })));
    clutter.wall(...this.box(STALLS.lounge, COUNTER + 14, 70, 5));
    for (const { x, y } of SEATS) {
      clutter.image(prop(world, 'seats', place({ x, y })));
      clutter.wall(...this.box(x, y, 68, 9));
    }
    for (const x of [1030, 1194, 1294, 1396]) clutter.image(prop(world, 'plant', place({ x, y: COUNTER + 2 })));
    this.spots();
  }

  private box(x: number, foot: number, w: number, h: number): [number, number, number, number] {
    const at = place({ x: x - w / 2, y: foot - h });
    return [at.x, at.y, w, h];
  }

  private spots(): void {
    const { clutter } = this;
    const shop = (id: string, x: number, prompt: string, title: string, wares: Record<string, Ware>, i: number): void => {
      clutter.spot({ id: `fly:${id}`, at: place({ x, y: COUNTER + 8 }), radius: 24, prompt, use: () => this.shop(title, wares, this.keepers[i], prompt) });
    };
    shop('dosa', STALLS.dosa, 'Rice Crepes', 'One rice crepe? It is large. The price is also large. They are friends.', DOSA, 0);
    shop('books', STALLS.books, 'The bookshop', 'You may look. You may look for three pages.', BOOKS, 1);
    shop('duty', STALLS.duty, 'Duty free', 'May I spray you, sir?', DUTY, 2);
    clutter.spot({ id: 'fly:lounge', at: place({ x: STALLS.lounge, y: COUNTER + 22 }), radius: 24, prompt: 'The lounge', speaker: DOORMAN, use: () => this.lounge() });
    for (const [i, { x, y }] of SEATS.entries()) clutter.spot({ id: `fly:seat:${i}`, at: place({ x, y: y + 4 }), radius: 22, prompt: `Close your eyes · ${NAP.minutes} min · +${NAP.energy} energy`, use: () => this.nap() });
    clutter.spot({ id: 'fly:window', at: place({ x: 1470, y: HALL.wall + 14 }), radius: 40, prompt: 'Look at the plane', use: () => this.stare() });
  }

  private shop(title: string, wares: Record<string, Ware>, keeper: Flyer, name: string): void {
    const { world } = this;
    const options = Object.entries(wares).map(([id, { label, minutes, effects, once: single }]) => ({
      id, label: `${label} · ${effects.cash ? rupees(-effects.cash) : 'free'} · ${minutes} min${effects.hp ? ` · +${effects.hp} HP` : ''}`,
      disabled: !affords(world.state, effects) || (!!single && once(world.state, `bought:${id}`)),
    }));
    world.menu({ title, options }, id => {
      const { minutes, effects, line, carry, once: single } = wares[id];
      world.audio.play(effects.cash ? 'cash' : 'switch');
      pass(world, state => {
        const next = applyEffects(advanceMinutes(state, minutes), effects);
        const held = carry ? stow(next, { ...carry, in: 'cabin' }) : next;
        return single ? note(held, `bought:${id}`) : held;
      }, () => world.speak(line, 4200));
    }, { from: { at: keeper, speaker: name } });
  }

  /** Four ways of not getting in. */
  private lounge(): void {
    const { world, doorman } = this;
    const tries: { ask: string; says: Record<string, string> }[] = [
      { ask: 'Which card, sir? Gold, platinum, or the black one?', says: { 'I have a metro card': 'That takes you to the blue line, sir. This is the beige one.', 'I am only looking for somebody': 'So is everybody in there. They look into a phone for it.', 'What does it smell of in there?': 'It smells of quiet, sir. I will describe it to you some time.' } },
      { ask: 'You again, sir. Has your card grown?', says: { 'One grape. I stay outside': 'The grapes are for everybody who does not need them.', 'I know the owner': 'Then you know that he comes in through the other door.', 'Is it warm in there?': 'Twenty-two degrees, sir. All year. They ask for a blanket.' } },
      { ask: 'Sir. My feet hurt too. I have stood here for nine years and never sat in one of those chairs.', says: { 'Then let us both sit out here': 'On duty I may lean, sir. But it was a good offer. The first one.', 'Nine years?': 'Nine in March. My daughter thinks that I own it. I have not said no.', 'What do they do in there?': 'They look at their phones, sir. Like at a bus stop, but beige.' } },
    ];
    const { ask, says: answers } = tries[Math.min(this.tries++, tries.length - 1)];
    world.menu({ title: ask, options: Object.keys(answers).map(label => ({ id: label, label })) }, id => {
      const first = this.tries >= tries.length && !once(world.state, 'lounge');
      perform(world, [says(doorman, DOORMAN)(answers[id]), ...(first ? [{ text: 'He put a grape into my hand when nobody was looking. Cold. The best thing I ate all night.' }] : [])], () => {
        if (first) world.apply(state => note(applyEffects(state, { hp: 2, fun: 8, xp: { charm: 4 } }), 'lounge'));
      });
    }, { from: { at: doorman, speaker: DOORMAN } });
  }

  private nap(): void {
    const { world } = this;
    pass(world, state => applyEffects(advanceMinutes(state, NAP.minutes), { energy: NAP.energy }), () =>
      world.speak('A chair with arms, so that nobody lies down. Somebody lay down. I admire her.', 3200));
  }

  private stare(): void {
    const { world } = this;
    const first = !once(world.state, 'window');
    world.speak(first ? 'There it is. It looks too heavy for that. So did I, at the counter, and they are taking me as well.' : 'A man walks around it with a torch and kicks one tyre. I hope that it is in the manual.', 4600);
    if (first) world.apply(state => note(applyEffects(state, { fun: 6 }), 'window'));
  }

  update(): void {
    const { player } = this.world;
    for (const one of [...this.keepers, this.doorman]) if (Math.abs(one.x - player.x) < 60) one.lookAt(player);
  }

  destroy(): void {
    this.clutter.clear();
    for (const one of [...this.keepers, this.doorman]) one.destroy();
  }
}
