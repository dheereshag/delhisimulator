import type Phaser from 'phaser';
import { rupees } from '../../format.ts';
import { applyEffects } from '../../life/effects.ts';
import { clearTrap, leftIn, TRAPS, type TrapId } from '../../life/property.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { Hands } from '../gali/hands.ts';
import { Clutter, Standing } from '../garage/props.ts';
import { pass, perform } from '../office/script.ts';
import type { Point, World } from '../world.ts';
import { homeAt } from './interiors.ts';
import { prop } from './kit.ts';
import { dwelling } from './shell.ts';

const LOOKS: Record<TrapId, (world: World, at: Point) => Phaser.GameObjects.Image> = {
  cousin: (world, at) => new Standing(world, 'milkman', 0, at, 0.2).image,
  band: (world, at) => prop(world, 'homes-tuba', at),
  pickle: (world, at) => prop(world, 'homes-jars', at),
};

/** Whatever stands in his new home because of the one line that he did not read. */
export class Leftover {
  private clutter: Clutter | null = null;
  private shown = '';

  constructor(private readonly world: World, private readonly hands: Hands) {}

  update(): void {
    const { x, y } = this.world.player;
    const home = homeAt(x, y);
    const trap = home && leftIn(this.world.state, home);
    const key = trap ? home : '';
    if (key === this.shown) return;
    this.shown = key;
    this.clutter?.clear();
    this.clutter = trap && this.stand(home, trap);
  }

  private stand(home: NonNullable<ReturnType<typeof homeAt>>, trap: TrapId): Clutter {
    const { world } = this;
    const { door } = dwelling(home);
    const at = { x: door.x + 72, y: door.y - 10 };
    const clutter = new Clutter(world);
    const image = clutter.image(LOOKS[trap](world, at));
    if (trap !== 'cousin') world.shadow(image, true);
    clutter.spot({ id: 'homes-leftover', at, radius: 18, prompt: `${TRAPS[trap].prompt}. Why?`, use: () => this.ask(home, trap) });
    return clutter;
  }

  private ask(home: string, trap: TrapId): void {
    const { world, hands } = this;
    const { says, price } = TRAPS[trap];
    const ways: Record<string, () => void> = {
      pay: () => this.clear(home, trap, state => advanceMinutes(state, 5), price),
      carry: () => hands.start({ work: { verb: 'balance', seconds: 5 }, done: () => this.clear(home, trap, state => applyEffects(advanceMinutes(state, 60), { energy: -12, xp: { fitness: 10 } })) }),
      argue: () => hands.start({ work: { verb: 'calls', count: 5 }, done: how => how === 'spoilt' ? this.lose() : this.clear(home, trap, state => applyEffects(advanceMinutes(state, 40), { xp: { charm: 12 } })) }),
    };
    perform(world, says.map(text => ({ text })), () => world.menu({ title: 'It costs me 2 fun every morning, only by standing there.', options: [
      { id: 'pay', label: `Pay for it to be collected · ${rupees(price)} · 5 min`, icon: 'cash', disabled: world.state.balanceInr < price },
      { id: 'carry', label: 'Carry it back to them yourself · 60 min · −12 energy', icon: 'crates' },
      { id: 'argue', label: 'Ring them, and read out what a home is · 40 min', icon: 'study' },
    ] }, id => ways[id](), { cancel: 'Live with it' }));
  }

  private lose(): void {
    this.world.apply(state => advanceMinutes(state, 40));
    this.world.speak('I lost the thread, and then the argument. They have asked me to dust it.', 4200);
  }

  private clear(home: string, trap: TrapId, change: (state: SimState) => SimState, cost = 0): void {
    const { world } = this;
    pass(world, state => clearTrap(change(state), home, cost), () => {
      world.audio.cue('quest');
      world.speak(TRAPS[trap].gone, 4600);
    });
  }
}
