import type Phaser from 'phaser';
import { CANVAS } from '../../art/cricket/ground.ts';
import { clamp, FEET_LINE, project, type Vec } from './field.ts';

/** Room below the batter's feet. */
const FLOOR = 40;

/** Where the picture is looking, and how fast time runs in it. */
export class Lens {
  /** Share of normal speed. */
  pace = 1;
  private readonly scene: Phaser.Scene;
  private x = 0;
  private y = 0;
  private slowFor = 0;
  private slowTo = 1;
  private frozen = 0;
  private jolt = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.home();
  }

  private get base(): { x: number; y: number } {
    const { width, height } = this.scene.scale;
    return { x: -width / 2, y: Math.round(FEET_LINE) + FLOOR - height };
  }

  /** Straight back to behind the bat. */
  home(): void {
    Object.assign(this, this.base);
    this.apply(0);
  }

  /** Everything holds its breath for a few frames: the moment of a clean hit. */
  freeze(seconds: number): void {
    this.frozen = Math.max(this.frozen, seconds);
  }

  slow(to: number, seconds: number): void {
    this.slowTo = to;
    this.slowFor = seconds;
  }

  shake(strength: number): void {
    this.jolt = Math.max(this.jolt, strength);
  }

  /** Turns real seconds into seconds on the ground. */
  time(real: number): number {
    if (this.frozen > 0) {
      this.frozen -= real;
      return 0;
    }
    this.slowFor -= real;
    const goal = this.slowFor > 0 ? this.slowTo : 1;
    this.pace += (goal - this.pace) * Math.min(1, real * (goal < this.pace ? 22 : 6));
    return real * this.pace;
  }

  /** Keeps something in the picture, or goes home when there is nothing to follow. */
  follow(target: Vec | null, real: number): void {
    const { width, height } = this.scene.scale;
    const { x, y } = this.base;
    const goal = { x, y };
    if (target) {
      const at = project(target);
      goal.x = clamp(goal.x, at.x - width * 0.72, at.x - width * 0.28);
      goal.y = Math.min(goal.y, at.y - height * 0.24);
    }
    const quick = Math.min(1, real * (target ? 7 : 3.5));
    this.x += (goal.x - this.x) * quick;
    this.y += (goal.y - this.y) * quick;
    this.apply(real);
  }

  private apply(real: number): void {
    const { width, height } = this.scene.scale;
    this.jolt = Math.max(0, this.jolt - real * 14);
    const [dx, dy] = [0, 0].map(() => Math.round((Math.random() - 0.5) * 2 * this.jolt));
    this.x = clamp(this.x, -CANVAS.w / 2, CANVAS.w / 2 - width);
    this.y = clamp(this.y, -CANVAS.up, CANVAS.down - height);
    this.scene.cameras.main.setScroll(Math.round(this.x) + dx, Math.round(this.y) + dy);
  }

  /** Where a point of the ground is on the page, for words that hang over it. */
  onPage(at: Vec): { x: number; y: number } {
    const { x, y } = project(at);
    const { zoom } = this.scene.scale;
    return { x: (x - this.scene.cameras.main.scrollX) * zoom, y: (y - this.scene.cameras.main.scrollY) * zoom };
  }
}
