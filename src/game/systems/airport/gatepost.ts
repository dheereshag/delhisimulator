import type Phaser from 'phaser';
import { HALL, placeRect } from '../../art/airport/plan.ts';
import { past, type Step } from '../../life/flights/state.ts';
import type { World } from '../world.ts';

/** Between the booths, too, one only gets through with a stamp. */
export class Gatepost {
  private body: Phaser.Physics.Arcade.StaticBody | null = null;

  constructor(private readonly world: World, x: number, private readonly step: Step) {
    if (!past(world.state, step)) this.body = world.addWall(placeRect([x, HALL.wall, 6, HALL.foot - HALL.wall]));
  }

  update(): void {
    if (this.body && past(this.world.state, this.step)) this.destroy();
  }

  destroy(): void {
    if (this.body) this.world.removeWall(this.body);
    this.body = null;
  }
}
