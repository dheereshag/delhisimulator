import type { Job } from '../../life/gig.ts';
import { DISHES } from '../../life/gig/goods.ts';
import { knock, type Knock } from '../../life/gig/orders.ts';
import { stat } from '../../life/stats.ts';
import type { World } from '../world.ts';
import type { Chatter } from './chatter.ts';

/** Seconds before the same kind of knock counts again. */
const REST: Record<Knock, number> = { jolt: 0.25, skid: 0.8, crash: 0.9, near: 2, red: 1 };
/** Percent lost at once that gets a word out of Aman. */
const OUCH = 7;

/** What the road does to the food, and to whoever sits behind him. */
export class Bumps {
  private readonly world: World;
  private readonly chatter: Chatter;
  private readonly resting: Partial<Record<Knock, number>> = {};
  private redLights: number;

  constructor(world: World, chatter: Chatter) {
    this.world = world;
    this.chatter = chatter;
    this.redLights = stat(world.state, 'redLights');
    world.scene.events.on('ride:jolt', this.onJolt, this).on('ride:skid', this.onSkid, this)
      .on('ride:crash', this.onCrash, this).on('ride:near', this.onNear, this);
  }

  destroy(): void {
    this.world.scene.events.off('ride:jolt', this.onJolt, this).off('ride:skid', this.onSkid, this)
      .off('ride:crash', this.onCrash, this).off('ride:near', this.onNear, this);
  }

  /** The scene counts red lights; here somebody on the back seat has an opinion about them. */
  update(dt: number): void {
    for (const kind of Object.keys(this.resting) as Knock[]) this.resting[kind]! -= dt;
    const count = stat(this.world.state, 'redLights');
    if (count > this.redLights) this.shake('red', 1);
    this.redLights = count;
  }

  private onJolt(strength = 0.5): void { this.shake('jolt', strength); }
  private onSkid(strength = 0.5): void { this.shake('skid', strength); }
  private onCrash(strength = 0.7): void { this.shake('crash', strength); }
  private onNear(): void { this.shake('near', 1); }

  private shake(kind: Knock, force: number): void {
    const { world, resting } = this;
    if ((resting[kind] ?? 0) > 0) return;
    const strength = Math.max(0, Math.min(1, force));
    const before = world.state.life.gig.bag;
    if (knock(world.state, kind, strength) === world.state) return;
    resting[kind] = REST[kind];
    world.apply(state => knock(state, kind, strength));
    const { bag } = world.state.life.gig;
    const lost = Math.max(0, ...bag.map((job, i) => job.damage - (before[i]?.damage ?? job.damage)));
    if (lost >= 1) world.float(`−${Math.round(lost)}%`, 'bad');
    this.chatter.startle(kind === 'red' || kind === 'jolt' ? kind : 'scare');
    if (lost >= OUCH) this.wince(bag.find(({ kind: cargo, stage }) => cargo !== 'ride' && stage === 'carry'));
  }

  /** Aman mourns the food when it takes a proper knock. */
  private wince(job: Job | undefined): void {
    if (!job) return;
    const { ouch } = DISHES[job.dish!];
    this.world.audio.cue(job.dish === 'soup' || job.dish === 'goldfish' ? 'splash' : 'crunch', { volume: 0.1 });
    this.world.speak(ouch[Math.floor(Math.random() * ouch.length)], 2600);
  }
}
