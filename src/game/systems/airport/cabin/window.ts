import { companionOf } from '../../../life/abroad/company.ts';
import { nameOf } from '../../../life/dating/people.ts';
import { applyEffects } from '../../../life/effects.ts';
import { note, once } from '../../../life/flights/state.ts';
import { Timing } from '../timing.ts';
import type { Aboard, Beat } from './beat.ts';
import { herSeat } from './company.ts';

/** Whoever has the window: the woman he flies with, or Miss Lata, who always has it. */
function atTheWindow({ world, column }: Aboard): { name: string; opens: string; ouch: string } {
  const who = companionOf(world.state);
  if (who && herSeat(column) === 'A') return { name: nameOf(who), opens: `I lean across ${nameOf(who)}, who has stopped breathing so that the camera does not shake. Between two clouds. Now.`, ouch: 'That was my ear. The other one is free.' };
  return { name: 'Miss Lata, 14A', opens: 'I lean across 14A the way you lean across a stove. Between two clouds. Now.', ouch: 'That was my ear.' };
}

/** A telephone, two heads, and mountains that do not stop for a photograph. */
export class WindowView implements Beat {
  private readonly timing: Timing;

  constructor(private readonly aboard: Aboard, private readonly done: () => void) {
    const { world, column } = aboard;
    const own = column === 'A';
    world.speak(own ? 'There they are. Between two wisps of cloud, for a moment. Now.' : atTheWindow(aboard).opens, 3000);
    const width = own ? 0.14 : 0.08;
    this.timing = new Timing(world, { good: [0.62 - width, 0.62 + width], pace: 1.15, passes: 5 }, world.player, hit => this.shot(hit));
  }

  private shot(hit: number): void {
    const { world, column, share } = this.aboard;
    world.occupy(true);
    const what = share < 0.3 ? 'fields' : share < 0.62 ? 'mountains' : 'the sea';
    world.audio.cue('shutter');
    world.scene.cameras.main.flash(120, 255, 255, 255);
    world.apply(state => {
      const next = applyEffects(state, hit ? { fun: 6 + Math.round(hit * 6) } : { fun: 2 });
      return hit > 0.7 && !once(next, `photo:${what}`) ? note(applyEffects(next, { xp: { smarts: 3 } }), `photo:${what}`) : next;
    });
    if (column !== 'A' && !hit) this.apologise();
    else world.speak(hit > 0.7 ? `Sharp, straight, and ${what} in it from edge to edge. I will bore people with this for years.` : hit ? `${what[0].toUpperCase() + what.slice(1)}, a wing, and a little of my own thumb. It is all in there.` : 'A photograph of a cloud. In the middle of the cloud there is another cloud.', 3800);
    world.scene.time.delayedCall(3000, this.done);
  }

  private apologise(): void {
    const { world } = this.aboard;
    const { name, ouch } = atTheWindow(this.aboard);
    world.shout(ouch, { x: world.player.x - 22, y: world.player.y }, name, 2400);
  }

  update(dt: number): void {
    this.timing.update(dt);
  }

  destroy(): void {
    this.timing.destroy();
  }
}
