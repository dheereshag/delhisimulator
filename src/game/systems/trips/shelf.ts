import type Phaser from 'phaser';
import { paintShelf, SHELF } from '../../art/trips/shelf.ts';
import type { TripId } from '../../life/outings/places.ts';
import type { World } from '../world.ts';

/** In his room, low on the wall under the almanac, where nothing else hangs. */
const AT = { x: 83, y: 99, depth: 1.55 } as const;
const KEY = 'trips-shelf';

/** Goes up with the first thing he brings home. */
export class Shelf {
  private image: Phaser.GameObjects.Image | null = null;
  private shown = '';

  constructor(private readonly world: World) {
    this.refresh();
  }

  refresh(): void {
    const { souvenirs } = this.world.state.life.outings;
    const now = souvenirs.join();
    if (now === this.shown) return;
    this.shown = now;
    const { scene } = this.world;
    const texture = scene.textures.exists(KEY) ? scene.textures.get(KEY) as Phaser.Textures.CanvasTexture : scene.textures.createCanvas(KEY, SHELF.w, SHELF.h)!;
    texture.getContext().putImageData(new ImageData(paintShelf(souvenirs as TripId[]).data, SHELF.w, SHELF.h), 0, 0);
    texture.refresh();
    this.image ??= scene.add.image(AT.x, AT.y, KEY).setOrigin(0.5, 1).setDepth(AT.depth);
  }
}
