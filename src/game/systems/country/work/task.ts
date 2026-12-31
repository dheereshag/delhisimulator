import type Phaser from 'phaser';
import type { MinigameView } from '../../../bridge.ts';
import { place } from '../../../art/country/plan.ts';
import { stageAt } from '../../../places.ts';
import { directionOf, personFrame } from '../../../walkers.ts';
import type { Point, World } from '../../world.ts';

/** What his hands and feet are being told to do. */
export interface Keys { x: number; y: number; e: boolean; pressed: boolean; released: boolean }

/** A piece of work out in the open, one frame at a time. */
export interface Task {
  /** What stands at the top of the screen meanwhile. Null leaves the picture to people who are talking. */
  view: () => MinigameView | null;
  /** True when it is finished. */
  update: (dt: number, keys: Keys) => boolean | void;
  /** Puts everything back. `done` is false when he has walked off. */
  end: (done: boolean) => void;
}

const CODES = { e: 'E', space: 'SPACE', esc: 'ESC', a: 'A', d: 'D', w: 'W', s: 'S', left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN' } as const;
/** Texts change a few times a second, not sixty. */
const HUD_EVERY = 0.12;
const LET_GO = 140;

/** One task at a time. Everything else waits until it is over or he has had enough. */
export class Works {
  private task: Task | null = null;
  private readonly keys: Record<keyof typeof CODES, Phaser.Input.Keyboard.Key>;
  private held = false;
  private hudIn = 0;

  constructor(private readonly world: World) {
    this.keys = world.scene.input.keyboard!.addKeys(CODES, false) as typeof this.keys;
  }

  get busy(): boolean { return this.task !== null; }

  start(task: Task): void {
    if (this.task) return;
    this.task = task;
    // The key that started this is still down.
    this.held = true;
    this.hudIn = 0;
    this.world.occupy(true);
  }

  private read(): Keys {
    const down = (...ids: Array<keyof typeof CODES>): boolean => ids.some(id => this.keys[id].isDown);
    const e = down('e', 'space');
    const keys = { x: Number(down('right', 'd')) - Number(down('left', 'a')), y: Number(down('down', 's')) - Number(down('up', 'w')), e, pressed: e && !this.held, released: !e && this.held };
    this.held = e;
    return keys;
  }

  update(dt: number): void {
    const { task } = this;
    if (!task) return;
    if (this.keys.esc.isDown) return this.finish(false);
    if (task.update(dt, this.read())) return this.finish(true);
    if ((this.hudIn -= dt) > 0) return;
    this.hudIn = HUD_EVERY;
    const view = task.view();
    if (view) this.world.hud({ type: 'minigame', view });
  }

  private finish(done: boolean): void {
    const { task } = this;
    this.task = null;
    this.world.hud({ type: 'minigame', view: null });
    // The key that ended this is still down, and must not start the next thing.
    this.world.scene.time.delayedCall(LET_GO, () => { if (!this.task) this.world.occupy(false); });
    task?.end(done);
  }

  /** The night has come, or he is somewhere else. */
  drop(): void { if (this.task) this.finish(false); }
}

/** Puts him down on a spot of the plan, looking the way he is going. Whoever has fainted and woken up at home stays there. */
export function stand({ player, state }: World, at: Point, towards?: Point, clock = 0): void {
  if (stageAt(player.x, player.y) !== 'country') return;
  const { x, y } = place(at);
  (player.body as Phaser.Physics.Arcade.Body).reset(x, y);
  player.setDepth(y);
  if (towards && !state.riding) player.setFrame(personFrame(directionOf(towards.x, towards.y), clock));
}
