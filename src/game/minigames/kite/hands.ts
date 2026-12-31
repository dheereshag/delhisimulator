import type Phaser from 'phaser';
import { turnTo, type Craft, type LineMove, type Stick } from './flight.ts';

const KEYS = { left: ['LEFT', 'A'], right: ['RIGHT', 'D'], pull: ['UP', 'W', 'SPACE'], run: ['DOWN', 'S'] } as const;
type Action = keyof typeof KEYS;

/** Two keys for the line and two for the nose, or a mouse whose pointer the nose follows. */
export class Hands {
  /** True since the mouse was last touched. */
  mouse = false;
  private readonly scene: Phaser.Scene;
  private readonly keys: Record<Action, Phaser.Input.Keyboard.Key[]>;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const add = (names: readonly string[]) => names.map(name => scene.input.keyboard!.addKey(name));
    this.keys = { left: add(KEYS.left), right: add(KEYS.right), pull: add(KEYS.pull), run: add(KEYS.run) };
    scene.input.keyboard!.on('keydown', () => { this.mouse = false; });
    scene.input.on('pointerdown', () => { this.mouse = true; });
    scene.input.mouse?.disableContextMenu();
  }

  private down(action: Action): boolean {
    return this.keys[action].some(key => key.isDown);
  }

  read(craft: Craft): Stick {
    return this.mouse ? this.pointer(craft) : this.keyboard();
  }

  private keyboard(): Stick {
    const line: LineMove = this.down('pull') ? 'pull' : this.down('run') ? 'run' : 'hold';
    return { turn: Number(this.down('right')) - Number(this.down('left')), line };
  }

  private pointer(craft: Craft): Stick {
    const { activePointer } = this.scene.input;
    const { scrollX, scrollY } = this.scene.cameras.main;
    const line: LineMove = activePointer.rightButtonDown() ? 'run' : activePointer.leftButtonDown() ? 'pull' : 'hold';
    const [dx, dy] = [activePointer.x + scrollX - craft.x, activePointer.y + scrollY - craft.y];
    const off = turnTo(craft.heading, Math.atan2(dy, dx));
    const turn = line === 'run' || Math.hypot(dx, dy) < 12 || Math.abs(off) < 0.12 ? 0 : Math.max(-1, Math.min(1, off * 2.5));
    return { turn, line };
  }
}
