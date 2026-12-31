import type Phaser from 'phaser';
import { POSE, type FolkId } from '../../art/landmarks/folk.ts';
import { DEPTH_CEILING } from '../depth.ts';
import type { Point } from '../world.ts';
import type { Figure } from './figure.ts';
import type { Life, Street } from './street.ts';

const FLYERS: ReadonlyArray<Point & { who: FolkId; kite: number; high: number }> = [
  { x: 506, y: 1506, who: 'boy', kite: 0, high: 150 }, { x: 552, y: 1530, who: 'patkaBoy', kite: 1, high: 118 }, { x: 1470, y: 1888, who: 'kurta', kite: 3, high: 128 },
  { x: 520, y: 1226, who: 'schoolboy', kite: 2, high: 88 }, { x: 1600, y: 1452, who: 'girl', kite: 4, high: 110 },
];

/** Paper, bamboo, one child, and a great deal of thread. */
export class Kites implements Life {
  private readonly street: Street;
  private readonly figures: Figure[][] = FLYERS.map(() => []);
  private readonly threads: Phaser.GameObjects.Graphics;

  constructor(street: Street) {
    this.street = street;
    this.threads = street.world.scene.add.graphics().setDepth(DEPTH_CEILING + 9);
  }

  update(): void {
    const { hour, sky } = this.street;
    const flying = hour > 15 && hour < 18.6 && sky.rain < 0.02 && sky.fog < 0.4;
    this.threads.clear();
    for (const [i, flyer] of FLYERS.entries()) {
      const figures = this.figures[i];
      if (flying && this.street.inView(flyer, 190)) {
        if (!figures.length) figures.push(...this.street.wardrobe.take(2));
        this.fly(i, figures);
      } else if (figures.length) this.street.wardrobe.give(figures);
    }
  }

  private fly(i: number, [child, kite]: Figure[]): void {
    const { x, y, who, high, kite: paper } = FLYERS[i];
    const t = this.street.now + i * 11;
    const wind = Math.max(-1, Math.min(1, this.street.sky.wind / 60)) || 0.4;
    const pull = Math.sin(t * 0.9) > 0.5;
    const at = { x: x + wind * 70 + Math.sin(t * 0.7) * 26 + Math.sin(t * 2.3) * 7, y: y - high + Math.cos(t * 0.9) * 13 + (pull ? -6 : 0) };
    child.show({ frame: `${who}:${pull ? Math.floor(t * 5) % 2 ? POSE.cheer : POSE.clap : 3}`, x, y });
    kite.show({ frame: `paper-kite:${paper}`, x: Math.round(at.x), y: Math.round(at.y) + 8, shade: 0, depth: DEPTH_CEILING + 10 });
    kite.body.setAngle(Math.sin(t * 1.7) * 16 + wind * 14);
    this.thread({ x: x + 3, y: y - 17 }, at);
  }

  private thread(hand: Point, kite: Point): void {
    this.threads.lineStyle(1, 0xf4efe2, 0.55).beginPath().moveTo(hand.x, hand.y);
    for (let i = 1; i <= 10; i++) {
      const way = i / 10;
      this.threads.lineTo(hand.x + (kite.x - hand.x) * way, hand.y + (kite.y - hand.y) * way + Math.sin(way * Math.PI) * 14);
    }
    this.threads.strokePath();
  }
}
