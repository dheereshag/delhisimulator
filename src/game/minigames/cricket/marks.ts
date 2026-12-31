import type Phaser from 'phaser';
import type { Actor } from './cast.ts';
import { clamp, project, type Vec } from './field.ts';

const LIME = 0xc8f26a;
const AMBER = 0xffc24a;
const RED = 0xff6a5a;

/** Shadows under everybody, and the few things that are only there to help: the trail, the ring, the chalk mark and the bar. */
export class Marks {
  private readonly shade: Phaser.GameObjects.Graphics;
  private readonly brush: Phaser.GameObjects.Graphics;
  private trail: Vec[] = [];

  constructor(scene: Phaser.Scene) {
    this.shade = scene.add.graphics().setDepth(-1300);
    this.brush = scene.add.graphics().setDepth(1200);
  }

  clear(): void {
    this.shade.clear();
    this.brush.clear();
  }

  private oval(x: number, z: number, metres: number, alpha: number): void {
    const at = project({ x, y: 0, z });
    const half = Math.max(1, Math.round(metres * at.scale / 2));
    this.shade.fillStyle(0x2a2030, alpha);
    // Rows of whole pixels keep the edge as square as everything else.
    const tall = Math.max(1, Math.round(half * 0.32));
    for (let row = -tall; row <= tall; row++) {
      const wide = Math.round(half * Math.sqrt(1 - (row / (tall + 0.6)) ** 2));
      this.shade.fillRect(Math.round(at.x) - wide, Math.round(at.y) + row, wide * 2, 1);
    }
  }

  shadows(actors: readonly Actor[], ball: Vec | null, dog: { x: number; z: number }): void {
    for (const { image, at, kit } of actors) if (image.visible && at.y === 0) this.oval(at.x + 0.12, at.z, 0.85 * (kit.wide ?? 1), 0.3);
    this.oval(dog.x, dog.z, 0.7, 0.28);
    if (ball) this.oval(ball.x + ball.y * 0.12, ball.z, clamp(0.34 - ball.y * 0.02, 0.16, 0.34), clamp(0.55 - ball.y * 0.025, 0.2, 0.55));
  }

  /** A short tail behind a fast ball. */
  follow(ball: Vec | null): void {
    if (!ball) {
      this.trail = [];
      return;
    }
    this.trail.push({ ...ball });
    if (this.trail.length > 9) this.trail.shift();
    this.trail.slice(0, -1).forEach((p, i) => {
      const at = project({ ...p, y: p.y + 0.05 });
      const size = Math.max(1, Math.round(at.scale * 0.018 * (i + 1)));
      this.brush.fillStyle(0xfff1d6, 0.06 * (i + 1)).fillRect(Math.round(at.x - size / 2), Math.round(at.y - size / 2), size, size);
    });
  }

  private circle(x: number, y: number, r: number, color: number, alpha: number, thick = 1): void {
    const steps = Math.max(8, Math.round(r * 3));
    this.brush.fillStyle(color, alpha);
    for (let i = 0; i < steps; i++) {
      const angle = i / steps * Math.PI * 2;
      this.brush.fillRect(Math.round(x + Math.cos(angle) * r), Math.round(y + Math.sin(angle) * r), thick, thick);
    }
  }

  /** A ring that closes around the ball. When it fits, it is time. `late` is in seconds, below zero before the moment. */
  timing(ball: Vec, late: number, sweet: number): void {
    const at = project({ ...ball, y: ball.y + 0.05 });
    const still = clamp(-late, 0, 0.7);
    const now = Math.abs(late) < sweet;
    const r = 7 + still * 62;
    const alpha = now ? 1 : 0.95 - still * 0.7;
    this.circle(at.x, at.y, r + 1, 0x3a2418, alpha * 0.6, 2);
    this.circle(at.x, at.y, r, now ? LIME : 0xffffff, alpha, now ? 2 : 1);
  }

  /** Where the ball is about to pitch: four corners and a cross, dark underneath so that they show on dry earth. */
  pitchMark(x: number, z: number, alpha: number): void {
    const at = project({ x, y: 0, z });
    const w = Math.max(5, Math.round(0.27 * at.scale));
    const h = Math.max(3, Math.round(w * 0.45));
    this.brush.fillStyle(0x3a2418, alpha * 0.8);
    this.corners(at.x, at.y + 1, w, h);
    this.brush.fillStyle(0xfff6c8, alpha);
    this.corners(at.x, at.y, w, h);
  }

  private corners(x: number, y: number, w: number, h: number): void {
    const [left, top, arm, rise] = [Math.round(x), Math.round(y), Math.ceil(w * 0.45), Math.ceil(h * 0.45)];
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      this.brush.fillRect(left + side * w - (side > 0 ? arm - 1 : 0), top + end * h, arm, 1);
      this.brush.fillRect(left + side * w, top + end * h - (end > 0 ? rise - 1 : 0), 1, rise);
    }
    this.brush.fillRect(left - 1, top, 3, 1).fillRect(left, top - 1, 1, 3);
  }

  /** A needle along a bar. The green part is where to stop it, and past the end he oversteps. */
  bar(x: number, y: number, needle: number, green: readonly [number, number]): void {
    const w = 96;
    const left = Math.round(x - w / 2);
    this.brush.fillStyle(0x171723, 0.92).fillRect(left - 2, y - 2, w + 4, 11);
    this.brush.fillStyle(0x4a4658, 1).fillRect(left, y, w, 7);
    this.brush.fillStyle(AMBER, 0.75).fillRect(Math.round(left + (green[0] - 0.14) * w), y, Math.round((green[1] - green[0] + 0.28) * w), 7);
    this.brush.fillStyle(LIME, 1).fillRect(Math.round(left + green[0] * w), y, Math.round((green[1] - green[0]) * w), 7);
    this.brush.fillStyle(RED, 1).fillRect(left + w - 5, y, 5, 7);
    this.brush.fillStyle(0xffffff, 1).fillRect(Math.round(left + clamp(needle, 0, 1) * w) - 1, y - 3, 2, 13);
  }

  /** Two rings meeting where the ball will come down. */
  catching(at: Vec, left: number, sure: number): void {
    const { x, y } = project(at);
    const now = Math.abs(left) < sure;
    this.circle(x, y, 9, now ? LIME : AMBER, 1, now ? 2 : 1);
    this.circle(x, y, 9 + clamp(left, 0, 1.6) * 46, 0xffffff, 0.85);
  }

  /** Which way he means to hit it: a fan of dots on the ground in front of him. */
  aim(from: Vec, degrees: number, alpha: number): void {
    const angle = degrees * Math.PI / 180;
    for (let i = 2; i < 9; i++) {
      const at = project({ x: from.x + Math.sin(angle) * i * 0.75, y: 0, z: from.z + Math.cos(angle) * i * 0.75 });
      const size = Math.max(1, Math.round(at.scale * 0.055));
      const [left, top, fade] = [Math.round(at.x) - size, Math.round(at.y), alpha * (1 - i / 14)];
      // A dark edge underneath, or they vanish on dry earth.
      this.brush.fillStyle(0x3a2418, fade).fillRect(left, top + 1, size * 2 + 1, size);
      this.brush.fillStyle(0xfff1a8, fade).fillRect(left, top, size * 2, size);
    }
  }
}
