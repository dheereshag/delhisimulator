import type Phaser from 'phaser';
import { placeRect } from '../../art/airport/plan.ts';
import type { Rect } from '../../map.ts';
import { DEPTH_GLOW, DEPTH_SHADE } from '../depth.ts';
import type { World } from '../world.ts';

const DARK = 0.5;
const PANES = 0.72;

/** The hall is lit all night. Only what lies outside its glass gets dark, and there stand two rows of lamps. */
export class Night {
  private readonly shade: Phaser.GameObjects.Graphics;
  private readonly panes: Phaser.GameObjects.Graphics;
  private readonly lamps: Phaser.GameObjects.Image[];

  constructor(world: World, rect: Rect, windows: readonly Rect[] = []) {
    const [x, y, w, h] = placeRect(rect);
    this.shade = world.scene.add.graphics().setDepth(DEPTH_SHADE).fillStyle(0x0b1030).fillRect(x, y, w, h).setAlpha(0);
    // Behind the glass, and so below everybody who stands in front of it.
    this.panes = world.scene.add.graphics().setDepth(1.1).fillStyle(0x0b1030).setAlpha(0);
    for (const pane of windows) this.panes.fillRect(...placeRect(pane) as [number, number, number, number]);
    this.lamps = [0.2, 0.55, 0.9].map(share => world.glow(x + w * 0.72, y + h * share, 1.4, { tint: 0xffd9a0, always: true }).setDepth(DEPTH_GLOW));
  }

  light(day: number): void {
    this.shade.setAlpha(DARK * (1 - day));
    this.panes.setAlpha(PANES * (1 - day));
    for (const lamp of this.lamps) lamp.setAlpha(0.5 * (1 - day));
  }

  destroy(): void {
    this.shade.destroy();
    this.panes.destroy();
    for (const lamp of this.lamps) lamp.destroy();
  }
}
