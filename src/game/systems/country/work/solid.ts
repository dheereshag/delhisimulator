import type Phaser from 'phaser';
import type { Point, World } from '../../world.ts';

/** While he is busy the scene does not move him, so whatever he steers has to notice walls by itself. */
export function hitsWall({ walls }: World, { x, y }: Point, half: number, tall = half): boolean {
  return walls.getChildren().some(({ body }) => {
    const { enable, left, right, top, bottom } = body as Phaser.Physics.Arcade.StaticBody;
    return enable && x + half > left && x - half < right && y + tall > top && y - tall < bottom;
  });
}
