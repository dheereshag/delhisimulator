import type Phaser from 'phaser';
import { registerSprite } from '../../textures.ts';
import { cueSign, CUE_FRAMES, CUES_OF_KEYS } from './art.ts';
import type { Point } from './flight.ts';
import type { Cue } from './lesson.ts';

/** Shows a beginner what to press, right where he is looking: by his kite, or by the fight. */
export class Coach {
  private readonly sign: Phaser.GameObjects.Sprite;
  private time = 0;

  constructor(scene: Phaser.Scene) {
    registerSprite(scene, 'kite-cue', cueSign);
    this.sign = scene.add.sprite(0, 0, 'kite-cue', 0).setDepth(41).setVisible(false);
  }

  /** The picture goes down and up like a key, except the open hand, which has nothing to press. */
  update(dt: number, cue: Cue | null, { x, y }: Point, mouse: boolean): void {
    this.time += dt;
    this.sign.setVisible(!!cue);
    if (!cue) return;
    const pressed = cue !== 'rest' && this.time % 0.7 < 0.3;
    this.sign.setFrame(CUE_FRAMES[cue] + (mouse ? CUES_OF_KEYS : 0)).setPosition(Math.round(x), Math.round(y) + Number(pressed));
  }
}
