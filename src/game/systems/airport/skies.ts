import type Phaser from 'phaser';
import { LOOKOUT, RUNWAY } from '../../art/airport/field.ts';
import { nextPlane, type PlaneId } from '../../life/flights/sky.ts';
import { stageAt } from '../../places.ts';
import { DEPTH_AIR, DEPTH_CEILING } from '../depth.ts';
import { underTheSky } from '../festivals/stains.ts';
import type { World } from '../world.ts';
import { prop } from './people.ts';

const EVERY = { from: 55, spread: 50 } as const;
const AT_FENCE = 13;
const NEAR = 260;
const SPEED = 150;
/** How far from him one appears and disappears. */
const REACH = 420;
const HEIGHT = 46;

const between = (low: number, high: number): number => low + Math.random() * (high - low);

/** One that is on its way somewhere, high enough to be a shadow first and a sound afterwards. */
interface Crossing { body: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image; lamp: Phaser.GameObjects.Image; vx: number; vy: number; far: number; reach: number }

/** One that comes down behind the wall. */
export interface Landing { id: PlaneId; body: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image; lamp: Phaser.GameObjects.Image; clock: number; down: boolean }

/** From the wall he sees them from the side: low over the ring road, over his head, and onto the ground. */
const APPROACH = { from: { x: 900, height: 330 }, touch: { x: 300 }, gone: -200, seconds: 5.2 } as const;

/** Aeroplanes over the city, from the day on which he starts to look up. */
export class Skies {
  landing: Landing | null = null;
  private crossing: Crossing | null = null;
  private wait = 25;
  private turn = 0;
  private day = 1;

  constructor(private readonly world: World) {}

  private get atFence(): boolean {
    const { player } = this.world;
    return !stageAt(player.x, player.y) && Math.hypot(player.x - LOOKOUT.x, player.y - LOOKOUT.y) < NEAR;
  }

  private get next(): PlaneId {
    const { day, minuteOfDay } = this.world.state;
    return nextPlane(day, minuteOfDay, Math.floor(minuteOfDay / 10) + this.turn++);
  }

  update(dt: number, inside: boolean): void {
    this.wait -= dt;
    if (this.crossing) this.cross(this.crossing, dt);
    if (this.landing) this.land(this.landing, dt);
    if (this.wait > 0) return;
    if (inside || !underTheSky(this.world)) this.wait = 5;
    else if (this.atFence) this.approach();
    else if (!this.crossing) this.overfly();
  }

  // --- Overhead ---

  private overfly(): void {
    const { world } = this;
    const { x, y } = world.player;
    const angle = (Math.random() < 0.5 ? 0 : Math.PI) + between(-0.45, 0.45);
    const aim = { x: x + between(-90, 90), y: y + between(-80, 60) };
    const [vx, vy] = [Math.cos(angle) * SPEED, Math.sin(angle) * SPEED];
    const reach = Math.max(REACH, world.scene.cameras.main.worldView.width / 2 + 180);
    const at = { x: aim.x - Math.cos(angle) * reach, y: aim.y - Math.sin(angle) * reach };
    const body = prop(world, `fly-${this.next}`, at, DEPTH_AIR + 2).setOrigin(0.5).setRotation(angle);
    const shade = prop(world, 'fly-shadow', at, DEPTH_CEILING - 2).setOrigin(0.5).setRotation(angle);
    const lamp = prop(world, 'blink', at, DEPTH_AIR + 3).setOrigin(0.5);
    this.crossing = { body, shade, lamp, vx, vy, far: 0, reach };
    this.wait = EVERY.from + Math.random() * EVERY.spread;
    this.dim(this.crossing);
    world.audio.cue('plane', { volume: 0.1, rate: between(0.9, 1.1) });
  }

