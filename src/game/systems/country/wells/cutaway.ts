import type Phaser from 'phaser';
import { SHAFT } from '../../../art/country/shaft.ts';
import { wellLevel } from '../../../life/farm/water.ts';
import { DEPTH_AIR } from '../../depth.ts';
import type { Point, World } from '../../world.ts';
import { Drops } from './drops.ts';

export const WATER_ATLAS = 'country-water';
const MIDDLE = (SHAFT.left + SHAFT.right) / 2;
const WIDTH = SHAFT.right - SHAFT.left;
/** Where the handle of the bucket is when it is up. */
const UP = SHAFT.top + 6;
/** From the handle to the middle of the bucket. */
const HANG = 12;
/** Deep water is darker than shallow, one band after another. */
const BANDS = [0x4f8794, 0x3c6f7e, 0x2b5665, 0x1d404e, 0x132e3a] as const;
const [RIPPLE, SLIDE] = [1.6, 22];
const [DAYLIGHT, STARLIGHT] = [{ film: 0x86b4bc, sky: 0xe6f4f0, tint: 0xffffff }, { film: 0x2d4a5c, sky: 0x9db4d8, tint: 0x8088b4 }] as const;

/** The bucket on its way: 0 up, 1 at the water. `sunk` is how far under it has gone, in pixels. */
export interface Hanging { depth: number; sunk: number; frame: 0 | 1 | 2; sway: number }

/** The well seen from the side while the rope runs, with everything that the dark would hide. */
export class Cutaway {
  private readonly wall: Phaser.GameObjects.Image;
  private readonly bucket: Phaser.GameObjects.Image;
  private readonly rope: Phaser.GameObjects.Graphics;
  private readonly water: Phaser.GameObjects.Graphics;
  private readonly drops: Drops;
  /** The surface of the water, from the top of the picture. */
  private readonly level: number;
  private readonly light: { film: number; sky: number; tint: number };
  private shown = 0;
  private clock = 0;
  private ripple = RIPPLE;

  constructor(world: World, private readonly at: Point) {
    const { scene, state: { day, minuteOfDay } } = world;
    this.wall = scene.add.image(at.x, at.y, WATER_ATLAS, 'shaft:0').setOrigin(0).setDepth(DEPTH_AIR + 1);
    this.rope = scene.add.graphics().setDepth(DEPTH_AIR + 2);
    this.bucket = scene.add.image(at.x, at.y, WATER_ATLAS, 'bucket:0').setOrigin(0.5, 0).setDepth(DEPTH_AIR + 3);
    this.water = scene.add.graphics().setDepth(DEPTH_AIR + 4);
    this.drops = new Drops(scene, DEPTH_AIR + 5);
    this.level = Math.round(SHAFT.dry + (SHAFT.full - SHAFT.dry) * wellLevel(day));
    this.light = minuteOfDay > 350 && minuteOfDay < 1130 ? DAYLIGHT : STARLIGHT;
    for (const image of [this.wall, this.bucket]) image.setTint(this.light.tint);
    this.update(0, { depth: 0, sunk: 0, frame: 0, sway: 0 });
  }

  /** Pixels of rope from the wheel to the water. */
  get fall(): number { return this.level - UP - HANG; }

  splash(count: number, force: number): void {
    this.ripple = 0;
    this.drops.splash({ x: this.at.x + MIDDLE, y: this.at.y + this.level - 2 }, count, force);
  }

  /** Over the edge of the bucket, and a long way down. */
  slosh({ depth }: Hanging): void {
    this.drops.splash({ x: this.at.x + MIDDLE, y: this.at.y + UP + depth * this.fall + 8 }, 12, 45);
  }

  update(dt: number, hanging: Hanging): void {
    this.clock += dt;
    this.ripple += dt;
    this.shown = Math.min(1, this.shown + dt * 5);
    const left = Math.round(this.at.x + (1 - this.shown) ** 2 * SLIDE);
    for (const part of [this.wall, this.bucket, this.rope, this.water]) part.setAlpha(this.shown);
    this.wall.setX(left);
    this.hang(left, hanging);
    this.pour(left);
    this.drops.update(dt);
  }

  private hang(left: number, { depth, sunk, frame, sway }: Hanging): void {
    const y = Math.round(this.at.y + UP + depth * this.fall + sunk);
    const x = Math.round(left + MIDDLE + sway * Math.sin(this.clock * 6) * (1 + depth * 3));
    this.bucket.setPosition(x, y).setFrame(`bucket:${frame}`);
    this.rope.clear().fillStyle(0xd9c08a);
    const long = y - this.at.y - 2;
    for (let i = 0; i < long; i++) this.rope.fillStyle((i + y) % 4 < 2 ? 0xe6cf9c : 0xa8895a).fillRect(Math.round(left + MIDDLE + (x - left - MIDDLE) * i / long), this.at.y + 2 + i, 2, 1);
  }

  private pour(left: number): void {
    const { water, level, at: { y } } = this;
    const deep = SHAFT.bottom - level;
    water.clear();
    for (const [i, color] of BANDS.entries()) {
      const [from, to] = [Math.round(deep * i / BANDS.length), Math.round(deep * (i + 1) / BANDS.length)];
      water.fillStyle(color, 0.84).fillRect(left + SHAFT.left, y + level + from, WIDTH, to - from);
    }
    for (let i = 0; i < 5; i++) {
      const drift = Math.sin(this.clock * 0.8 + i * 2.1) * 6;
      water.fillStyle(0xbfe6e8, 0.28).fillRect(Math.round(left + SHAFT.left + 5 + i * 9 + drift), y + level + 8 + (i * 7) % Math.max(8, deep - 12), 7, 1);
    }
    this.surface(left + MIDDLE, y + level);
  }

  /** The round piece of sky, and him in the middle of it, until the bucket arrives. */
  private surface(x: number, y: number): void {
    const { water, light, clock } = this;
    const broken = Math.max(0, 1 - this.ripple / RIPPLE);
    water.fillStyle(light.film, 0.95).fillEllipse(x, y, WIDTH, 9).fillStyle(0xffffff, 0.5).fillRect(x - WIDTH / 2 + 6, y - 3, 12, 1);
    for (let row = -2; row <= 2; row++) {
      const half = Math.round(13 * Math.sqrt(1 - (row / 3) ** 2));
      const shift = Math.round(Math.sin(clock * (broken ? 16 : 1.6) + row * 1.7) * (0.6 + broken * 6));
      water.fillStyle(light.sky, 0.9).fillRect(x - half + shift, y + row, half * 2, 1);
      if (Math.abs(row) < 2) water.fillStyle(0x2c3a40, 0.9 - broken * 0.6).fillRect(x + shift - (row === 1 ? 5 : 2), y + row, row === 1 ? 10 : 4, 1);
    }
    if (!broken) return;
    for (const late of [0, 0.25, 0.5]) {
      const t = this.ripple / RIPPLE - late;
      if (t > 0) water.lineStyle(1, 0xf2fdff, 1 - t - late * 0.4).strokeEllipse(x, y, Math.min(WIDTH - 2, 8 + t * 60), Math.min(9, 2 + t * 10));
    }
  }

  destroy(): void {
    for (const part of [this.wall, this.bucket, this.rope, this.water, this.drops]) part.destroy();
  }
}
