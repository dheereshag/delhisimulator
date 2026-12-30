import type Phaser from 'phaser';
import { person, type Look } from '../../art/people.ts';
import { registerSprite } from '../../textures.ts';
import type { Point, World } from '../world.ts';

const ROW = { down: 0, up: 3, left: 6, right: 9 } as const;
type Facing = keyof typeof ROW;
const GAIT = [0, 1, 0, 2] as const;
const STEP = 9;

export const facingOf = (dx: number, dy: number): Facing => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';

/** Somebody who works somewhere: sits and types, stands and waits, or walks over. */
export class Staff {
  readonly image: Phaser.GameObjects.Image;
  readonly id: string;
  readonly name: string;
  private readonly seated: boolean;
  private facing: Facing = 'down';
  private path: Point[] = [];
  private then: (() => void) | null = null;
  private walked = 0;
  private clock: number;

  constructor(world: World, { id, name, look }: { id: string; name: string; look: Look }, at: Point, seated = false) {
    this.id = id;
    this.name = name;
    this.seated = seated;
    this.clock = (at.x % 13) / 6;
    registerSprite(world.scene, 'staff-' + id, person(look));
    this.image = world.scene.add.image(at.x, at.y, 'staff-' + id, seated ? 12 : 0).setOrigin(0.5, 1).setDepth(at.y);
    if (!seated) world.shadow(this.image, true);
  }

  get at(): Point { return this.image; }

  face(facing: Facing): this {
    this.facing = facing;
    if (!this.seated) this.image.setFrame(ROW[facing]);
    return this;
  }

  lookAt({ x, y }: Point): void {
    if (!this.path.length) this.face(facingOf(x - this.image.x, y - this.image.y));
  }

  /** Straight lines only. Whoever sends somebody knows where the furniture is. */
  go(path: Point[], then: (() => void) | null = null): this {
    this.path = [...path];
    this.then = then;
    return this;
  }

  update(dt: number): void {
    const [next] = this.path;
    if (next) return this.walk(next, dt);
    if (!this.seated) return;
    this.clock += dt;
    this.image.setFrame(12 + Number(this.clock % 2.4 < 1.3 && Math.floor(this.clock * 5) % 2 === 0));
  }

  private walk(next: Point, dt: number): void {
    const [dx, dy] = [next.x - this.image.x, next.y - this.image.y];
    const left = Math.hypot(dx, dy);
    const step = Math.min(left, 52 * dt);
    this.walked += step;
    if (left > 0.1) this.facing = facingOf(dx, dy);
    this.image.setPosition(this.image.x + dx * step / (left || 1), this.image.y + dy * step / (left || 1)).setDepth(this.image.y);
    this.image.setFrame(ROW[this.facing] + GAIT[Math.floor(this.walked / STEP) % 4]);
    if (left - step > 0.5) return;
    this.path.shift();
    if (this.path.length) return;
    this.face(this.facing);
    const { then } = this;
    this.then = null;
    then?.();
  }

  destroy(): void {
    this.image.destroy();
  }
}
