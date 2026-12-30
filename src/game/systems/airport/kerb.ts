import type Phaser from 'phaser';
import { place, ROOMS } from '../../art/airport/plan.ts';
import { applyEffects } from '../../life/effects.ts';
import { atTheDoor } from '../../life/flights/questions.ts';
import { through } from '../../life/flights/hall.ts';
import { at, note, once, paidFor } from '../../life/flights/state.ts';
import { advanceMinutes } from '../../simulation.ts';
import { perform } from '../office/script.ts';
import { Clutter } from '../garage/props.ts';
import type { World } from '../world.ts';
import { Curbside } from './curbside.ts';
import { Flyer, prop, says, type Stage } from './people.ts';
import { Asking } from './questions.ts';

const DOORMAN = 'The constable at the door';
const HELPER = 'A man with a vest';
const FAST = 500;

/** The road, the pavement, a pile of trolleys, and one door for four hundred people. */
export class Kerb implements Stage {
  private readonly clutter: Clutter;
  private readonly constable: Flyer;
  private readonly helper: Flyer;
  private readonly families: Flyer[];
  private readonly cars: Curbside;
  private asking: Asking | null = null;

  constructor(private readonly world: World, private readonly takeTrolley: () => void) {
    this.clutter = new Clutter(world);
    this.cars = new Curbside(world, { lane: 74, from: 0, to: 420, door: ROOMS.kerb.to, first: 214 });
    this.constable = new Flyer(world, 'constable', place({ x: 204, y: 182 })).face('left');
    this.helper = new Flyer(world, 'helper', place({ x: 150, y: 172 })).face('left');
    this.families = [['crowd0', 126, 262], ['crowd12', 141, 264], ['crowd5', 134, 272], ['crowd7', 176, 258]].map(([look, x, y]) => new Flyer(world, look as 'crowd0', place({ x: Number(x), y: Number(y) })));
    this.spots();
  }

  private spots(): void {
    const { world, clutter } = this;
    if (paidFor(world.state, 'bag')) {
      const pile = [0, 1, 2].map((i): Phaser.GameObjects.Image => clutter.image(prop(world, 'trolley', place({ x: 182 + i * 7, y: 270 }))));
      const spot = clutter.spot({ id: 'fly:trolley', at: place({ x: 176, y: 272 }), radius: 20, prompt: 'Trolley · free · pulls to one side', use: () => {
        pile.pop()?.setVisible(false);
        world.removeSpot(spot);
        this.takeTrolley();
      } });
    }
    clutter.spot({ id: 'fly:door', at: place({ x: 200, y: 200 }), radius: 22, prompt: () => at(world.state, 'kerb') ? 'Into the airport' : null, speaker: DOORMAN, use: () => this.knock() });
    clutter.spot({ id: 'fly:helper', at: this.helper, radius: 17, prompt: () => once(world.state, this.key) ? null : 'A man who knows a faster way', speaker: HELPER, use: () => this.offer() });
    clutter.spot({ id: 'fly:family', at: place({ x: 134, y: 274 }), radius: 16, prompt: 'A family saying goodbye', use: () => this.goodbye() });
  }

  private knock(): void {
    const { world, constable } = this;
    if (once(world.state, this.key)) return this.pass();
    this.asking = new Asking(world, { at: constable, name: DOORMAN }, [atTheDoor(world.state)], 6, wrong => {
      this.asking = null;
      if (wrong) world.apply(state => advanceMinutes(state, 3 * wrong));
      this.pass();
    });
  }

  /** The man with the vest has a word with the man with the moustache, on this day. */
  private get key(): string {
    return `door:${this.world.state.day}`;
  }

  private pass(): void {
    this.world.audio.cue('tick');
    this.world.shout('Inside. Only the one who flies. The rest cry here.', this.constable, DOORMAN, 2800);
    this.world.apply(state => through(state, 'kerb'));
  }

  private offer(): void {
    const { world, helper } = this;
    world.menu({
      title: 'Fast entry, sir. Special line. For you five hundred.',
      options: [
        { id: 'pay', label: `Take the special line · ₹${FAST}`, icon: 'cash', disabled: world.state.balanceInr < FAST },
        { id: 'badge', label: 'Which company are you from?', icon: 'papers-eye' },
        { id: 'queue', label: 'I have a door over there', icon: 'walk' },
      ],
    }, id => id === 'pay' ? this.special() : id === 'badge' ? this.badge() : world.shout('As you like. It is the same door, but slower.', helper, HELPER), { from: { at: helper, speaker: HELPER } });
  }

  private special(): void {
    const { world, helper } = this;
    world.audio.play('cash');
    world.apply(state => note(applyEffects(state, { cash: -FAST }), this.key));
    helper.go([place({ x: 190, y: 196 })], () => perform(world, [
      says(helper, HELPER)('This one is with me.'), says(this.constable, DOORMAN)('Everybody is with you.'),
      { text: 'It was the same door. I have paid five hundred for company.' },
    ], () => helper.go([place({ x: 150, y: 172 })])));
  }

  private badge(): void {
    const { world, helper } = this;
    perform(world, [says(helper, HELPER)('From the… general company.'), says(this.constable, DOORMAN)('Again you? Go home. Your mother thinks you are a pilot.')], () => {
      world.apply(state => note(applyEffects(state, { xp: { charm: 4 }, fun: 3 }), this.key));
      helper.go([place({ x: 120, y: 190 }), place({ x: 112, y: 292 })]);
    });
  }

  private goodbye(): void {
    const { world, families } = this;
    const [mother, , , girl] = families;
    if (once(world.state, 'goodbye')) return world.speak('They have started again from the beginning. He is only going to Pune.');
    perform(world, [
      says(mother, 'A mother')('Did you eat? Eat again.'), says(girl, 'Her daughter')('Mummy, it is a two hour flight.'), says(mother, 'A mother')('And then what? Then you are there, and I am here.'),
      { text: 'Mum had said the same on the phone. I had told her not to come. I looked for her anyway.' },
    ], () => world.apply(state => note(applyEffects(state, { fun: 4 }), 'goodbye')));
  }

  update(dt: number): void {
    this.asking?.update(dt);
    this.cars.update(dt);
    for (const one of [this.constable, this.helper]) one.update(dt);
    const { player } = this.world;
    if (player.x > place({ x: ROOMS.kerb.from, y: 0 }).x + 90) this.constable.lookAt(player);
  }

  destroy(): void {
    this.asking?.destroy();
    this.cars.destroy();
    this.clutter.clear();
    for (const one of [this.constable, this.helper, ...this.families]) one.destroy();
  }
}
