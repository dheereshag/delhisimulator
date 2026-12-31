import type Phaser from 'phaser';
import { route } from '../../art/country/paths.ts';
import { local, place } from '../../art/country/plan.ts';
import { facingOf, type Facing } from '../gali/actor.ts';
import type { Point, World } from '../world.ts';
import { FOLK } from './painter.ts';

const ROW: Record<Facing, number> = { down: 0, up: 3, left: 6, right: 9 };
const GAIT = [0, 1, 0, 2];
/** Pixels to a step. */
const STEP = 9;
const PERSONAL_SPACE = 13;
const PATIENCE = 1.2;

interface Options { beast?: boolean; pose?: number | null; facing?: Facing }

/** Somebody, or some animal, out in the country. Told places on the plan; `at` is on the map. */
export class Figure {
  readonly image: Phaser.GameObjects.Image;
  pose: number | null;
  facing: Facing;
  private readonly beast: boolean;
  private path: Point[] = [];
  private speed = 0;
  private walked = 0;
  private held = 0;
  private then: (() => void) | null = null;

  constructor(private readonly world: World, readonly who: string, at: Point, { beast = false, pose = null, facing = 'down' }: Options = {}) {
    const { x, y } = place(at);
    [this.beast, this.pose, this.facing] = [beast, pose, facing];
    this.image = world.scene.add.image(x, y, FOLK, who + ':0').setOrigin(0.5, 1).setDepth(y);
    world.shadow(this.image, true);
    this.draw(false);
  }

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

  stand(pose: number | null, facing: Facing = this.facing): this {
    [this.pose, this.facing] = [pose, facing];
    this.draw(false);
    return this;
  }

  /** By the paths, or in a straight line for those who do not care for paths. */
  go(to: Point, speed = 40, then: (() => void) | null = null, straight = this.beast): this {
    this.path = (straight ? [to] : route(this.here, to)).map(place);
    [this.speed, this.then] = [speed, then];
    return this;
  }

  stop(): this {
    this.path = [];
    this.draw(false);
    return this;
  }

  lookAt({ x, y }: Point): void {
    if (this.walking || this.pose !== null) return;
    this.facing = facingOf(x - this.image.x, y - this.image.y);
    this.draw(false);
  }

  /** Everybody waits a moment for him, and then remembers whose village it is. */
  private blocked(dt: number, dx: number, dy: number): boolean {
    const { x, y } = this.world.player;
    const [px, py] = [x - this.image.x, y - this.image.y];
    if (px * dx + py * dy <= 0 || Math.hypot(px, py) > PERSONAL_SPACE) {
      this.held = 0;
      return false;
    }
    this.held += dt;
    return this.held < PATIENCE;
  }

  update(dt: number): void {
    const [next] = this.path;
    if (!next) return;
    const [dx, dy] = [next.x - this.image.x, next.y - this.image.y];
    const left = Math.hypot(dx, dy);
    if (left > 0.5 && this.blocked(dt, dx, dy)) return this.draw(false);
    const step = this.speed * dt;
    if (left <= step) return this.arrive(next);
    this.walked += step;
    this.facing = facingOf(dx, dy);
    this.image.setPosition(this.image.x + dx / left * step, this.image.y + dy / left * step).setDepth(this.image.y);
    this.draw(true);
  }

  private arrive({ x, y }: Point): void {
    this.image.setPosition(x, y).setDepth(y);
    this.path.shift();
    if (this.path.length) return;
    this.draw(false);
    const { then } = this;
    this.then = null;
    then?.();
  }

  private frame(moving: boolean): number {
    const beat = Math.floor(this.walked / STEP);
    if (this.beast) return moving ? beat % 2 : this.pose ?? 2;
    if (!moving && !this.walking && this.pose !== null) return this.pose;
    return ROW[this.facing] + (moving ? GAIT[beat % 4] : 0);
  }

  private draw(moving: boolean): void {
    const name = `${this.who}:${this.frame(moving)}`;
    if (this.image.frame.name !== name) this.image.setFrame(name).setOrigin(0.5, 1);
    if (this.beast) this.image.setFlipX(this.facing === 'left' || (this.facing !== 'right' && this.image.flipX));
  }

  destroy(): void { this.image.destroy(); }
}
