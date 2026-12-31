import type Phaser from 'phaser';
import { DOG, dogs } from '../../art/friends.ts';
import { speedOf } from '../../riding.ts';
import { registerSprite } from '../../textures.ts';
import { inHisWay } from '../bystanders.ts';
import { Trail } from '../social/trail.ts';
import type { Point, World } from '../world.ts';

export type Doing = 'heel' | 'sniff' | 'rest' | 'sack' | 'wait';

/** Pixels a second: at his heel, catching up, and flat out. The scooter does 230. */
const PACE = { trot: 62, run: 112, dash: 178 } as const;
const HEEL = 21;
/** Past this she runs, and past that she runs as she never does for anybody else. */
const [LATE, VERY_LATE] = [44, 110];
/** Longer than this she does not follow a trail. She goes home and is offended there. */
export const LOST = 2600;
/** Seconds without a step of his before she sits, lies down and sleeps. */
const STILL = { sit: 1.4, lie: 8, sleep: 24 } as const;
const BESIDE = 15;
const LEAP = 22;
const JOY = 2.2;
const BARKS = 1.1;

/** One dog. Knows how to follow, how to wait, and how to look as if it had been her idea. */
export class Dog implements Point {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly trail: Trail;
  doing: Doing = 'wait';
  private readonly world: World;
  private readonly aside: Point = { x: 0, y: 0 };
  private left = false;
  private still = 0;
  private clock = 0;
  private walked = 0;
  private joy = 0;
  private barking = 0;
  /** Seconds until the next smell worth reading. */
  private nose = 9;
  private bed: Point | null = null;

  constructor(world: World, at: Point) {
    this.world = world;
    this.trail = new Trail(at);
    for (const key of ['dog-gate', 'dog-his'] as const) registerSprite(world.scene, key, dogs[key]);
    this.sprite = world.scene.add.sprite(at.x, at.y, 'dog-gate', DOG.sit).setOrigin(0.5, 1).setDepth(at.y);
    world.shadow(this.sprite, true);
  }

  get x(): number { return this.trail.x; }
  get y(): number { return this.trail.y; }
  get busy(): boolean { return this.joy > 0 || this.barking > 0; }
  /** Pixels between them, as the crow flies. */
  get far(): number { return Math.hypot(this.x - this.world.player.x, this.y - this.world.player.y); }

  dress(his: boolean): void {
    this.sprite.setTexture(his ? 'dog-his' : 'dog-gate');
  }

  put(at: Point, doing: Doing): void {
    this.trail.jump(at);
    [this.doing, this.still, this.bed] = [doing, 0, null];
  }

  /** Off to the sack, straight across the room. */
  goTo(bed: Point): void {
    [this.doing, this.bed] = ['sack', bed];
  }

  rejoice(): void {
    this.joy = JOY;
    this.still = 0;
  }

  bark(): void {
    if (this.busy) return;
    this.barking = BARKS;
    this.world.audio.cue('bark', { volume: 0.16 });
  }

  update(dt: number): void {
    this.clock += dt;
    this.joy = Math.max(0, this.joy - dt);
    this.barking = Math.max(0, this.barking - dt);
    const moved = this.busy ? null : this.move(dt);
    this.still = moved ? 0 : this.still + dt;
    this.walked = moved ? this.walked + Math.hypot(moved.x, moved.y) : 0;
    this.giveWay(dt);
    this.draw(moved);
  }

  /** The step she took, or null. */
  private move(dt: number): Point | null {
    if (this.doing === 'sack') return this.toBed(dt);
    if (this.doing === 'wait') return null;
    if (this.doing === 'sniff') return this.sniff(dt);
    const { behind } = this.trail;
    this.nose -= dt;
    if (this.nose < 0 && behind < LATE && this.walked > 40 && !this.world.state.riding) return this.startSniffing();
    const pace = behind > VERY_LATE ? PACE.dash : behind > LATE ? PACE.run : PACE.trot;
    // Once she is there she lets him get a little ahead, or she would walk in fits and starts.
    if (behind < HEEL + (this.walked ? 0 : 12)) return null;
    const step = this.trail.advance(Math.min(behind - HEEL, pace * dt));
    return Math.hypot(step.x, step.y) > 0.02 ? step : null;
  }

  private startSniffing(): null {
    this.doing = 'sniff';
    this.nose = 1.6 + Math.random() * 2;
    return null;
  }

  private sniff(dt: number): null {
    this.nose -= dt;
    if (this.nose < 0 || this.trail.behind > VERY_LATE) {
      this.doing = 'heel';
      this.nose = 7 + Math.random() * 14;
    }
    return null;
  }

  private toBed(dt: number): Point | null {
    const { bed, trail } = this;
    if (!bed) return null;
    const [dx, dy] = [bed.x - trail.x, bed.y - trail.y];
    const far = Math.hypot(dx, dy);
    const step = Math.min(far, PACE.trot * dt);
    if (far < 1) return null;
    trail.jump({ x: trail.x + dx / far * step, y: trail.y + dy / far * step });
    return { x: dx / far * step, y: dy / far * step };
  }

  /** Beside the scooter rather than behind it, and never under it. */
  private giveWay(dt: number): void {
    const { world, aside } = this;
    const { vx, vy } = world.motion;
    const speed = speedOf(world.motion) || 1;
    const leap = inHisWay(world, this);
    const wide = leap ? LEAP : world.state.riding && this.doing === 'heel' && this.trail.behind < 90 ? BESIDE : 0;
    const side = leap && (this.x - world.player.x) * vy - (this.y - world.player.y) * vx > 0 ? 1 : -1;
    const goal = { x: vy / speed * wide * side, y: -vx / speed * wide * side };
    const quick = Math.min(1, dt * (leap ? 12 : 4));
    aside.x += (goal.x - aside.x) * quick;
    aside.y += (goal.y - aside.y) * quick;
  }

  private draw(moved: Point | null): void {
    const { sprite, aside, world: { player } } = this;
    if (moved && Math.abs(moved.x) > 0.05) this.left = moved.x < 0;
    else if (!moved && this.far < 90 && Math.abs(player.x - this.x) > 5 && this.still < STILL.sleep) this.left = player.x < this.x;
    const [x, y] = [this.x + aside.x, this.y + aside.y];
    sprite.setPosition(x, y).setDepth(y).setFlipX(this.left).setFrame(this.frame(moved));
  }

  private frame(moved: Point | null): number {
    const beat = (rate: number): number => Math.floor(this.clock * rate) % 2;
    if (this.joy) return beat(7) ? DOG.joy : DOG.wag;
    if (this.barking) return beat(6) ? DOG.bark : DOG.stand;
    if (moved) return DOG.walk + Math.floor(this.walked / 9) % 4;
    if (this.doing === 'sniff') return DOG.sniff + beat(4);
    if (this.still > STILL.sleep || (this.doing === 'sack' && this.still > STILL.lie)) return DOG.sleep + beat(0.6);
    if (this.still > STILL.lie || this.doing === 'sack') return DOG.lie;
    if (this.still > STILL.sit) return this.far < 60 && this.clock % 5 < 1.6 ? DOG.sit + beat(6) : DOG.sit;
    return this.far < 60 ? DOG.happy : DOG.stand;
  }

  destroy(): void {
    this.sprite.destroy();
  }
}
