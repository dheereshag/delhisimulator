import type Phaser from 'phaser';
import { paintCase, paintString } from '../../art/abroad/board.ts';
import { dwellingOf } from '../../art/homes/plan.ts';
import type { Pix } from '../../art/pix.ts';
import { abroadOf } from '../../life/abroad.ts';
import { presents, unpack } from '../../life/abroad/home.ts';
import { propertyOf } from '../../life/property.ts';
import type { HomeId } from '../../life/property/homes.ts';
import type { Point, Spot, World } from '../world.ts';

/** Over the window of the room in the lane, and by its door. */
const ROOM = { wall: { x: 105, y: 77 }, floor: { x: 140, y: 128 } } as const;
/** In front of the curtains, behind everybody. */
const HUNG = 1.56;

/** Wherever he lives, the string hangs over the window by his bed, and the suitcase stands at its foot. */
function placesIn(home: HomeId): { wall: Point; floor: Point } {
  const dwelling = dwellingOf(home);
  if (!dwelling) return ROOM;
  const { wake, props } = dwelling;
  const { x, y } = props['window-view'];
  return { wall: { x, y: y - 10 }, floor: { x: wake.x + 38, y: wake.y + 8 } };
}
const [KEY, CASE] = ['souvenir-board', 'souvenir-case'];

/** What is left of a journey: a string with things on it, and a suitcase that wants to be unpacked. */
export class Souvenirs {
  private board: Phaser.GameObjects.Image | null = null;
  private suitcase: Phaser.GameObjects.Image | null = null;
  private spot: Spot | null = null;
  private shown = '';
  /** Moving house builds the whole street again, so these stay as they are. */
  private readonly places: ReturnType<typeof placesIn>;

  constructor(private readonly world: World) {
    this.places = placesIn(propertyOf(world.state).home);
    this.refresh();
  }

  refresh(): void {
    const { state } = this.world;
    const { board } = abroadOf(state);
    if (board.join() !== this.shown) this.hang(board);
    const full = presents(state).length > 0;
    if (full && !this.spot) this.stand();
    else if (!full && this.spot) this.clear();
  }

  private sheet(key: string, { w, h, data }: Pix): void {
    const { textures } = this.world.scene;
    const texture = textures.exists(key) ? textures.get(key) as Phaser.Textures.CanvasTexture : textures.createCanvas(key, w, h)!;
    texture.getContext().putImageData(new ImageData(data, w, h), 0, 0);
    texture.refresh();
  }

  private hang(things: readonly string[]): void {
    this.shown = things.join();
    this.sheet(KEY, paintString(things));
    this.board ??= this.world.scene.add.image(this.places.wall.x, this.places.wall.y, KEY).setDepth(HUNG);
  }

  private stand(): void {
    const { world, places: { floor } } = this;
    this.sheet(CASE, paintCase());
    this.suitcase = world.scene.add.image(floor.x, floor.y, CASE).setOrigin(0.5, 1).setDepth(floor.y);
    this.spot = world.addSpot({ id: 'abroad-case', at: floor, radius: 24, prompt: 'Unpack the suitcase', use: () => this.open() });
  }

  /** Everybody gets theirs. */
  open(): void {
    const { world } = this;
    const things = presents(world.state);
    if (!things.length) return;
    world.apply(unpack);
    world.audio.cue('quest', { volume: 0.12 });
    world.toast('The suitcase is empty', { icon: 'ab-present', tone: 'gold', text: `${things.length === 1 ? 'One present has found its owner' : `${things.length} presents have found their owners`}. The phone will not stop.` });
    world.speak('It still smells of somewhere else in there. I have shut it again quickly, so that it keeps.', 4600);
    this.refresh();
  }

  private clear(): void {
    this.suitcase?.destroy();
    this.suitcase = null;
    if (this.spot) this.world.removeSpot(this.spot);
    this.spot = null;
  }
}
