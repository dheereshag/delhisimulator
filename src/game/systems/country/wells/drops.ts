import type Phaser from 'phaser';
import type { Point } from '../../world.ts';

interface Drop extends Point { vx: number; vy: number; left: number }

const FALL = 260;
const LIFE = 0.55;
const [WATER, SHINE] = [0xa9dcea, 0xf2fdff];

/** Water in the air, for as long as it stays there. */
export class Drops {
  private readonly paint: Phaser.GameObjects.Graphics;
  private all: Drop[] = [];

  constructor(scene: Phaser.Scene, depth: number) {
    this.paint = scene.add.graphics().setDepth(depth);
  }

  at(depth: number): void { this.paint.setDepth(depth); }

  splash({ x, y }: Point, count: number, force = 60): void {
    for (let i = 0; i < count; i++) this.all.push({ x: x + (Math.random() - 0.5) * 8, y, vx: (Math.random() - 0.5) * force, vy: -force * (0.4 + Math.random() * 0.8), left: LIFE * (0.6 + Math.random() * 0.4) });
  }

  update(dt: number): void {
    if (!this.all.length) return;
    this.paint.clear();
    this.all = this.all.filter(drop => (drop.left -= dt) > 0);
    for (const [i, drop] of this.all.entries()) {
      drop.vy += FALL * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      this.paint.fillStyle(i % 3 ? WATER : SHINE).fillRect(Math.round(drop.x), Math.round(drop.y), 1, drop.vy > 50 ? 2 : 1);
    }
  }

  destroy(): void { this.paint.destroy(); }
}
