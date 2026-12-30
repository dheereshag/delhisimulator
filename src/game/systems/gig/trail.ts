import type Phaser from 'phaser';
import { laneAlong, lengthOf } from '../../life/gig/roads.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';
import { inLane, wayTo } from './way.ts';

const CRUMBS = 11;
const SPACING = 24;
const PACE = 34;
/** Close enough to see the door, or to be through the mouth of the lane. */
const ARRIVED = { there: 70, halfway: 14 } as const;

/** The app's directions: a pin that bounces over the place, or over the mouth of the lane, and crumbs that run towards it. */
export class Trail {
  private readonly world: World;
  private readonly crumbs: Phaser.GameObjects.Image[];
  private readonly pin: Phaser.GameObjects.Image;
  private clock = 0;

  constructor(world: World) {
    this.world = world;
    this.crumbs = Array.from({ length: CRUMBS }, () => world.scene.add.image(0, 0, 'zaldi-crumb', 0).setDepth(2.9).setVisible(false));
    this.pin = world.scene.add.image(0, 0, 'zaldi-pin', 0).setOrigin(0.5, 1).setDepth(DEPTH_GLOW).setVisible(false);
  }

  update(dt: number, target: (Point & { pin: number }) | null): void {
    this.clock += dt;
    const { player } = this.world;
    const way = target && wayTo(player, target);
    const end = way?.at(-1);
    const reach = end?.x === target?.x && end?.y === target?.y ? ARRIVED.there : ARRIVED.halfway;
    const far = !!end && Math.hypot(player.x - end.x, player.y - end.y) > reach;
    this.pin.setVisible(far);
    if (far) this.pin.setFrame(target!.pin).setPosition(end.x, end.y - 32 - Math.round(Math.abs(Math.sin(this.clock * 3.4)) * 5));
    this.scatter(far ? way : null);
  }

  private scatter(way: Point[] | null): void {
    const run = (this.clock * PACE) % SPACING;
    const length = way ? lengthOf(way) : 0;
    // There is only one side to a lane as wide as a handlebar.
    const side = inLane(this.world.player) ? 0 : undefined;
    this.crumbs.forEach((crumb, i) => {
      const along = 26 + run + i * SPACING;
      const at = way && laneAlong(way, along, length, side);
      crumb.setVisible(!!at);
      if (!at) return;
      // Fades in at the near end and out at the far one, so that nothing pops.
      crumb.setPosition(at.x, at.y).setRotation(at.angle).setAlpha(Math.min(1, (run + i * SPACING) / SPACING, (CRUMBS - i - run / SPACING) / 3));
    });
  }

  destroy(): void {
    for (const crumb of this.crumbs) crumb.destroy();
    this.pin.destroy();
  }
}
