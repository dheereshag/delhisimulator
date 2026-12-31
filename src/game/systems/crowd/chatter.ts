import type Phaser from 'phaser';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { bubble } from '../../art/landmarks/bubble.ts';
import { SCENES } from '../../city/cast.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point } from '../world.ts';

const CHATTER_ATLAS = 'chatter';
const HEAD = 25;
const LASTS = 2.8;
const POP = 0.14;

/** Everything anybody may say has been drawn before the scene starts. */
export function registerChatter(scene: Phaser.Scene): void {
  registerAtlas(scene, CHATTER_ATLAS, Object.fromEntries(SCENES.flatMap(({ calls = [] }) => calls.map(words => [words, bubble(words)]))), 512);
}

interface Line { image: Phaser.GameObjects.Image; age: number }

/** Small bubbles over people who are not talking to him. */
export class Chatter {
  private readonly lines: Line[];

  constructor(scene: Phaser.Scene) {
    this.lines = Array.from({ length: 3 }, () => ({ image: scene.add.image(0, 0, CHATTER_ATLAS).setOrigin(0.5, 1).setDepth(DEPTH_GLOW + 1).setVisible(false), age: LASTS }));
  }

  say(words: string, at: Point): void {
    const line = this.lines.find(({ age }) => age >= LASTS);
    if (!line) return;
    line.age = 0;
    line.image.setFrame(words + ':0').setOrigin(0.5, 1).setPosition(Math.round(at.x), Math.round(at.y) - HEAD).setVisible(true);
  }

  update(dt: number): void {
    for (const line of this.lines) {
      if (line.age >= LASTS) continue;
      line.age += dt;
      const { image, age } = line;
      image.setAlpha(Math.min(1, age / POP, (LASTS - age) / 0.4)).setVisible(age < LASTS);
    }
  }
}
