import { viewBounds } from '../../places.ts';
import { centred } from '../../view.ts';
import type { World } from '../world.ts';
import type { Part } from './part.ts';
import { EDGE } from './spots.ts';

const SPEED = 1.3;
const STEPS = ['LEFT', 'RIGHT', 'UP', 'DOWN', 'W', 'A', 'S', 'D'] as const;

/** Tells whether he wants to get up and walk, for those who sit or lie. */
export function legs({ scene }: World): () => boolean {
  const keys = STEPS.map(key => scene.input.keyboard!.addKey(key));
  return () => keys.some(key => key.isDown);
}

/** Raises the picture until the sky fills it, by shortening what the camera may show. */
export class Lift implements Part {
  private readonly world: World;
  /** Everybody who is looking up just now. */
  private readonly watchers = new Set<object>();
  private raised = 0;

  constructor(world: World) {
    this.world = world;
  }

  look(who: object, up: boolean): void {
    if (up) this.watchers.add(who);
    else this.watchers.delete(who);
  }

  update(dt: number): void {
    const before = this.raised;
    this.raised = Math.max(0, Math.min(1, before + (this.watchers.size ? dt : -dt) * SPEED));
    if (before === this.raised) return;
    const { scene, player } = this.world;
    const camera = scene.cameras.main;
    const spare = Math.max(0, EDGE.bottom - EDGE.top - camera.height / camera.zoom);
    const [x, y, w, h] = centred(viewBounds(player.x, player.y), camera.width, camera.height);
    const ease = this.raised * this.raised * (3 - 2 * this.raised);
    camera.setBounds(x, y, w, h - Math.round(spare * ease));
  }

  /** The next stage sets its own bounds, so this only has to forget. */
  leave(): void {
    this.watchers.clear();
    this.raised = 0;
  }
}
