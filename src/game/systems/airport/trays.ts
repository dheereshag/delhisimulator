import { ARCH, BELT, place } from '../../art/airport/plan.ts';
import { through } from '../../life/flights/hall.ts';
import { itemOf, mayCheck, without } from '../../life/flights/packing.ts';
import { flightsOf } from '../../life/flights/state.ts';
import { advanceMinutes } from '../../simulation.ts';
import { Clutter } from '../garage/props.ts';
import { perform, type Line } from '../office/script.ts';
import type { World } from '../world.ts';
import { Flyer, prop, says, type Stage } from './people.ts';

const GLOVES = 'A man with gloves';
const MADAM = 'Inspector Meena';

/** What she says about things that would rather have stayed at home. */
const TAKEN: Record<string, string> = {
  pickle: 'It is a liquid, sir. I am sorry. I am also from a family with a mango tree.',
  sparklers: 'Fireworks. In your bag. To an aeroplane. Who packed this? … A child. It is always a child.',
  wash: 'Hair oil, two hundred. A hundred is allowed. No, you may not drink it.',
  bat: 'You can bat outside, sir.',
};

/** Everything he owns in a grey tray, and himself in his socks. */
export class TraysRoom implements Stage {
  private readonly clutter: Clutter;
  private readonly gloves: Flyer;
  private readonly madam: Flyer;
  private readonly passing: Flyer[];
  private clock = 0;
  private signal = 'arch';

  constructor(private readonly world: World) {
    this.clutter = new Clutter(world);
    const belt = place({ x: BELT.x + BELT.w / 2, y: BELT.y + 14 });
    this.clutter.image(prop(world, 'xray', belt));
    this.clutter.wall(belt.x - 53, belt.y - 16, 106, 16);
    this.gloves = new Flyer(world, 'gloves', { x: belt.x + 4, y: belt.y - 14 });
    this.madam = new Flyer(world, 'madam', place({ x: ARCH.x + 28, y: ARCH.y - 16 })).face('left');
    this.passing = [0, 1].map(i => new Flyer(world, `crowd${(world.state.day + i * 4) % 16}`, place({ x: 990 + i * 4, y: 262 + i * 14 })));
    this.arch('arch');
    this.clutter.spot({ id: 'fly:trays', at: place({ x: BELT.x + 12, y: BELT.y + 26 }), radius: 24, prompt: () => this.done ? null : 'Everything into a tray', speaker: GLOVES, use: () => this.begin() });
    this.clutter.spot({ id: 'fly:madam', at: this.madam, radius: 18, prompt: () => this.done ? null : 'The metal arch', speaker: MADAM, use: () => world.shout('First the bag, then you. In that order it hurts less.', this.madam, MADAM) });
  }

  private frame: ReturnType<typeof prop> | null = null;
  private arch(look: string): void {
    if (this.signal === look && this.frame) return;
    this.signal = look;
    if (!this.frame) this.frame = this.clutter.image(prop(this.world, look, place(ARCH)));
    this.frame.setFrame(look + ':0');
  }

  private get done(): boolean {
    return flightsOf(this.world.state).step !== 'trays';
  }

  private begin(): void {
    const { world } = this;
    const { packed } = flightsOf(world.state);
    const things = packed.filter(({ bag }) => bag === 'cabin').map(({ id }) => id);
    const worn = packed.filter(({ bag }) => bag === 'worn').map(({ id }) => id);
    world.play('tray', { things, worn, hurry: !mayCheck(world.state) }, ({ score, extra }) => this.after(score, extra!));
  }

  /** `extra` has minutes, and one entry for everything that stayed behind. */
  private after(calm: number, { minutes, ...rest }: Record<string, number>): void {
    const { world } = this;
    const gone = Object.keys(rest).filter(name => name.startsWith('gone:')).map(name => name.slice(5));
    const say = says(this.madam, MADAM);
    const lines: Line[] = gone.filter(id => TAKEN[id]).slice(0, 2).map(id => say(TAKEN[id]));
    world.apply(state => through(advanceMinutes(without(state, gone.filter(id => itemOf(id))), minutes), 'trays'));
    this.arch('arch-go');
    world.audio.cue('metro-chime', { volume: 0.05 });
    perform(world, [...lines, calm >= 80 ? say('You have done this before. Go, go.') : say('Belt. Shoes. Dignity. Tray number four. Next!')], () => {});
  }

  update(dt: number): void {
    this.clock += dt;
    if (!this.done) this.arch(this.clock % 7 < 0.5 ? 'arch-no' : this.clock % 7 < 3 ? 'arch-go' : 'arch');
    for (const one of this.passing) one.update(dt);
  }

  destroy(): void {
    this.clutter.clear();
    for (const one of [this.gloves, this.madam, ...this.passing]) one.destroy();
  }
}
