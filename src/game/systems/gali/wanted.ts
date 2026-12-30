import { sidestep } from '../../art/gali/plan.ts';
import type { Rect } from '../../map.ts';
import type { Point, World } from '../world.ts';

/** Arrow keys and WASD. */
const KEYS = { left: [37, 65], up: [38, 87], right: [39, 68], down: [40, 83] } as const;
const SHUFFLE = 34;
/** Nothing further away than this can be what he is leaning on. */
const REACH = 60;

/** Which way he is leaning, whether or not anything lets him. A blocked body has no speed to read. */
export function wanted(world: World): Point {
  const { keys } = world.scene.input.keyboard!;
  const held = (codes: readonly number[]): number => Number(codes.some(code => keys[code]?.isDown));
  return { x: held(KEYS.right) - held(KEYS.left), y: held(KEYS.down) - held(KEYS.up) };
}

function solidsNear({ walls }: World, { x, y, right, bottom }: Phaser.Physics.Arcade.Body): Rect[] {
  return walls.getChildren().map(({ body }) => body as Phaser.Physics.Arcade.StaticBody)
    .filter(body => body.enable && body.x < right + REACH && body.right > x - REACH && body.y < bottom + REACH && body.bottom > y - REACH)
    .map(body => [body.x, body.y, body.width, body.height]);
}

/** Handlebars and elbows catch on everything in a lane this narrow. He shifts over, as anybody would. */
export function easeRound(world: World, dt: number): void {
  const { player } = world;
  const body = player.body as Phaser.Physics.Arcade.Body;
  if (!world.free || body.blocked.none) return;
  const { x, y } = sidestep([body.x, body.y, body.width, body.height], wanted(world), solidsNear(world, body));
  player.setPosition(player.x + x * SHUFFLE * dt, player.y + y * SHUFFLE * dt);
}
