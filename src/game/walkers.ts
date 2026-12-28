import type Phaser from 'phaser';
import { KMH, SPEED } from './config.ts';
import type { Signal } from './traffic.ts';
import type { FacingDir } from './types.ts';

const FIRST_FRAME: Record<FacingDir, number> = { down: 0, up: 3, left: 6, right: 9 };

/** Frame for a person who has been walking for the given seconds, or is standing still at 0. */
export function personFrame(facing: FacingDir, walkedFor: number): number {
  return FIRST_FRAME[facing] + (walkedFor > 0 ? [1, 0, 2, 0][Math.floor(walkedFor * 6) % 4] : 0);
}

export function directionOf(dx: number, dy: number): FacingDir {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

/** Someone who strolls around a loop of points and stops when the player is in the way. */
export class Walker {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly path: Array<[number, number]>;
  private next = 0;
  private walkedFor = 0;
  private pause = 0;
  private asideY: number | null = null;

  private readonly crossing?: Signal;

  constructor(sprite: Phaser.GameObjects.Sprite, path: string, crossing?: Signal) {
    this.crossing = crossing;
    this.sprite = sprite;
    this.path = path.split(' ').map((point) => point.split(',').map(Number) as [number, number]);
  }

  hearHorn(rider: { x: number; y: number; flipX: boolean }, roll = Math.random): void {
    const { x, y, visible } = this.sprite;
    const ahead = (x - rider.x) * (rider.flipX ? -1 : 1);
    if (!visible || ahead <= 0 || ahead > 135 || Math.abs(y - rider.y) > 13) return;
    if (this.asideY !== null || roll() >= 0.75) return;
    this.asideY = y < 380 ? Math.max(311, rider.y - 18) : Math.min(450, rider.y + 18);
    this.pause = 0;
  }

  private stepAside(target: number, dt: number): void {
    const dy = target - this.sprite.y;
    const step = Math.min(Math.abs(dy), SPEED.stroll * KMH * 2 * dt);
    this.walkedFor += dt;
    this.sprite.y += Math.sign(dy) * step;
    this.sprite.setDepth(this.sprite.y).setFrame(personFrame(directionOf(0, dy), this.walkedFor));
    if (step === Math.abs(dy)) {
      this.asideY = null;
      this.pause = 1.2;
    }
  }

  update(dt: number, player: { x: number; y: number }): void {
    if (this.asideY !== null) return this.stepAside(this.asideY, dt);
    const { sprite } = this;
    const [tx, ty] = this.path[this.next];
    const dx = tx - sprite.x;
    const dy = ty - sprite.y;
    const left = Math.hypot(dx, dy);
    const facing = directionOf(dx, dy);
    this.pause -= dt;

    const px = player.x - sprite.x;
    const py = player.y - sprite.y;
    const blocked = Math.hypot(px, py) < 20 && px * dx + py * dy > 0;
    const atCurb = sprite.y <= 334 || sprite.y >= 424;
    if (blocked || this.pause > 0 || (atCurb && this.crossing && !this.crossing.walk)) {
      this.walkedFor = 0;
      sprite.setFrame(personFrame(blocked ? directionOf(px, py) : 'down', 0));
      return;
    }

    const step = SPEED.stroll * KMH * dt;
    if (left <= step) {
      sprite.setPosition(tx, ty);
      this.next = (this.next + 1) % this.path.length;
      if (this.crossing || this.next % 3 === 1) this.pause = 2.5;
      return;
    }
    this.walkedFor += dt;
    sprite.setPosition(sprite.x + (dx / left) * step, sprite.y + (dy / left) * step);
    sprite.setFrame(personFrame(facing, this.walkedFor));
    if (sprite.depth !== sprite.y) sprite.setDepth(sprite.y);
  }
}
