import type Phaser from 'phaser';
import { glasses, LEVELS } from '../../art/stall/kitchen.ts';
import { trayTop } from '../../art/stall/counter.ts';
import { registerSprite } from '../../textures.ts';
import type { Dust } from './dust.ts';
import type { Layout } from './layout.ts';
import { MOUTH, TRAY, type Tray } from './tray.ts';

type Image = Phaser.GameObjects.Image;
const FOOT = 4;

/** Twelve glasses on a steel tray, and the kettle walking along them. */
export class TrayView {
  private readonly scene: Phaser.Scene;
  private readonly at: Layout;
  private readonly images: Image[];
  private readonly glasses: Image[];
  private readonly kettle: Image;
  private readonly stream: Phaser.GameObjects.Graphics;
  private slide = 1;
  private clock = 0;
  private leaving = false;

  constructor(scene: Phaser.Scene, at: Layout) {
    this.scene = scene;
    this.at = at;
    const { x, y, step } = at.tray;
    const key = `rush-tray-${step}`;
    registerSprite(scene, key, trayTop(step * TRAY + 16));
    registerSprite(scene, 'rush-glass-half', glasses.half);
    const board = scene.add.image(x - 8, y - 12, key).setOrigin(0).setDepth(12);
    this.glasses = Array.from({ length: TRAY }, (_, i) => scene.add.image(x + this.middle(i), y + FOOT, 'rush-glass-half', 0).setOrigin(0.5, 1).setDepth(13));
    this.images = [board, ...this.glasses];
    this.kettle = scene.add.image(0, 0, 'rush-kettle', 0).setOrigin(0).setDepth(15);
    this.stream = scene.add.graphics().setDepth(14);
    for (const image of this.images) image.setData('x', image.x);
  }

  private middle(i: number): number {
    return Math.round((i + MOUTH / 2) * this.at.tray.step);
  }

  /** Slides in from the right, and out to the left with everybody’s thanks. */
  update(dt: number, tray: Tray | null, pouring: boolean, dust: Dust): boolean {
    this.clock += dt;
    if (!tray) this.leaving = true;
    this.slide = this.leaving ? this.slide - dt * 2.2 : Math.max(0, this.slide - dt * 1.6);
    const off = Math.round(this.slide * Math.abs(this.slide) * this.at.w * 1.1);
    for (const image of this.images) image.x = image.getData('x') + off;
    this.stream.clear();
    this.kettle.setVisible(!this.leaving);
    if (tray) this.pour(tray, pouring, dust);
    if (this.slide > -1.1) return true;
    this.destroy();
    return false;
  }

  private pour(tray: Tray, pouring: boolean, dust: Dust): void {
    const { x, y, step } = this.at.tray;
    const spout = Math.round(x + tray.at * step);
    const top = y - 46;
    this.kettle.setFrame(pouring ? 1 : 0).setPosition(pouring ? spout - 2 : spout - 5, top - 34 + Math.round(Math.sin(this.clock * 8)));
    this.glasses.forEach((glass, i) => glass.setFrame(Math.round(Math.min(1, tray.fills[i]) * LEVELS * 0.56)));
    if (!pouring) return;
    const to = tray.glass === null ? y + 2 : y - 6 - Math.round(tray.fills[tray.glass] * 10);
    this.stream.fillStyle(0xa8672f).fillRect(spout - 1, top - 2, 3, to - top + 2).fillStyle(0xe0a45e).fillRect(spout - 1, top - 2, 1, to - top + 2);
    if (Math.random() < 0.5) dust.splash(spout, to, 1);
  }

  /** The glass that has just been filled. */
  spot(i: number): { x: number; y: number } {
    return { x: this.glasses[i].x, y: this.glasses[i].y - 22 };
  }

  destroy(): void {
    for (const image of [...this.images, this.kettle, this.stream]) image.destroy();
  }

  bounce(i: number): void {
    const glass = this.glasses[i];
    glass.setScale(1.15, 0.85);
    this.scene.tweens.add({ targets: glass, scaleX: 1, scaleY: 1, duration: 180, ease: 'Back.easeOut' });
  }
}
