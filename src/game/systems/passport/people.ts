import type Phaser from 'phaser';
import type { FlyerId } from '../../art/airport/folk.ts';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { CROWD_SIZE, type LookId } from '../../art/passport/folk.ts';
import { PASSPORT_ATLAS, passportSprites } from '../../art/passport.ts';
import type { Point, World } from '../world.ts';

const ROW = { down: 0, up: 3, left: 6, right: 9 } as const;
export type Facing = keyof typeof ROW;
const GAIT = [0, 1, 0, 2] as const;
const STEP = 9;
const PACE = 46;

export type Look = LookId | `crowd${number}`;
export const passerby = (n: number): Look => `crowd${n % CROWD_SIZE}`;

export const registerPeople = (world: World): void => registerAtlas(world.scene, PASSPORT_ATLAS, passportSprites());

/** A still thing from the same picture, standing on its feet. */
export const thing = (world: World, name: string, { x, y }: Point, depth = y, atlas = PASSPORT_ATLAS): Phaser.GameObjects.Image =>
  world.scene.add.image(x, y, atlas, name + ':0').setOrigin(0.5, 1).setDepth(depth);

/** Somebody behind a window, of whom one sees as much as the sill allows. */
export function keeper(world: World, look: LookId, { x, y }: Point, rows: number, depth: number): Phaser.GameObjects.Image {
  return thing(world, look, { x, y: y + 24 - rows }, depth).setCrop(0, 0, 16, rows);
}

const facingOf = (dx: number, dy: number): Facing => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';

/** Somebody who stands, sits, or goes somewhere in straight lines. */
export class Body {
  readonly image: Phaser.GameObjects.Image;
  private path: Point[] = [];
  private then: (() => void) | null = null;
  private facing: Facing = 'down';
  private walked = 0;

  constructor(world: World, readonly look: Look | FlyerId, at: Point, private readonly depth: number | null = null, atlas = PASSPORT_ATLAS) {
    this.image = thing(world, look, at, depth ?? at.y, atlas);
    world.shadow(this.image, true);
  }

  get x(): number { return this.image.x; }
  get y(): number { return this.image.y; }
  get walking(): boolean { return this.path.length > 0; }

  face(facing: Facing): this {
    this.facing = facing;
    return this.pose(ROW[facing]);
  }

  /** One of the frames after the walking ones, such as `POSE.sit`. */
  pose(frame: number): this {
    this.image.setFrame(`${this.look}:${frame}`);
    return this;
  }

  lookAt({ x, y }: Point): this {
    return this.walking ? this : this.face(facingOf(x - this.x, y - this.y));
  }

  go(path: readonly Point[], then: (() => void) | null = null): this {
    this.path = [...path];
    this.then = then;
    return this;
  }

  update(dt: number): void {
    const [next] = this.path;
    if (!next) return;
    const [dx, dy] = [next.x - this.x, next.y - this.y];
    const left = Math.hypot(dx, dy);
    const step = Math.min(left, PACE * dt);
    this.walked += step;
    if (left > 0.1) this.facing = facingOf(dx, dy);
    this.image.setPosition(this.x + dx * step / (left || 1), this.y + dy * step / (left || 1)).setDepth(this.depth ?? this.y);
    this.pose(ROW[this.facing] + GAIT[Math.floor(this.walked / STEP) % 4]);
    if (left - step > 0.5) return;
    this.path.shift();
    if (!this.path.length) this.arrive();
  }

  private arrive(): void {
    const { then } = this;
    this.then = null;
    this.face(this.facing);
    then?.();
  }

  destroy(): void {
    this.image.destroy();
  }
}
