import { CONTENT, findQuiet, quietNow, type Land } from '../../life/abroad.ts';
import type { Quiet } from '../../life/abroad/content.ts';
import type { Picture } from '../trips/picture.ts';
import type { World } from '../world.ts';

const MOVES = 1.5;

/** Some things only come to people who do nothing. */
export class Still {
  private waited = 0;
  private last = { x: 0, y: 0 };

  constructor(private readonly world: World, private readonly picture: Picture, private readonly land: Land) {}

  update(dt: number): void {
    const { world, last } = this;
    const { x, y } = world.player;
    if (!world.free || Math.hypot(x - last.x, y - last.y) > MOVES) this.waited = 0;
    this.last = { x, y };
    const here = this.here;
    if (!here) this.waited = 0;
    else if ((this.waited += dt) >= here.seconds) this.found(here);
  }

  private get here(): Quiet | undefined {
    const { player: { x, y }, state } = this.world;
    return CONTENT[this.land].quiet.find((one) => {
      const at = this.picture.onMap({ x: one.at[0], y: one.at[1] });
      return Math.hypot(x - at.x, (y - at.y) * 1.4) < one.radius && quietNow(state, this.land, one);
    });
  }

  private found(one: Quiet): void {
    const { world } = this;
    this.waited = 0;
    world.apply(state => findQuiet(state, one));
    if (one.cue) world.audio.cue(one.cue as Parameters<World['audio']['cue']>[0], { volume: 0.12 });
    world.toast(one.title, { icon: 'stars', tone: 'gold', text: 'Something that is not in the guide.' });
    world.speak(one.text, 2200 + one.text.length * 48);
  }
}
