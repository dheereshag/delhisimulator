import type Phaser from 'phaser';
import { WORLD_WIDTH } from './config.ts';

type Point = { x: number; y: number };

/** Nothing with horns comes nearer than this to the mouth of the lane and the stand, where he sets off half awake. */
const CATTLE_WEST = 330;

/** Wander between grazing spots on either pavement, away from the two traffic lanes. */
export class Animal {
  readonly image: Phaser.GameObjects.Image;
  private readonly body: Phaser.Physics.Arcade.StaticBody;
  private readonly north: boolean;
  private readonly pace: number;
  private goalX: number;
  private goalY = 0;
  private speed = 0;
  private wait = 0;
  private walked = 0;
  private nextTurn = 0;

  constructor(image: Phaser.GameObjects.Image, body: Phaser.Physics.Arcade.StaticBody) {
    this.image = image;
    this.body = body;
    this.north = image.y < 380;
    this.pace = image.texture.key === 'dog' ? 30 : image.texture.key === 'bull' ? 17 : 13;
    this.goalX = this.destination();
  }

  private destination(): number {
    const x = Math.random() < 0.5 ? Math.random() * WORLD_WIDTH : this.image.x + Math.random() * 380 - 190;
    const west = this.north && this.image.texture.key !== 'dog' ? CATTLE_WEST : 21;
    return Math.max(west, Math.min(WORLD_WIDTH - 21, x));
  }

  private rest(): void {
    this.wait = 0.6 + Math.random() * 3;
    this.nextTurn = 0;
    this.goalX = this.destination();
    this.image.setFrame(0);
  }

  private blocked(x: number, y: number, player: Point, scooter: Phaser.GameObjects.Image): boolean {
    // Leave an escape route if the player has walked into our personal space.
    if (Math.abs(player.x - x) < this.body.halfWidth + 13 && Math.abs(player.y - y) < 12 &&
        Math.hypot(player.x - x, player.y - y) <= Math.hypot(player.x - this.image.x, player.y - this.image.y)) return true;
    if (scooter.visible && Math.abs(scooter.x - x) < this.body.halfWidth + 11 && Math.abs(scooter.y - y) < 10) return true;
    const { width, height } = this.body;
    const bodies = this.image.scene.physics.overlapRect(x - width / 2, y - height, width, height, false, true);
    return bodies.some(body => body !== this.body && body.enable);
  }

  private move(x: number, y: number): void {
    this.walked += Math.hypot(x - this.image.x, y - this.image.y);
    if (x !== this.image.x) this.image.setFlipX(this.image.texture.key === 'dog' ? x > this.image.x : x < this.image.x);
    this.image.setPosition(x, y).setDepth(y).setFrame(Math.floor(this.walked / 5) % 2);
    this.body.reset(x, y - this.body.height / 2);
  }

  update(dt: number, player: Point, scooter: Phaser.GameObjects.Image): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.nextTurn -= dt;
    if (this.nextTurn <= 0) {
      this.goalY = (this.north ? 322 : 423) + Math.random() * 21;
      this.speed = this.pace * (0.65 + Math.random() * 0.7);
      this.nextTurn = 1.5 + Math.random() * 4.5;
    }

    const { x, y } = this.image;
    // Steer to a nearby point along the route so even long trips meander.
    const dx = Math.max(-55, Math.min(55, this.goalX - x));
    const dy = this.goalY - y;
    const distance = Math.hypot(dx, dy);
    const step = this.speed * dt;
    if (distance <= step) return this.rest();
    const nx = x + dx * step / distance;
    const ny = y + dy * step / distance;
    if (!this.blocked(nx, ny, player, scooter)) return this.move(nx, ny);

    // Skirt stalls and parked cars on the road-facing edge of the pavement.
    const edge = this.north ? 346 : 421;
    const detour = y + Math.sign(edge - y) * Math.min(step, Math.abs(edge - y));
    if (detour !== y && !this.blocked(x, detour, player, scooter)) return this.move(x, detour);
    if (Math.abs(dx) > step && !this.blocked(nx, y, player, scooter)) return this.move(nx, y);
    this.rest();
  }
}
