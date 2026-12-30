import Phaser from 'phaser';
import { EXTRAS, type Extra } from './orders.ts';

/** What his hands can do, whichever way he asks. */
export interface Doer {
  pour(on: boolean): void;
  move(way: 1 | -1): void;
  add(extra: Extra): void;
  lift(): void;
  sweep(): void;
  remind(): void;
  /** The left button went down there. */
  touch(x: number, y: number): void;
  /** The pointer passed over there. */
  hover(x: number, y: number): void;
}

type Press = (keys: string, callback: () => void) => void;
const DIGITS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'];

/** Keyboard and mouse, both all the time. */
export class Hands {
  /** True since the mouse was last clicked. */
  mouse = false;

  constructor(scene: Phaser.Scene, press: Press, doer: Doer) {
    press('SPACE', () => doer.pour(true));
    scene.input.keyboard!.on('keyup-SPACE', () => doer.pour(false));
    press('LEFT A', () => doer.move(-1));
    press('RIGHT D', () => doer.move(1));
    press('UP W', () => doer.lift());
    press('DOWN S ENTER', () => doer.sweep());
    press('X E', () => doer.remind());
    EXTRAS.forEach((extra, i) => press(`${DIGITS[i]} NUMPAD_${DIGITS[i]}`, () => doer.add(extra)));
    scene.input.keyboard!.on('keydown', () => { this.mouse = false; });
    scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.mouse = true;
      doer.touch(pointer.x, pointer.y);
    });
    scene.input.on('pointerup', () => doer.pour(false));
    scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => doer.hover(pointer.x, pointer.y));
    this.letGoWithTheWindow(scene, doer);
  }

  /** A key that comes up in another window is never heard of here. */
  private letGoWithTheWindow(scene: Phaser.Scene, doer: Doer): void {
    const letGo = (): void => doer.pour(false);
    window.addEventListener('blur', letGo);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('blur', letGo));
  }
}
