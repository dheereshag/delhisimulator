import { ACTS, type Act, type ActId, type Pose } from '../../city/acts.ts';
import { playing, SCENES, type Scene } from '../../city/cast.ts';
import { inHisWay } from '../bystanders.ts';
import type { Point } from '../world.ts';
import { Chatter } from './chatter.ts';
import type { Figure } from './figure.ts';
import { between, pick, type Life, type Street } from './street.ts';

const NEAR = 120;
const EARSHOT = 120;
/** They turn up one after another, this many seconds apart. */
const NEXT_ONE = 0.4;
const SETTLED = 60;
const LEAP = 24;
const SEATED = new Set<ActId>(['sit', 'stool', 'platform', 'swing', 'seesaw', 'ride', 'slide']);

interface Stage {
  scene: Scene;
  at: Point;
  figures: Figure[];
  /** How far each of them has jumped out of the way. */
  aside: Point[];
  callIn: number;
  /** Seconds since the first of them came. */
  since: number;
  /** He was close enough to notice a change during the last frame. */
  watched: boolean;
}

/** People with something to do in one place: eating, playing, sweeping, wrestling, losing at cards. */
export class Scenes implements Life {
  private readonly street: Street;
  private readonly stages: Stage[];
  private readonly chatter: Chatter;

  constructor(street: Street) {
    this.street = street;
    this.chatter = new Chatter(street.world.scene);
    this.stages = SCENES.map(scene => ({
      scene, figures: [], aside: scene.cast.map(() => ({ x: 0, y: 0 })), callIn: between(2, 7), since: SETTLED, watched: false,
      at: { x: scene.cast.reduce((sum, [, x]) => sum + x, 0) / scene.cast.length, y: scene.cast[0][2] },
    }));
  }

  update(dt: number): void {
    const { street } = this;
    const { day } = street.world.state;
    this.chatter.update(dt);
    for (const stage of this.stages) {
      const near = street.inView(stage.at, NEAR);
      if (near && playing(stage.scene, day, street.hour, street.sky.rain)) this.play(stage, dt);
      else if (stage.figures.length) this.breakUp(stage, near && !street.moved);
      stage.watched = near;
    }
  }

  private play(stage: Stage, dt: number): void {
    if (!stage.figures.length) {
      stage.figures = this.street.wardrobe.take(stage.scene.cast.length);
      stage.since = stage.watched && !this.street.moved ? 0 : SETTLED;
    }
    stage.since += dt;
    if (this.street.riding || stage.aside.some(({ x, y }) => Math.abs(x) + Math.abs(y) > 0.5)) this.dodge(stage, dt);
    this.perform(stage);
    this.call(stage, dt);
  }

  /** Nobody vanishes in front of him: when the hour or the rain ends it, everybody walks off. */
  private breakUp({ scene, figures }: Stage, watched: boolean): void {
    const { leaving, now, wardrobe } = this.street;
    wardrobe.give(figures);
    if (!watched) return;
    for (const [i, [who, x, y, id]] of scene.cast.entries()) {
      const { dx = 0, dy = 0 }: Pose = ACTS[id](now, i);
      leaving.push({ who, x: x + dx, y: y + dy });
    }
  }

  /** Whoever is on his feet leaps aside for a scooter, and strolls back afterwards. */
  private dodge({ scene, aside }: Stage, dt: number): void {
    const { world } = this.street;
    const { player, motion: { vx, vy } } = world;
    const speed = Math.hypot(vx, vy) || 1;
    for (const [i, [, x, y, id]] of scene.cast.entries()) {
      const leap = !SEATED.has(id) && inHisWay(world, { x, y });
      const side = (x - player.x) * -vy + (y - player.y) * vx > 0 ? LEAP : -LEAP;
      const goal = leap ? { x: -vy / speed * side, y: vx / speed * side } : { x: 0, y: 0 };
      const quick = Math.min(1, dt * (leap ? 12 : 2));
      aside[i].x += (goal.x - aside[i].x) * quick;
      aside[i].y += (goal.y - aside[i].y) * quick;
    }
  }

  private perform({ scene, figures, aside, since }: Stage): void {
    for (const [i, [who, x, y, id]] of scene.cast.entries()) {
      const act: Act = ACTS[id];
      const { frame, dx = 0, dy = 0, lift = 0, carry } = act(this.street.now, i);
      const alpha = Math.max(0, Math.min(1, (since - i * NEXT_ONE) * 2));
      figures[i].show({ frame: `${who}:${frame}`, x: x + dx + aside[i].x, y: y + dy + aside[i].y, lift, carry, alpha, shade: lift > 4 && id !== 'slide' ? 0 : 17 });
    }
  }

  /** Overheard, if he is close enough. */
  private call(stage: Stage, dt: number): void {
    const { calls } = stage.scene;
    if (!calls || (stage.callIn -= dt) > 0) return;
    stage.callIn = between(6, 13);
    const speaker = stage.figures[0].body;
    if (this.street.toPlayer(speaker) < EARSHOT) this.chatter.say(pick(calls), speaker);
  }
}
