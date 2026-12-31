import type Phaser from 'phaser';
import { bake } from '../../textures.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Run } from './run.ts';

const KEY = 'mission-dark';
/** Drawn at a quarter of its size, so that the edge of the light is made of squares like everything else. */
const [WIDE, HIGH, COARSE, HOLE] = [220, 150, 4, 17] as const;

function paint(ctx: CanvasRenderingContext2D): void {
  for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) {
    const far = Math.hypot(x - WIDE / 2, (y - HIGH / 2) * 1.25);
    const share = Math.max(0, Math.min(1, (far - HOLE * 0.55) / (HOLE * 0.75)));
    ctx.fillStyle = `rgba(8, 8, 22, ${Math.round(share * 4) / 4 * 0.8})`;
    ctx.fillRect(x, y, 1, 1);
  }
}

/** Night without a single lamp, except for the torch in his hand. Returns where it points. */
export function torch(run: Run): { x: number; y: number } {
  const { scene, player } = run.world;
  bake(scene, KEY, WIDE, HIGH, paint);
  const image: Phaser.GameObjects.Image = scene.add.image(player.x, player.y, KEY).setScale(COARSE).setDepth(DEPTH_GLOW + 1);
  run.things.dark = image;
  run.carried.add('dark');
  const at = { x: player.x, y: player.y };
  let [dx, dy, lastX, lastY] = [0, 1, player.x, player.y];
  run.every(dt => {
    if (Math.hypot(player.x - lastX, player.y - lastY) > 0.2) [dx, dy] = [player.x - lastX, player.y - lastY];
    [lastX, lastY] = [player.x, player.y];
    const far = Math.hypot(dx, dy) || 1;
    const goal = { x: player.x + dx / far * 34, y: player.y - 8 + dy / far * 26 };
    const share = Math.min(1, dt * 7);
    at.x += (goal.x - at.x) * share;
    at.y += (goal.y - at.y) * share;
    image.setPosition(Math.round(at.x), Math.round(at.y));
  });
  return at;
}
