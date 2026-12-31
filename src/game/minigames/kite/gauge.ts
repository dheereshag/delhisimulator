import type Phaser from 'phaser';
import { registerSprite } from '../../textures.ts';
import { MOVE_FRAMES, moveSign } from './art.ts';
import { effective, STALE } from './duel.ts';
import type { Point } from './flight.ts';
import type { Flier, Tangle } from './match.ts';
import { MINE, THEIRS, type View } from './ropes.ts';

type Graphics = Phaser.GameObjects.Graphics;

const SIZE = { w: 66, h: 7, row: 24 } as const;
const INK = 0x171723;
/** How fast a line must be going for one more arrow. */
const ARROW = 0.11;

/** Top left corner of the bar: at the crossing, but never outside the picture. A second fight goes below the first. */
function corner({ at }: Tangle, { left, top, right, bottom }: View, index: number): Point {
  const within = (value: number, from: number, to: number): number => Math.round(Math.max(from, Math.min(to, value)));
  return { x: within(at.x - SIZE.w / 2, left + 24, right - SIZE.w - 24), y: within(at.y + 22, top + 46, bottom - 100) + index * SIZE.row };
}

/** Everything about a fight in one place: who is winning, which way it is going, and what the other hands do. */
export class Gauges {
  private readonly graphics: Graphics;
  private readonly signs: Phaser.GameObjects.Sprite[];
  private time = 0;

  constructor(scene: Phaser.Scene, graphics: Graphics, most: number) {
    this.graphics = graphics;
    registerSprite(scene, 'kite-moves', moveSign);
    this.signs = Array.from({ length: most }, () => scene.add.sprite(0, 0, 'kite-moves', 0).setDepth(41).setVisible(false));
  }

  /** Returns the place on our side of the first bar, where a hint fits. */
  update(dt: number, tangles: readonly Tangle[], me: Flier, view: View): Point | null {
    this.time += dt;
    this.signs.forEach((sign, i) => sign.setVisible(i < tangles.length));
    const corners = tangles.map((tangle, i) => corner(tangle, view, i));
    corners.forEach(({ x, y }, i) => {
      this.bar(x, y, me.left - tangles[i].foe.left, tangles[i].push);
      this.arms(x, y + SIZE.h + 3, me);
      this.signs[i].setPosition(x + SIZE.w + 11, y + 5).setFrame(this.moveOf(tangles[i].foe));
    });
    const [first] = corners;
    return first ? { x: first.x - 12, y: first.y + 5 } : null;
  }

  /** Dark is what his hands do now. Blinking yellow is what they do next. */
  private moveOf(foe: Flier): number {
    const { coming } = foe.brain!;
    return coming && Math.floor(this.time * 10) % 2 ? MOVE_FRAMES[coming] + 3 : MOVE_FRAMES[effective(foe)];
  }

  /** The tug of war: his colour pushes from the right, ours from the left. */
  private bar(x: number, y: number, ahead: number, push: number): void {
    const { graphics } = this;
    const mine = Math.round(SIZE.w * Math.max(0.04, Math.min(0.96, 0.5 + ahead * 0.55)));
    graphics.fillStyle(INK).fillRect(x - 2, y - 2, SIZE.w + 4, SIZE.h + 10);
    graphics.fillStyle(MINE).fillRect(x, y, mine, SIZE.h);
    graphics.fillStyle(THEIRS).fillRect(x + mine, y, SIZE.w - mine, SIZE.h);
    graphics.fillStyle(0xffffff, 0.45).fillRect(x, y, SIZE.w, 1);
    this.arrows(x, y, x + mine, push);
    graphics.fillStyle(0xffffff).fillRect(x + mine - 1, y - 2, 2, SIZE.h + 3);
  }

  /** They run the way the fight is going right now: one for a little, three for a great deal. */
  private arrows(left: number, y: number, middle: number, push: number): void {
    const way = Math.sign(push);
    const run = Math.floor(this.time * 14) % 6;
    this.graphics.fillStyle(INK);
    for (let i = 0; i < Math.min(3, Math.round(Math.abs(push) / ARROW)); i++) {
      const tip = middle + way * (6 + i * 6 + run);
      for (let row = 0; row < 5; row++) {
        const x = tip - way * Math.abs(row - 2);
        if (x > left && x < left + SIZE.w - 1) this.graphics.fillRect(x, y + 1 + row, 2, 1);
      }
    }
  }

  /** How much is left in his arms for pulling, and on the spool for letting out. */
  private arms(x: number, y: number, { craft: { fresh } }: Flier): void {
    const w = SIZE.w / 2 - 9;
    for (const [i, share] of [fresh.pull, fresh.run].entries()) {
      const at = x + i * (SIZE.w / 2 + 1);
      const color = share < STALE ? 0xe0604f : 0xffd23f;
      this.graphics.fillStyle(color);
      for (let row = 0; row < 3; row++) this.graphics.fillRect(at + (i ? row : 2 - row), y + row, i ? 5 - row * 2 : 1 + row * 2, 1);
      this.graphics.fillStyle(0x4a4656).fillRect(at + 7, y, w, 3);
      this.graphics.fillStyle(color).fillRect(at + 7, y, Math.round(w * share), 3);
    }
  }
}
