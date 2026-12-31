import { TRIPS, type TripId } from '../../life/outings/places.ts';
import type { World } from '../world.ts';

/** How far down the street his eyes go, and how long they stay there. */
const FAR = 300;
const TAKES = 3.8;

/** The first time anywhere he stops at the top of the stairs, and so does the picture. Any key moves him on. */
export class FirstLook {
  private left = TAKES;

  constructor(private readonly world: World, place: TripId) {
    world.occupy(true);
    world.audio.cue('quest', { volume: 0.08 });
    world.speak(TRIPS[place].first, 6500);
    world.scene.input.keyboard!.on('keydown', this.enough, this);
  }

  private enough({ repeat }: KeyboardEvent): void {
    if (!repeat) this.left = 0;
  }

  /** False when he has seen enough. The street pulls the picture back by itself. */
  update(dt: number): boolean {
    this.left -= dt;
    if (this.left > 0) this.world.scene.cameras.main.followOffset.x -= FAR * Math.min(1, dt * 3);
    else this.end();
    return this.left > 0;
  }

  end(): void {
    this.world.scene.input.keyboard?.off('keydown', this.enough, this);
    this.world.occupy(false);
  }
}
