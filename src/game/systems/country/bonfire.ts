import type Phaser from 'phaser';
import { place, SPOTS } from '../../art/country/plan.ts';
import { DEPTH_CEILING } from '../depth.ts';
import type { Point } from '../world.ts';
import type { Who } from './cast.ts';
import type { Figure } from './figure.ts';
import type { Land } from './land.ts';
import { PIECES } from './painter.ts';

const { fire: FIRE } = SPOTS;
/** Where people stand round a fire. */
const ROUND: readonly Point[] = [
  { x: 280, y: 716 }, { x: 296, y: 704 }, { x: 322, y: 702 }, { x: 342, y: 712 }, { x: 352, y: 732 }, { x: 344, y: 752 }, { x: 270, y: 738 }, { x: 278, y: 756 }, { x: 366, y: 716 }, { x: 372, y: 744 }, { x: 258, y: 752 }, { x: 384, y: 728 },
];
const FLAGS: readonly Point[] = [{ x: 250, y: 706 }, { x: 384, y: 712 }];

/** The fire in front of his house, the flags above it, and everybody round it. */
export class Bonfire {
  /** His own place in the circle. */
  readonly me: Point = { x: 312, y: 762 };
  private readonly flames: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly flags: { setVisible(on: boolean): unknown }[];
  private clock = 0;

  constructor(private readonly land: Land) {
    const { world, stage } = land;
    const { x, y } = place(FIRE);
    this.flames = world.scene.add.image(x, y, PIECES, 'bonfire:0').setOrigin(0.5, 1).setDepth(y).setVisible(false);
    this.glow = world.glow(x, y - 12, 1.6, { tint: 0xffa050, always: true }).setVisible(false);
    this.flags = FLAGS.map(at => stage.piece('bunting', at).setDepth(DEPTH_CEILING).setVisible(false));
  }

  get burning(): boolean { return this.flames.visible; }

  gather(who: readonly Who[]): Figure[] {
    return who.map((id, i) => {
      const at = ROUND[i % ROUND.length];
      return this.land.folk.borrow(id).put(at).stand(null, at.x < FIRE.x ? 'right' : 'left');
    });
  }

  light(on: boolean): void {
    for (const thing of [this.flames, this.glow, ...this.flags]) thing.setVisible(on);
  }

  update(dt: number): void {
    this.clock += dt;
    this.flames.setFrame(`bonfire:${Math.floor(this.clock * 8) % 3}`).setOrigin(0.5, 1);
    this.glow.setAlpha(0.6 + Math.sin(this.clock * 9) * 0.08);
  }
}
