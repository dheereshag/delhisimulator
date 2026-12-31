import type Phaser from 'phaser';
import { lunchSign, tokenBoard } from '../../../art/passport/hall.ts';
import { place, WINDOWS } from '../../../art/passport/plan.ts';
import { STEPS, type Step } from '../../../life/papers.ts';
import { showing, written } from '../../../life/papers/token.ts';
import { canvas } from '../../../minigames/gym/picture.ts';
import type { World } from '../../world.ts';

/** Next to each window, where the camera can see it from the chairs. Counter C has hers on this side of her wall. */
const HANG: Record<Step, { x: number; y: number }> = { A: { x: WINDOWS.A.x + 68, y: 86 }, B: { x: WINDOWS.B.x + 68, y: 86 }, C: { x: 444, y: 63 } };

/** Three black boards with red numbers, and one small sign that says LUNCH. */
export class Boards {
  private readonly images = new Map<Step, Phaser.GameObjects.Image>();
  private readonly sign: Phaser.GameObjects.Image;
  private shown = '';

  constructor(private readonly world: World) {
    const { scene } = world;
    this.redraw();
    for (const step of STEPS) {
      const { x, y } = place(HANG[step]);
      this.images.set(step, scene.add.image(x, y, 'passport-board-' + step).setOrigin(0.5, 1).setDepth(1.2));
    }
    const { x, y } = place({ x: WINDOWS.B.x, y: 92 });
    this.sign = scene.add.image(x, y, canvas(scene, 'passport-lunch', lunchSign())).setOrigin(0.5, 1).setDepth(place(WINDOWS.B).y + 0.5).setVisible(false);
  }

  private redraw(): void {
    const { scene, state } = this.world;
    const boards = STEPS.map(step => ({ step, ...showing(state, step) }));
    const shown = JSON.stringify(boards);
    if (shown === this.shown) return;
    if (this.shown) this.world.audio.cue('tick', { volume: 0.03, rate: 0.7 });
    this.shown = shown;
    for (const { step, number, mine } of boards) canvas(scene, 'passport-board-' + step, tokenBoard(step, written(number), mine));
  }

  update(eating: boolean): void {
    this.redraw();
    this.sign.setVisible(eating);
  }

  destroy(): void {
    for (const image of this.images.values()) image.destroy();
    this.sign.destroy();
  }
}