  private cross(one: Crossing, dt: number): void {
    one.far += SPEED * dt;
    const x = one.body.x + one.vx * dt;
    const y = one.body.y + one.vy * dt;
    one.body.setPosition(x, y);
    one.shade.setPosition(x + HEIGHT, y + HEIGHT * 1.6);
    // Rooms are drawn without their roofs, so nothing may pass over them.
    const open = underTheSky(this.world);
    one.body.setVisible(open);
    one.shade.setVisible(open);
    one.lamp.setPosition(x, y).setVisible(open && this.day < 0.6 && one.far % 130 < 26);
    if (one.far < one.reach * 2.1) return;
    this.crossing = null;
    for (const image of [one.body, one.shade, one.lamp]) image.destroy();
  }

  private dim({ body, shade }: Pick<Crossing, 'body' | 'shade'>): void {
    const tone = Math.round(105 + 150 * this.day);
    body.setTint(tone << 16 | tone << 8 | Math.min(255, tone + 26));
    shade.setAlpha(0.05 + 0.2 * this.day);
  }

  // --- At the wall ---

  /** Somebody has got up on the crate, and that is what it takes. */
  soon(): void {
    this.wait = Math.min(this.wait, 3);
  }

  private approach(): void {
    const { world } = this;
    if (this.landing) return;
    const id = this.next;
    const at = { x: APPROACH.from.x, y: RUNWAY - APPROACH.from.height };
    const body = prop(world, `land-${id}`, at, DEPTH_AIR + 2).setOrigin(0.5, 1);
    const shade = prop(world, 'fly-shadow', { x: at.x, y: RUNWAY }, 1.2).setOrigin(0.5).setScale(-1.9, 0.24);
    const lamp = prop(world, 'blink', at, DEPTH_AIR + 3).setOrigin(0.5);
    this.landing = { id, body, shade, lamp, clock: 0, down: false };
    this.dim(this.landing);
    world.audio.cue('plane', { volume: 0.2 });
    this.wait = AT_FENCE;
  }

  private land(one: Landing, dt: number): void {
    one.clock += dt;
    const { from, touch, gone, seconds } = APPROACH;
    const t = one.clock / seconds;
    const pace = (from.x - touch.x) / seconds;
    const x = from.x - pace * one.clock * (t < 1 ? 1 : 1 - Math.min(0.3, (t - 1) * 0.3));
    const height = Math.max(0, from.height * (1 - t) ** 1.25 || 0);
    one.body.setPosition(x, RUNWAY + 2 - height).setRotation(t < 0.93 ? 0.05 : 0.05 * Math.max(0, 1.2 - t));
    one.shade.setPosition(x, RUNWAY).setAlpha((0.06 + 0.24 * this.day) * Math.min(1, t));
    one.lamp.setPosition(x - 68, one.body.y - 30).setVisible(this.day < 0.7 || one.clock % 0.9 < 0.2);
    if (t >= 1 && !one.down) this.touch(one);
    if (x > gone) return;
    this.landing = null;
    for (const image of [one.body, one.shade, one.lamp]) image.destroy();
  }

  /** Smoke from two tyres, and a ground that says so. */
  private touch(one: Landing): void {
    const { world } = this;
    one.down = true;
    // On the ground it is behind the wall like everything else there.
    one.body.setDepth(1.6);
    world.audio.cue('skid', { volume: 0.07, rate: 0.7 });
    if (this.atFence) world.scene.cameras.main.shake(260, 0.0024);
    for (let i = 0; i < 6; i++) {
      const puff = world.scene.add.image(one.body.x + 6 + i * 5, RUNWAY - 2, 'airport', 'blink:0').setTint(0xe6e2da).setScale(2).setAlpha(0.6).setDepth(1.7);
      world.scene.tweens.add({ targets: puff, x: puff.x + 26 + i * 6, y: puff.y - 12 - i * 2, scale: 6, alpha: 0, duration: 900 + i * 120, onComplete: () => puff.destroy() });
    }
  }

  /** The one overhead has gone over the city, whatever has just passed in the dark. */
  time(): void {
    if (this.crossing) this.dim(this.crossing);
  }

  light(day: number): void {
    this.day = day;
    for (const one of [this.crossing, this.landing]) if (one) this.dim(one);
  }

  destroy(): void {
    for (const one of [this.crossing, this.landing]) if (one) for (const image of [one.body, one.shade, one.lamp]) image.destroy();
    this.crossing = this.landing = null;
  }
}
