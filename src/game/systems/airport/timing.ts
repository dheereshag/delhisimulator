import type Phaser from 'phaser';
import { DEPTH_AIR } from '../depth.ts';
import { onGoOn } from '../office/script.ts';
import type { Point, World } from '../world.ts';

const WIDE = 62;
const COLORS = { back: 0x1d1719, rail: 0x4a4650, good: 0x4fbf7a, best: 0xf7d04a, mark: 0xfbf6e8 } as const;

export interface Beat {
  /** Where the good part begins and ends, 0 to 1. */
  good: readonly [from: number, to: number];
  /** Seconds from one end to the other. */
  pace: number;
  /** After so many passes he has waited too long. */
  passes?: number;
}

/** A mark that runs along a bar over his head, and one press at the right moment. He stands still meanwhile. */
export class Timing {
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly deaf: () => void;
  private clock = 0;
  private over = false;

  constructor(private readonly world: World, private readonly beat: Beat, private readonly at: Point, private readonly then: (hit: number) => void) {
    this.bar = world.scene.add.graphics().setDepth(DEPTH_AIR + 5);
    world.occupy(true);
    this.deaf = onGoOn(world, ({ repeat }) => { if (!repeat && this.clock > 0.25) this.end(this.quality()); });
  }

  private get place(): number {
    const t = this.clock / this.beat.pace % 2;
    return t < 1 ? t : 2 - t;
  }

  /** 0 for a miss, 1 for the very middle. */
  private quality(): number {
    const [from, to] = this.beat.good;
    const off = Math.abs(this.place - (from + to) / 2) / ((to - from) / 2);
    return off > 1 ? 0 : 1 - off * 0.6;
  }

  update(dt: number): void {
    if (this.over) return;
    this.clock += dt;
    if (this.clock > this.beat.pace * (this.beat.passes ?? 6)) return this.end(0);
    this.draw();
  }

  private draw(): void {
    const { bar, at: { x, y }, beat: { good: [from, to] } } = this;
    const left = Math.round(x - WIDE / 2);
    const top = Math.round(y - 40);
    bar.clear();
    bar.fillStyle(COLORS.back).fillRect(left - 2, top - 2, WIDE + 4, 9);
    bar.fillStyle(COLORS.rail).fillRect(left, top, WIDE, 5);
    bar.fillStyle(COLORS.good).fillRect(left + from * WIDE, top, (to - from) * WIDE, 5);
    bar.fillStyle(COLORS.best).fillRect(left + (from + to) / 2 * WIDE - 1, top, 3, 5);
    bar.fillStyle(COLORS.mark).fillRect(left + this.place * WIDE - 1, top - 3, 2, 11);
  }

  private end(hit: number): void {
    if (this.over) return;
    this.destroy();
    this.world.scene.time.delayedCall(120, () => this.then(hit));
  }

  destroy(): void {
    if (this.over) return;
    this.over = true;
    this.deaf();
    this.bar.destroy();
    this.world.occupy(false);
  }
}
