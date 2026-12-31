import type Phaser from 'phaser';
import { friendKey, friends, type Neighbour } from '../../art/friends.ts';
import { note } from '../../art/gym/writing.ts';
import type { Pix } from '../../art/pix.ts';
import type { AudioEngine } from '../../audio.ts';
import type { MinigameView } from '../../bridge.ts';
import { daylight } from '../../simulation.ts';
import { LIFE_ATLAS } from '../../systems/crowd/figure.ts';
import { settingOf, type Setting } from '../../systems/trips/view.ts';
import type { TripId } from '../../life/outings/places.ts';
import { registerSprite } from '../../textures.ts';
import type { SimState } from '../../types.ts';
import { canvas } from '../gym/picture.ts';
import { Scenery, type Framing } from './scenery.ts';

export interface Act {
  update(dt: number): void;
  view(): Omit<MinigameView, 'shout' | 'tone'>;
}
export type Ending = { quality: number; score: number; words: string };

/** Above the night, where hands and voices are. */
export const FRONT = 70;

/** What every act stands on: a picture of the place, his hands, other people’s voices and a clock. */
export class ActStage {
  clock = 0;
  private spoken: Phaser.GameObjects.Image | null = null;
  private quietAt = 0;

  constructor(
    readonly scene: Phaser.Scene, readonly audio: AudioEngine, readonly state: SimState, readonly options: Record<string, unknown>, readonly place: TripId,
    readonly press: (keys: string, run: () => void) => void, readonly end: (ending: Ending) => void, readonly shout: (text: string, tone: MinigameView['tone']) => void,
  ) {}

  get w(): number { return this.scene.scale.width; }
  get h(): number { return this.scene.scale.height; }
  get dark(): number { return 1 - daylight(this.state.minuteOfDay); }

  scenery(framing: Omit<Framing, 'dark'>, setting: Setting = settingOf(this.place)): Scenery {
    return new Scenery(this.scene, setting, { ...framing, dark: this.dark });
  }

  /** A picture that is drawn here and now, or drawn again. */
  picture(name: string, pix: Pix): string {
    return canvas(this.scene, 'outing-' + name, pix);
  }

  image(key: string, x: number, y: number, depth: number, frame?: string): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, key, frame).setOrigin(0.5, 1).setDepth(depth);
  }

  /** Somebody from the street, by name. Frames are numbered as in art/landmarks/folk.ts. */
  person(look: string, x: number, y: number, depth: number, frame = 0): Phaser.GameObjects.Image {
    return this.image(LIFE_ATLAS, x, y, depth, `${look}:${frame}`).setName(look);
  }

  me(x: number, y: number, depth: number, frame = 0): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, 'aman-' + this.state.outfit, frame).setOrigin(0.5, 1).setDepth(depth);
  }

  friend(id: Neighbour, x: number, y: number, depth: number, frame = 0): Phaser.GameObjects.Image {
    const key = friendKey(id);
    registerSprite(this.scene, key, friends[key]);
    return this.scene.add.image(x, y, key, frame).setOrigin(0.5, 1).setDepth(depth);
  }

  hold(keys: string): () => boolean {
    const held = keys.split(' ').map(key => this.scene.input.keyboard!.addKey(key, false));
    return () => held.some(({ isDown }) => isDown);
  }

  /** On a scrap of paper, beside whoever says it. */
  say(words: string, x: number, y: number, seconds = 2.4): void {
    this.spoken?.destroy();
    const pix = note(words);
    const left = Math.round(Math.max(6, Math.min(this.w - pix.w - 6, x - pix.w / 2)));
    this.spoken = this.scene.add.image(left, Math.round(Math.max(36, y - pix.h)), this.picture('note', pix)).setOrigin(0).setDepth(FRONT + 20);
    this.quietAt = this.clock + seconds;
  }

  step(dt: number): void {
    this.clock += dt;
    if (!this.spoken || this.clock < this.quietAt) return;
    this.spoken.destroy();
    this.spoken = null;
  }
}
