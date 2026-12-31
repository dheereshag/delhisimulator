import type Phaser from 'phaser';
import { terraceProps } from '../../art/terrace/props.ts';
import { frontWall, roof, ROOF, stairHead } from '../../art/terrace/roof.ts';
import { registerSprite } from '../../textures.ts';
import type { World } from '../world.ts';
import { at, EDGE, PLAN } from './spots.ts';

export type Prop = keyof typeof terraceProps;

/** Puts a thing on the roof by its feet. A `fleeting` shadow comes and goes with the thing. */
export function put(world: World, prop: Prop, { x, y }: { x: number; y: number }, shade: boolean | 'fleeting' = true): Phaser.GameObjects.Image {
  registerSprite(world.scene, 'terrace-' + prop, terraceProps[prop]);
  const spot = at(x, y);
  const image = world.scene.add.image(spot.x, spot.y, 'terrace-' + prop, 0).setOrigin(0.5, 1).setDepth(spot.y);
  if (shade) world.shadow(image, shade === 'fleeting');
  return image;
}

export function wallAt(world: World, x: number, y: number, w: number, h: number): void {
  const corner = at(x, y);
  world.addWall([corner.x, corner.y, w, h]);
}

/** Everything that never moves: floor, walls, tanks, the room over the stairs. */
export class Stage {
  constructor(world: World) {
    const { scene } = world;
    registerSprite(scene, 'terrace-roof', roof);
    registerSprite(scene, 'terrace-front', frontWall);
    registerSprite(scene, 'terrace-stairs', stairHead);
    scene.add.image(EDGE.left, EDGE.top, 'terrace-roof').setOrigin(0).setDepth(0.8);
    scene.add.image(EDGE.left, EDGE.top + ROOF.front, 'terrace-front').setOrigin(0).setDepth(EDGE.bottom);
    const head = at(PLAN.stairs.x, PLAN.stairs.y);
    scene.add.image(head.x, head.y, 'terrace-stairs').setOrigin(0.5, 1).setDepth(head.y - 1);
    for (const x of [48, 84]) put(world, 'tank', { x, y: 90 }, false).setDepth(head.y - 0.5);
    put(world, 'tank', PLAN.tap);
    put(world, 'junk', PLAN.junk);
    this.walls(world);
    const bulb = at(PLAN.stairs.x - 14, PLAN.stairs.y - 54);
    world.glow(bulb.x, bulb.y + 14, 0.9);
  }

  private walls(world: World): void {
    const { w, h, wall, floor, front, side } = ROOF;
    const { stairs, tap, junk } = PLAN;
    wallAt(world, 0, wall, w, floor - wall + 5);
    wallAt(world, 0, front, w, h - front);
    wallAt(world, 0, floor, side, h - floor);
    wallAt(world, w - side, floor, side, h - floor);
    wallAt(world, stairs.x - stairHead.w / 2, floor, stairHead.w, stairs.y - floor);
    wallAt(world, tap.x - 12, tap.y - 9, 24, 9);
    wallAt(world, junk.x - 20, junk.y - 10, 40, 10);
  }
}
