import Phaser from 'phaser';
import { mixColor, toColor, type Rgb } from '../../light.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { World } from '../world.ts';
import type { Climate, Part } from './climate.ts';
import { murk, type Lens } from './lens.ts';

const FULL = 4000;

/** What Canvas gets instead of the shader: one flat wash for the hour and one for whatever is in the air. */
export class Veil implements Part {
  private readonly lens: Lens;
  private readonly mood: Phaser.GameObjects.Graphics;
  private readonly murk: Phaser.GameObjects.Graphics;

  constructor({ scene }: World, lens: Lens) {
    this.lens = lens;
    const sheet = (): Phaser.GameObjects.Graphics => scene.add.graphics().setScrollFactor(0).setDepth(DEPTH_AIR + 5);
    this.mood = sheet().setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.murk = sheet();
  }

  update(_dt: number, climate: Climate): void {
    const { gain } = climate.light.grade;
    const top = Math.max(...gain);
    this.wash(this.mood, toColor(gain.map(value => value / top) as unknown as Rgb), 0.45 + 0.55 * climate.outside);
    const { color, density } = murk(climate);
    const { flash } = this.lens;
    this.wash(this.murk, mixColor(color, 0xffffff, flash), Math.max(flash * 0.7, density * 0.5 * climate.outside));
  }

  private wash(sheet: Phaser.GameObjects.Graphics, color: number, alpha: number): void {
    sheet.clear().fillStyle(color, alpha).fillRect(0, 0, FULL, FULL);
  }
}
