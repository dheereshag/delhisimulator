import type Phaser from 'phaser';
import { clamp, project } from './field.ts';

/** What a press can mean. Every phase of play answers to some of these. */
export type Action = 'swing' | 'push' | 'loft' | 'defend' | 'extra' | 'up' | 'down' | 'left' | 'right' | 'field' | 'click' | 'other';

const PRESSES: Record<string, Action> = {
  SPACE: 'swing', X: 'push', C: 'loft', Z: 'defend', V: 'extra', F: 'field', ENTER: 'other',
  UP: 'up', W: 'up', DOWN: 'down', S: 'down', LEFT: 'left', RIGHT: 'right',
};
const HELD = ['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'D', 'W', 'S'] as const;
type Held = (typeof HELD)[number];

/** Keys first. The mouse does the same things for whoever prefers it. */
export class Hands {
  /** True while the mouse was used more recently than the arrows. */
  pointing = false;
  private readonly scene: Phaser.Scene;
  private readonly keys: Record<Held, Phaser.Input.Keyboard.Key>;

  constructor(scene: Phaser.Scene, press: (keys: string, callback: () => void) => void, act: (action: Action) => void) {
    this.scene = scene;
    const keyboard = scene.input.keyboard!;
    this.keys = Object.fromEntries(HELD.map(name => [name, keyboard.addKey(name, name.length > 1)])) as Record<Held, Phaser.Input.Keyboard.Key>;
    for (const [key, action] of Object.entries(PRESSES)) {
      press(key, () => {
        this.pointing = false;
        act(action);
      });
    }
    this.noMenu();
    // A nudged mouse must not take the bat away from somebody who is holding the arrows.
    scene.input.on('pointermove', () => { this.pointing ||= !this.across && !this.along; });
    scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.pointing = true;
      act(pointer.rightButtonDown() ? 'other' : 'click');
    });
  }

  /** The right button is a shot here, and a menu again everywhere else. */
  private noMenu(): void {
    const { canvas } = this.scene.game;
    const stop = (event: Event): void => event.preventDefault();
    canvas.addEventListener('contextmenu', stop);
    this.scene.events.once('shutdown', () => canvas.removeEventListener('contextmenu', stop));
  }

  private axis(less: Held, more: Held): number {
    return Number(this.keys[more].isDown) - Number(this.keys[less].isDown);
  }

  get across(): number {
    return this.axis('LEFT', 'RIGHT');
  }

  get along(): number {
    return this.axis('DOWN', 'UP');
  }

  /** Shuffling along the crease. */
  get feet(): number {
    return this.axis('A', 'D');
  }

  /** The pointer on the picture, in the same pixels as project(). */
  get pointer(): { x: number; y: number } {
    const { activePointer } = this.scene.input;
    const { scrollX, scrollY } = this.scene.cameras.main;
    return { x: activePointer.x + scrollX, y: activePointer.y + scrollY };
  }

  /** Where he wants to hit it. Arrows alone are square, with up they are finer in front, with down behind. */
  aim(): number {
    if (this.pointing) {
      const bat = project({ x: 0, y: 0.6, z: 1.4 });
      const { x, y } = this.pointer;
      return clamp(Math.atan2(x - bat.x, Math.max(6, bat.y - y) * 1.5) * 180 / Math.PI / 50, -1.35, 1.35);
    }
    const { across, along } = this;
    return across * (along > 0 ? 0.5 : along < 0 ? 1.35 : 1);
  }
}
