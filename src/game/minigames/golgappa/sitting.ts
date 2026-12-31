import type Phaser from 'phaser';
import type { Lifter } from '../../art/gym/body.ts';
import { Clay } from '../../art/gym/clay.ts';
import { add, mid, scale, sub, type Vec } from '../../art/gym/vec.ts';
import { paintEater, PLACES, SEAT, type Eating } from '../../art/treats/eater.ts';
import { ease } from '../gym/drill.ts';
import type { Eater } from './contest.ts';

/** How long a hand stays at a mouth, which is longer than it takes to eat. */
const SWALLOW = 0.26;
const CHEW = 0.5;
/** Hands are quick here. */
const QUICK = 24;

/** One person at the counter, drawn again whenever something about them has moved. */
export class Sitting {
  readonly image: Phaser.GameObjects.Image;
  private readonly clay = new Clay(SEAT.w, SEAT.h, SEAT.foot[0], SEAT.foot[1], { yaw: 0, pitch: 0.12 });
  private readonly blank = new Clay(SEAT.w, SEAT.h, SEAT.foot[0], SEAT.foot[1], { yaw: 0, pitch: 0.12 });
  private readonly data = new ImageData(SEAT.w, SEAT.h);
  private readonly out = new Uint32Array(this.data.data.buffer);
  private readonly texture: Phaser.Textures.CanvasTexture;
  private hand: Vec = PLACES.side;
  private back = 0;
  private bitten = 9;
  private clock = Math.random() * 4;

  constructor(scene: Phaser.Scene, key: string, private readonly who: Lifter, private readonly turn: number, x: number, floor: number, depth: number) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    this.texture = scene.textures.createCanvas(key, SEAT.w, SEAT.h)!;
    this.image = scene.add.image(x - SEAT.foot[0], floor - SEAT.foot[1], key).setOrigin(0).setDepth(depth);
  }

  bite(): void {
    this.bitten = 0;
  }

  private target(eater: Eater): Vec {
    if (this.bitten < SWALLOW) return PLACES.mouth;
    const { hand } = eater;
    if (hand.doing === 'dipping') return add(PLACES[hand.pot], scale(sub(PLACES.air, PLACES[hand.pot]), 0.06 * Math.sin(this.clock * 20)));
    return hand.doing === 'ready' ? PLACES.air : hand.doing === 'holding' ? PLACES.leaf : PLACES.side;
  }

  step(dt: number, eater: Eater): void {
    this.clock += dt;
    this.bitten += dt;
    this.hand = mid(this.hand, this.target(eater), 1 - Math.exp(-QUICK * dt));
    this.back = ease(this.back, this.bitten < SWALLOW ? 1 : 0, 16, dt);
  }

  draw(eater: Eater, mood: 'calm' | 'won' | 'lost' = 'calm'): void {
    const chewing = this.bitten > SWALLOW && this.bitten < SWALLOW + CHEW && Math.floor(this.bitten * 12) % 2 === 0;
    const pose: Eating = {
      hand: this.hand, back: this.back, turn: this.turn, breath: 0.4 + 0.3 * Math.sin(this.clock * (2 + 4 * eater.heat)),
      mouth: eater.frozen > 0 || this.bitten < SWALLOW ? 'open' : chewing ? 'grit' : mood === 'won' ? 'smile' : eater.heat > 0.7 ? 'grit' : 'shut',
      flush: Math.max(0, eater.heat - 0.3) * 1.5, blink: this.bitten < SWALLOW || this.clock % 3.1 < 0.12 || mood === 'lost',
      fan: eater.frozen > 0 ? this.clock : undefined,
    };
    paintEater(this.clay.begin(this.blank), this.who, pose);
    this.clay.onto(this.out);
    this.texture.getContext().putImageData(this.data, 0, 0);
    this.texture.refresh();
  }

  /** Where something in the picture is on the screen. */
  at(place: Vec): { x: number; y: number } {
    const { x, y } = this.clay.pixel(place);
    return { x: this.image.x + x, y: this.image.y + y };
  }

  get fingers(): { x: number; y: number } {
    return this.at(this.hand);
  }
}
