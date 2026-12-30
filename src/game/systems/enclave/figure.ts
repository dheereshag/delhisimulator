import type Phaser from 'phaser';
import { local, place } from '../../art/enclave/plan.ts';
import type { Point, World } from '../world.ts';

/** People, dogs, a horse and everything they stand next to, in one texture. */
export const ENCLAVE_ATLAS = 'enclave-life';

export type Facing = 'down' | 'up' | 'left' | 'right';
const ROW: Record<Facing, number> = { down: 0, up: 3, left: 6, right: 9 };
const GAIT = [0, 1, 0, 2];
/** Pixels to a step. */
const STEP = 9;
const MANNERS = 14;

export const facingOf = (dx: number, dy: number): Facing => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';

/** Somebody. Positions go in and out in map coordinates. */
export class Figure {
  readonly image: Phaser.GameObjects.Image;
  facing: Facing = 'down';
  pose: number | null = null;
  private path: Point[] = [];
  private speed = 0;
  private walked = 0;
  private then: (() => void) | null = null;

  /** `beast` is drawn from the side only, facing right. */
  constructor(private readonly world: World, readonly who: string, at: Point, private readonly beast = false) {
    this.image = world.scene.add.image(at.x, at.y, ENCLAVE_ATLAS, who + ':0').setOrigin(0.5, 1).setDepth(at.y);
    world.shadow(this.image, true);
  }

  get at(): Phaser.GameObjects.Image { return this.image; }
  get here(): Point { return local(this.image); }
  get walking(): boolean { return this.path.length > 0; }

  show(visible: boolean): this {
    this.image.setVisible(visible);
    return this;
  }

  put({ x, y }: Point): this {
    this.path = [];
    this.image.setPosition(x, y).setDepth(y);
    return this;
  }

  stand(pose: number | null, facing: Facing = this.facing): this {
    [this.pose, this.facing] = [pose, facing];
    this.draw(false);
    return this;
  }

  lookAt({ x, y }: Point): void {
    if (this.walking || this.pose !== null) return;
    this.stand(null, facingOf(x - this.image.x, y - this.image.y));
  }

  /** Straight from point to point, measured on the plan. */
  go(path: readonly Point[], speed: number, then: (() => void) | null = null): this {
    [this.path, this.speed, this.then] = [path.map(place), speed, then];
    return this;
  }

  private waits(dx: number, dy: number): boolean {
    const { x, y } = this.world.player;
    const [px, py] = [x - this.image.x, y - this.image.y];
    return px * dx + py * dy > 0 && Math.hypot(px, py) < MANNERS;
  }

  update(dt: number): void {
    const [next] = this.path;
    if (!next) return;
    const [dx, dy] = [next.x - this.image.x, next.y - this.image.y];
    const left = Math.hypot(dx, dy);
    if (this.waits(dx, dy)) return this.draw(false);
    const step = this.speed * dt;
    this.walked += step;
    if (left > step) {
      this.facing = facingOf(dx, dy);
      this.image.setPosition(this.image.x + dx / left * step, this.image.y + dy / left * step).setDepth(this.image.y);
      return this.draw(true);
    }
    this.image.setPosition(next.x, next.y);
    this.path.shift();
    if (this.path.length) return;
    this.draw(false);
    const { then } = this;
    this.then = null;
    then?.();
  }

  private draw(moving: boolean): void {
    const beat = Math.floor(this.walked / STEP);
    const frame = this.beast ? (moving ? beat % 2 + (this.who === 'horse' ? 1 : 0) : this.pose ?? 0) : this.pose !== null && !moving ? this.pose : ROW[this.facing] + (moving ? GAIT[beat % 4] : 0);
    const name = `${this.who}:${frame}`;
    if (this.image.frame.name !== name) this.image.setFrame(name).setOrigin(0.5, 1);
    if (this.beast && (this.facing === 'left' || this.facing === 'right')) this.image.setFlipX(this.facing === 'left');
  }

  destroy(): void {
    this.image.destroy();
  }
}
