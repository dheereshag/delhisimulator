import type Phaser from 'phaser';
import { BUST, paintHim, paintWoman, REST, type Pose } from '../../art/dating/bust.ts';
import type { Clothes } from '../../art/dating/wardrobe.ts';
import { Pix } from '../../art/pix.ts';
import type { Figure } from '../../life/body.ts';
import type { FaceMood } from '../../life/dating/script.ts';
import type { WomanId } from '../../life/dating/state.ts';
import { canvas } from '../gym/picture.ts';

export type Who = { her: WomanId; clothes: Clothes } | { him: Figure };
const FRAME = 1 / 12;
const STEPS = 12;

/** One of the two of them from the waist up: breathing, blinking, and looking at somebody or away. */
export class Actor {
  readonly image: Phaser.GameObjects.Image;
  readonly key: string;
  face: FaceMood = 'calm';
  /** Seconds for which the mouth still moves. */
  talking = 0;
  /** Where the eyes and shoulders are going, in radians; positive is to our right. */
  toward: { yaw: number; look: number; nod: number };
  private readonly now: { yaw: number; look: number; nod: number };
  private clock = Math.random() * 3;
  private blinkAt = 1 + Math.random() * 3;
  private since = 0;
  private shown = '';

  constructor(private readonly scene: Phaser.Scene, private readonly who: Who, x: number, y: number, depth: number, yaw: number) {
    this.key = 'date-' + ('her' in who ? 'her' : 'him');
    this.toward = { yaw, look: 0, nod: 0 };
    this.now = { ...this.toward };
    this.draw({ ...REST, yaw });
    this.image = scene.add.image(x, y, this.key).setOrigin(0.5, 1).setScale(2).setDepth(depth);
  }

  private draw(pose: Pose): void {
    const key = JSON.stringify(pose);
    if (key === this.shown) return;
    this.shown = key;
    const p = new Pix(BUST.w, BUST.h);
    if ('her' in this.who) paintWoman(p, 0, 0, this.who.her, this.who.clothes, pose);
    else paintHim(p, 0, 0, this.who.him, pose);
    canvas(this.scene, this.key, p);
  }

  /** Eases towards wherever it is looking, twelve times a second. */
  update(dt: number): void {
    this.clock += dt;
    this.talking = Math.max(0, this.talking - dt);
    this.since += dt;
    if (this.since < FRAME) return;
    this.since = 0;
    for (const key of ['yaw', 'look', 'nod'] as const) this.now[key] += (this.toward[key] - this.now[key]) * 0.35;
    if (this.clock > this.blinkAt + 0.14) this.blinkAt = this.clock + 1.6 + Math.random() * 3.4;
    const step = (value: number): number => Math.round(value * STEPS) / STEPS;
    this.draw({
      yaw: step(this.now.yaw), look: step(this.now.look), nod: Math.round(this.now.nod), breath: Math.round((Math.sin(this.clock * 1.7) + 1) * 1.5) / 3,
      blink: this.clock > this.blinkAt, talk: this.talking > 0 && Math.floor(this.clock * 7) % 2 === 0, face: this.face,
    });
  }
}
