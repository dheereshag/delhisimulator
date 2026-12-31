import type Phaser from 'phaser';
import { oddments } from '../../art/garage/fronts.ts';
import { showpiece } from '../../art/garage/stamp.ts';
import { CAR_HEADINGS, carSheet } from '../../art/garage/cars.ts';
import { RIDER_HEADINGS } from '../../art/rider.ts';
import { headingFrame } from '../../art/voxel.ts';
import { modelOf, paintOf, type ModelId } from '../../life/garage/catalogue.ts';
import type { Owned } from '../../life/garage.ts';
import { drawnSheet, oldScooterTexture, registerSprite } from '../../textures.ts';
import type { Point, Spot, World } from '../world.ts';

const turn = (model: ModelId, heading: number): number => headingFrame(heading, modelOf(model).wheels === 4 ? CAR_HEADINGS : RIDER_HEADINGS);

/** Something with wheels and nobody on it, standing somewhere. */
export class Standing {
  readonly image: Phaser.GameObjects.Image;
  private heading: number;

  constructor(private readonly world: World, readonly model: ModelId, private paint: number, { x, y }: Point, heading: number, worn = false) {
    this.heading = heading;
    this.image = world.scene.add.image(x, y, this.texture(worn), turn(model, heading)).setDepth(y);
    world.shadow(this.image, true);
  }

  private texture(worn = false): string {
    const { scene, state } = this.world;
    if (this.model === 'step') return oldScooterTexture(scene, state, 'parked');
    const key = `standing-${this.model}-${this.paint}${worn ? '-worn' : ''}`;
    const draw = () => worn ? carSheet(this.model, { paint: paintOf(this.model, this.paint).color, scratched: true }, ['level']) : showpiece(this.model, this.paint);
    return drawnSheet(scene, key, draw);
  }

  repaint(paint: number): void {
    this.paint = paint;
    this.image.setTexture(this.texture(), turn(this.model, this.heading));
  }

  face(heading: number): void {
    this.heading = heading;
    this.image.setFrame(turn(this.model, heading));
  }

  spin(by: number): void {
    this.face(this.heading + by);
  }
}

/** How one of his own looks from outside. */
export const standingOf = (world: World, { model, paint, scratches, heading }: Owned, at: Point): Standing =>
  new Standing(world, model, paint, at, heading, scratches > 0 && modelOf(model).wheels === 4);

export function oddment(world: World, id: keyof typeof oddments, { x, y }: Point): Phaser.GameObjects.Image {
  registerSprite(world.scene, `garage-${id}`, oddments[id]);
  return world.scene.add.image(x, y, `garage-${id}`).setOrigin(0.5, 1).setDepth(y);
}

/** Everything one scene has put into the world, to be taken away together. */
export class Clutter {
  private readonly images: Phaser.GameObjects.GameObject[] = [];
  private readonly spots: Spot[] = [];
  private readonly walls: Phaser.Physics.Arcade.StaticBody[] = [];

  constructor(private readonly world: World) {}

  image<T extends Phaser.GameObjects.GameObject>(image: T): T {
    this.images.push(image);
    return image;
  }

  spot(spot: Spot): Spot {
    this.spots.push(this.world.addSpot(spot));
    return spot;
  }

  wall(x: number, y: number, w: number, h: number): void {
    this.walls.push(this.world.addWall([x, y, w, h]));
  }

  clear(): void {
    for (const spot of this.spots.splice(0)) this.world.removeSpot(spot);
    for (const wall of this.walls.splice(0)) this.world.removeWall(wall);
    for (const image of this.images.splice(0)) image.destroy();
  }
}
