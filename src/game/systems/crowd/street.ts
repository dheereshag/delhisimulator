import type { FolkId } from '../../art/landmarks/folk.ts';
import { skyAt, temperatureAt, type Sky } from '../../weather.ts';
import type { Point, World } from '../world.ts';
import { Wardrobe } from './figure.ts';

/** Nobody rides this far in one frame, or watches this many minutes go by at once. */
const JUMP = { pixels: 180, minutes: 20 } as const;
const SCARF_WEATHER = 15;

/** Somebody who has finished here and is about to walk off. */
export interface Leaver extends Point { who: FolkId }

/** What everybody on the street knows this frame. */
export class Street {
  readonly world: World;
  readonly wardrobe: Wardrobe;
  sky!: Sky;
  hour = 0;
  /** Everybody has found last year's scarf. */
  cold = false;
  /** Middle of the picture, and half its size, which depends on the window. */
  readonly eye: Point = { x: 0, y: 0 };
  readonly half: Point = { x: 0, y: 0 };
  /** Seconds on the scene's clock, which the swings go by as well. */
  now = 0;
  /** The picture has jumped to another part of town, or of the day. */
  moved = true;
  readonly leaving: Leaver[] = [];
  private clock = -1;

  constructor(world: World) {
    this.world = world;
    this.wardrobe = new Wardrobe(world.scene);
    this.look();
  }

  look(): void {
    this.now = this.world.scene.time.now / 1000;
    const { day, minuteOfDay } = this.world.state;
    const { centerX, centerY, width, height } = this.world.scene.cameras.main.worldView;
    const clock = day * 1440 + minuteOfDay;
    this.moved = Math.hypot(centerX - this.eye.x, centerY - this.eye.y) > JUMP.pixels || Math.abs(clock - this.clock) > JUMP.minutes;
    [this.eye.x, this.eye.y] = [centerX, centerY];
    [this.half.x, this.half.y] = [width / 2, height / 2];
    this.hour = minuteOfDay / 60;
    if (this.clock === clock) return;
    this.clock = clock;
    this.sky = skyAt(day, minuteOfDay);
    this.cold = temperatureAt(day, minuteOfDay) < SCARF_WEATHER;
  }

  /** Within the picture, plus a margin. */
  inView({ x, y }: Point, margin = 40): boolean {
    return Math.abs(x - this.eye.x) < this.half.x + margin && Math.abs(y - this.eye.y) < this.half.y + margin;
  }

  /** Pixels from the player, and whether he comes on wheels. */
  toPlayer({ x, y }: Point): number {
    const { player } = this.world;
    return player.visible ? Math.hypot(player.x - x, player.y - y) : Infinity;
  }

  get riding(): boolean {
    return this.world.state.riding;
  }
}

/** Anything that lives on the street. */
export interface Life {
  update(dt: number): void;
  destroy?(): void;
}

export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
export const between = (low: number, high: number): number => low + Math.random() * (high - low);
