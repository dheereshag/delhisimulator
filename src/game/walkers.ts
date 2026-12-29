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

  private noticed = false;
  private reaction = 0;
  private sidestepSpeed = 0;

  noticeScooter(rider: { x: number; y: number; flipX: boolean }, speed: number, roll = Math.random): void {
    const ahead = (this.sprite.x - rider.x) * (rider.flipX ? -1 : 1);
    if (ahead < -20 || ahead > 280 || Math.abs(this.sprite.y - rider.y) > 36) this.noticed = false;
    if (this.noticed || speed < 12 || ahead > Math.min(260, 65 + speed * 0.7)) return;
    this.react(rider, ahead, 0.72, roll);
  }

  hearHorn(rider: { x: number; y: number; flipX: boolean }, roll = Math.random): void {
    const ahead = (this.sprite.x - rider.x) * (rider.flipX ? -1 : 1);
    if (ahead <= 135) this.react(rider, ahead, 0.85, roll);
  }

  private react(rider: { y: number }, ahead: number, chance: number, roll: () => number): void {
    const { y, visible } = this.sprite;
    if (!visible || ahead <= 0 || Math.abs(y - rider.y) > 13 || this.asideY !== null) return;
    // One decision per approach, even at high frame rates. A horn gets another chance.
    this.noticed = true;
    if (roll() >= chance) return;
    const side = y === rider.y ? (y < 380 ? -1 : 1) : Math.sign(y - rider.y);
    this.asideY = Math.max(314, Math.min(446, rider.y + side * 18));
    this.reaction = 0.12 + roll() * 0.13;
    this.sidestepSpeed = 0;
    this.pause = 0;
  }

  private stepAside(target: number, dt: number): void {
    const dy = target - this.sprite.y;
    this.reaction -= dt;
    if (this.reaction > 0) {
      this.sprite.setFrame(personFrame(directionOf(0, dy), 0));
      return;
    }
    const pace = Math.min(SPEED.stroll * KMH * 1.25, Math.sqrt(440 * Math.abs(dy)));
    this.sidestepSpeed = Math.min(pace, this.sidestepSpeed + 220 * dt);
    const step = Math.min(Math.abs(dy), this.sidestepSpeed * dt);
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
