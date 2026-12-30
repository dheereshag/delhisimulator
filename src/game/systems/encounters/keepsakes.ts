import type Phaser from 'phaser';
import { PROPS_ATLAS } from '../../art/encounters.ts';
import { breaker } from '../../art/roadside.ts';
import { marked, MARKS, openThanks, type MarkId } from '../../life/encounters.ts';
import { registerSprite } from '../../textures.ts';
import type { Point, Spot, World } from '../world.ts';

type Image = Phaser.GameObjects.Image;

interface Piece extends Point { art: string; frame?: number; flat?: boolean }

/** Where each of them stands. */
const PIECES: Record<MarkId, readonly Piece[]> = {
  chalk: [{ art: 'chalk', x: 176, y: 438, flat: true }],
  mended: [{ art: 'crater', frame: 1, x: 404, y: 409, flat: true }, { art: 'hole-sign', x: 438, y: 426 }],
  helpline: [{ art: 'helpline', x: 1006, y: 588 }],
  notice: [{ art: 'notice', frame: 1, x: 1372, y: 1024 }],
  portraits: [{ art: 'portraits', frame: 1, x: 1232, y: 1352 }],
  poster: [{ art: 'film-poster', x: 1336, y: 538 }],
  hump: [{ art: 'placard', frame: 0, x: 934, y: 430 }],
  thanks: [{ art: 'thank-you', x: 158, y: 331 }],
};
const HUMP = { x: 906, y: 376 } as const;
const HUMP_KEY = 'encounter-hump';

/** What is different in the street because of him, for a few days. */
export class Keepsakes {
  private readonly world: World;
  private readonly shown = new Map<MarkId, Image[]>();
  private spot: Spot | null = null;
  private seen: unknown;
  private day = 0;

  constructor(world: World) {
    this.world = world;
    registerSprite(world.scene, HUMP_KEY, breaker(0));
  }

  /** Only looks again when something has happened or a night has passed. */
  update(): void {
    const { state } = this.world;
    if (state.life.outings.encounters === this.seen && state.day === this.day) return;
    [this.seen, this.day] = [state.life.outings.encounters, state.day];
    for (const id of Object.keys(MARKS) as MarkId[]) this.sync(id, marked(state, id));
    this.offerThanks(marked(state, 'thanks'));
  }

  private sync(id: MarkId, wanted: boolean): void {
    if (wanted === this.shown.has(id)) return;
    if (!wanted) {
      for (const image of this.shown.get(id)!) image.destroy();
      this.shown.delete(id);
      return;
    }
    const { scene } = this.world;
    const images = PIECES[id].map(({ art, frame = 0, flat, x, y }) => scene.add.image(x, y, PROPS_ATLAS, `${art}:${frame}`).setOrigin(0.5, 1).setDepth(flat ? 2.5 : y));
    if (id === 'hump') images.push(scene.add.image(HUMP.x, HUMP.y, HUMP_KEY).setDepth(2));
    this.shown.set(id, images);
  }

  private offerThanks(there: boolean): void {
    const { world } = this;
    if (there === (this.spot !== null)) return;
    if (this.spot) world.removeSpot(this.spot);
    const { x, y } = PIECES.thanks[0];
    this.spot = there ? world.addSpot({
      id: 'encounter-thanks', radius: 28, at: { x, y }, prompt: 'Open the box with your name on it',
      use: () => {
        world.audio.cue('quest');
        world.apply(openThanks);
        world.toast('A box of sweets', { text: 'And a note: “You were in a hurry, and you stopped.”', tone: 'gold', icon: 'gift' });
      },
    }) : null;
  }

  destroy(): void {
    for (const images of this.shown.values()) for (const image of images) image.destroy();
    if (this.spot) this.world.removeSpot(this.spot);
  }
}
