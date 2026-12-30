import type Phaser from 'phaser';
import { local, place, route } from '../../art/gali/plan.ts';
import type { Point, World } from '../world.ts';

/** Everybody and everything that moves in the lane, in one texture. */
export const LANE_ATLAS = 'lane-life';

export type Facing = 'down' | 'up' | 'left' | 'right';
const ROW: Record<Facing, number> = { down: 0, up: 3, left: 6, right: 9 };
/** Pixels per step, and which picture each step shows. */
const STEP = 9;
const GAIT = [0, 1, 0, 2];
const PERSONAL_SPACE = 13;

export const facingOf = (dx: number, dy: number): Facing => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';

/** A neighbour, an animal or a thing with legs. Positions given to it are on the plan; `at` is on the map. */
export class Actor {
  readonly image: Phaser.GameObjects.Image;
  facing: Facing = 'down';
  /** The picture shown while standing, when it is not simply standing. */
  pose: number | null = null;
  /** Animals are drawn from the side only. */
  private readonly beast: boolean;
  private readonly world: World;
  private path: Point[] = [];
  private speed = 0;
  private walked = 0;
  private held = 0;
  private then: (() => void) | null = null;

  constructor(world: World, readonly who: string, at: Point, { beast = false, facing = 'down' as Facing, pose = null as number | null } = {}) {
    const { x, y } = place(at);
    this.world = world;
    this.beast = beast;
    this.facing = facing;
    this.pose = pose;
    this.image = world.scene.add.image(x, y, LANE_ATLAS, who + ':0').setOrigin(0.5, 1).setDepth(y);
    world.shadow(this.image, true);
    this.draw();
  }

  get at(): Point { return this.image; }
  get here(): Point { return local(this.image); }
  get walking(): boolean { return this.path.length > 0; }
  get visible(): boolean { return this.image.visible; }

  show(visible: boolean): this {
    this.image.setVisible(visible);
    return this;
  }

  put(at: Point): this {
    const { x, y } = place(at);
    this.path = [];
    this.image.setPosition(x, y).setDepth(y);
    return this;
  }

  stand(pose: number | null, facing = this.facing): this {
    [this.pose, this.facing] = [pose, facing];
    this.draw();
    return this;
  }

  /** Walks there by the middle of the lane, or straight when it is only a few steps. */
  go(to: Point, speed = 42, then: (() => void) | null = null): this {
    const straight = Math.hypot(to.x - this.here.x, to.y - this.here.y) < 40;
    this.path = (straight ? [to] : route(this.here, to)).map(place);
    [this.speed, this.then] = [speed, then];
    return this;
  }

  lookAt({ x, y }: Point): void {
    if (this.walking) return;
    this.facing = facingOf(x - this.image.x, y - this.image.y);
    this.draw();
  }

  /** People wait a moment for him, and then remember whose lane it is. */
  private blocked(dt: number, dx: number, dy: number): boolean {
    const { x, y } = this.world.player;
    const ahead = (x - this.image.x) * dx + (y - this.image.y) * dy > 0;
    if (!ahead || Math.hypot(x - this.image.x, y - this.image.y) > PERSONAL_SPACE) {
      this.held = 0;
      return false;
    }
    this.held += dt;
    return this.held < 1.2;
  }

  update(dt: number): void {
    const [next] = this.path;
    if (!next) return;
    const [dx, dy] = [next.x - this.image.x, next.y - this.image.y];
    const left = Math.hypot(dx, dy);
    if (left > 0.5 && this.blocked(dt, dx, dy)) return this.draw(true);
    const step = this.speed * dt;
    if (left <= step) return this.arrive(next);
    this.walked += step;
    this.facing = facingOf(dx, dy);
    this.image.setPosition(this.image.x + dx / left * step, this.image.y + dy / left * step).setDepth(this.image.y);
    this.draw();
  }

  private arrive({ x, y }: Point): void {
    this.image.setPosition(x, y).setDepth(y);
    this.path.shift();
    if (this.path.length) return;
    this.draw();
    const { then } = this;
    this.then = null;
    then?.();
  }

  private draw(waiting = false): void {
    const moving = this.walking && !waiting;
    const frame = this.beast ? (moving ? Math.floor(this.walked / STEP) % 2 : this.pose ?? 0) : moving || this.pose === null ? ROW[this.facing] + (moving ? GAIT[Math.floor(this.walked / STEP) % 4] : 0) : this.pose;
    const name = `${this.who}:${frame}`;
    if (this.image.frame.name !== name) this.image.setFrame(name).setOrigin(0.5, 1);
    if (this.beast) this.image.setFlipX(this.facing === 'left' || (this.facing !== 'right' && this.image.flipX));
  }

  destroy(): void {
    this.image.destroy();
  }
}
