import type Phaser from 'phaser';
import { caseLid, INSIDE } from '../../art/airport/suitcase.ts';
import { BAGS } from '../../life/flights/packing.ts';
import { CELL } from '../../art/airport/things.ts';
import { registerSprite } from '../../textures.ts';

const CENTER = { x: INSIDE.case.x + BAGS.case.w * CELL / 2, y: INSIDE.case.y + BAGS.case.h * CELL / 2 };
const RISE = 30;
const ZIP = 0.62;

/** He sits on it. It pushes back as hard as it is full, and the zip only runs while he wins. */
export class Lid {
  private readonly image: Phaser.GameObjects.Image;
  private readonly him: Phaser.GameObjects.Image;
  private readonly zip: Phaser.GameObjects.Graphics;
  private open = 1;
  private held = 0;
  private air = 0;
  closed = 0;

  constructor(scene: Phaser.Scene, outfit: string, private readonly full: number) {
    registerSprite(scene, 'packing-lid', caseLid);
    this.image = scene.add.image(CENTER.x, CENTER.y - RISE, 'packing-lid').setDepth(30);
    this.zip = scene.add.graphics().setDepth(31);
    this.him = scene.add.image(CENTER.x, CENTER.y - 40, `aman-${outfit}`, 0).setOrigin(0.5, 1).setScale(3).setDepth(32);
  }

  /** True when his weight arrives. */
  jump(): boolean {
    if (this.air > 0) return false;
    this.air = 0.3;
    this.held = 1.05 - this.full * 0.62;
    return true;
  }

  /** True once it is shut all the way round. */
  update(dt: number): boolean {
    this.air = Math.max(0, this.air - dt);
    if (this.air > 0) this.open = Math.max(0, this.open - dt * 6);
    else if ((this.held -= dt) < 0) this.open = Math.min(0.25 + this.full * 0.75, this.open + dt * (1 + this.full * 3));
    if (this.open < 0.15) this.closed = Math.min(1, this.closed + dt * ZIP);
    this.draw();
    return this.closed >= 1;
  }

  private draw(): void {
    const top = CENTER.y - this.open * RISE;
    const hop = Math.sin(this.air / 0.3 * Math.PI) * 22;
    this.image.setY(top).setRotation(this.open * 0.05);
    this.him.setPosition(CENTER.x, top + 6 - hop).setScale(3, 3 - this.open * 0.2);
    this.zip.clear().fillStyle(0x1d1719).fillRect(CENTER.x - 74, CENTER.y + 58, 148, 6).fillStyle(0xf0c04a).fillRect(CENTER.x - 73, CENTER.y + 59, 146 * this.closed, 4);
  }
}
