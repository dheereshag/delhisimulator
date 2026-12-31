import Phaser from 'phaser';
import type { AudioEngine } from '../audio.ts';
import { note } from '../art/gym/writing.ts';
import type { Pix } from '../art/pix.ts';
import type { MinigameView } from '../bridge.ts';
import type { SimState } from '../types.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { FaceAct } from './counter/faceAct.ts';
import { FileAct } from './counter/fileAct.ts';
import { HeapAct } from './counter/heapAct.ts';
import { PhotoAct } from './counter/photoAct.ts';
import { StampAct } from './counter/stampAct.ts';
import { canvas } from './gym/picture.ts';

export type CounterMode = 'photo' | 'file' | 'face' | 'stamps' | 'heap';
export type Key = 'left' | 'right' | 'up' | 'down' | 'go' | 'space' | 'no';

/** One of the things that happen at a window. */
export interface Act {
  /** Puts everything on the screen. Called again when the window changes its size. */
  paint(): void;
  step(dt: number): void;
  /** What he has so far, for somebody who walks off. */
  result(): Omit<MinigameResult, 'finished'>;
}

const KEYS: Record<string, Key> = {
  A: 'left', D: 'right', W: 'up', S: 'down', LEFT: 'left', RIGHT: 'right', UP: 'up', DOWN: 'down', E: 'go', ENTER: 'go', SPACE: 'space', N: 'no',
};
const ACTS: Record<CounterMode, new (table: Counter) => Act> = { photo: PhotoAct, file: FileAct, face: FaceAct, stamps: StampAct, heap: HeapAct };

/** The corner hangs this far from the right end of a bubble. */
const TAIL = 19;

/** Five small games on one desk: a photograph, a folder, a silence, thirty-six pages and a heap. */
export class Counter extends Minigame {
  readonly held = new Set<Key>();
  private pressed: Key[] = [];
  private act!: Act;
  private noteFor = 0;
  private shown = '';

  constructor() {
    super('counter');
  }

  protected begin(): void {
    this.held.clear();
    Object.assign(this, { pressed: [], noteFor: 0, shown: '' });
    this.cameras.main.setBackgroundColor(0x1d1719).setRoundPixels(true);
    this.act = new ACTS[this.options.mode as CounterMode](this);
    this.act.paint();
    this.listen();
  }

  private listen(): void {
    for (const [name, key] of Object.entries(KEYS)) {
      this.press(name, () => {
        this.held.add(key);
        this.pressed.push(key);
      });
      this.input.keyboard!.on('keyup-' + name, () => this.held.delete(key));
    }
    const letGo = (): void => this.held.clear();
    const resize = (): void => {
      this.children.removeAll(true);
      this.act.paint();
    };
    this.game.events.on(Phaser.Core.Events.BLUR, letGo);
    this.scale.on('resize', resize);
    this.audio.bed('crowd', 0.03);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, letGo);
      this.scale.off('resize', resize);
      this.audio.quiet();
    });
  }

  /** Whoever walks off keeps what he had until then, for better or worse. */
  protected finish(result: MinigameResult): void {
    super.finish(result.finished ? result : { ...this.act.result(), finished: false });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.act.step(dt);
    this.pressed = [];
    if (this.noteFor > 0 && (this.noteFor -= dt) <= 0) this.children.getByName('note')?.destroy();
  }

  // --- For the acts ---

  get sounds(): AudioEngine { return this.audio; }
  get life(): SimState { return this.state; }
  get setup(): Record<string, unknown> { return this.options; }
  get w(): number { return this.scale.width; }
  get h(): number { return this.scale.height; }

  /** True once for every press. */
  hit(...keys: Key[]): boolean {
    return this.pressed.some(key => keys.includes(key));
  }

  /** -1, 0 or 1 along one direction. */
  axis(less: Key, more: Key): number {
    return Number(this.held.has(more)) - Number(this.held.has(less));
  }

  /** Puts a small picture on the desk, or changes the one of that name. */
  stick(name: string, pix: Pix, x: number, y: number, depth: number, scale = 1): Phaser.GameObjects.Image {
    const key = canvas(this, 'counter-' + name, pix);
    const old = this.children.getByName(name) as Phaser.GameObjects.Image | null;
    const image = old?.setTexture(key) ?? this.add.image(0, 0, key).setOrigin(0).setName(name);
    return image.setPosition(Math.round(x), Math.round(y)).setDepth(depth).setScale(scale);
  }

  /** `x` and `y` are where the corner of the speech bubble points. */
  say(words: string, x: number, y: number, seconds = 2.4): void {
    const pix = note(words);
    this.children.getByName('note')?.destroy();
    this.stick('note', pix, Math.max(4, Math.min(this.w - pix.w - 4, x - pix.w + TAIL)), Math.max(30, y - pix.h), 60);
    this.noteFor = seconds;
  }

  tell(view: MinigameView): void {
    const key = JSON.stringify(view);
    if (key === this.shown) return;
    this.shown = key;
    this.hud(view);
  }

  end(): void {
    this.finish({ ...this.act.result(), finished: true });
  }
}
