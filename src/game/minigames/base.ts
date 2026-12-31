import Phaser from 'phaser';
import type { AudioEngine } from '../audio.ts';
import type { GameBridge, MinigameView } from '../bridge.ts';
import type { SimState } from '../types.ts';

export type MinigameId = 'cricket' | 'kite' | 'golgappa' | 'bout' | 'clubs' | 'swing' | 'gym' | 'rush' | 'queue' | 'counter' | 'golf' | 'dinner' | 'auction' | 'rangoli' | 'kitchen' | 'metro' | 'outing' | 'valet' | 'tempo' | 'packing' | 'tray' | 'runway' | 'date';

export interface MinigameResult {
  /** False when he walked off before the end. */
  finished: boolean;
  won: boolean;
  score: number;
  /** Anything else the caller wants to know. */
  extra?: Record<string, number>;
}

export interface MinigameStart {
  bridge: GameBridge;
  audio: AudioEngine;
  state: SimState;
  options: Record<string, unknown>;
  done: (result: MinigameResult) => void;
}

/**
 * A scene of its own that plays over the sleeping street. Subclasses build their world in begin(), show scores
 * through hud(), and must end with finish(). Esc leaves early. Screen size is this.scale.width by height, about
 * 430 x 270 at the usual zoom but never assume it.
 */
export abstract class Minigame extends Phaser.Scene {
  protected bridge!: GameBridge;
  protected audio!: AudioEngine;
  /** How things stood when the game began. Rewards belong to whoever started it. */
  protected state!: SimState;
  protected options!: Record<string, unknown>;
  private done!: (result: MinigameResult) => void;
  private over = false;

  init(data: MinigameStart): void {
    this.over = false;
    this.bridge = data.bridge;
    this.audio = data.audio;
    this.state = data.state;
    this.options = data.options;
    this.done = data.done;
  }

  create(): void {
    this.cameras.main.fadeIn(260, 12, 10, 8);
    this.input.keyboard!.on('keydown-ESC', () => this.finish({ finished: false, won: false, score: this.score() }));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.bridge.emit({ type: 'minigame', view: null }));
    this.begin();
  }

  protected abstract begin(): void;

  /** The score so far, reported when he leaves early. */
  protected score(): number {
    return 0;
  }

  /** Calls back on each fresh press. Keys still held from the street repeat, and those are ignored. */
  protected press(keys: string, callback: () => void): void {
    for (const key of keys.split(' ')) {
      this.input.keyboard!.on('keydown-' + key, (event: KeyboardEvent) => { if (!event.repeat && !this.over) callback(); });
    }
  }

  protected hud(view: MinigameView): void {
    if (!this.over) this.bridge.emit({ type: 'minigame', view });
  }

  protected finish(result: MinigameResult): void {
    if (this.over) return;
    this.over = true;
    this.cameras.main.fadeOut(260, 12, 10, 8);
    this.time.delayedCall(280, () => this.done(result));
  }
}
