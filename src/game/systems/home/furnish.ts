import type Phaser from 'phaser';
import {
  bedOf, curtainsOf, desktop, floorThings, freshWall, kitchenOf, paintedWires, paintOf, PEGS, planks, POSTCARD_COLORS, wallThings, type ClothId, type SheetId,
} from '../../art/furniture.ts';
import { PAINTS } from '../../art/furniture/surfaces.ts';
import { books, cement, plant as paintTinPlant, sack } from '../../art/gali/indoors.ts';
import { signature, sleeper } from '../../art/hero.ts';
import { home, PILLOW } from '../../art/home.ts';
import type { Pix, Sprite } from '../../art/pix.ts';
import { figureOf } from '../../life/body.ts';
import { inUse, owns, type ItemId } from '../../life/flat.ts';
import { registerSprite } from '../../textures.ts';
import type { World } from '../world.ts';
import type { FixtureId, Layout } from './layout.ts';

type Image = Phaser.GameObjects.Image;

const KEY = 'flat-';
/** Above the painted floor and walls, below everything that hangs on them. */
const [LINO, PAINT] = [0.8, 0.82];
/** Things that come with the room rather than out of a box. */
const ALWAYS: ReadonlySet<FixtureId> = new Set(['shirt', 'dishes']);
/** Hung and stood exactly where the landlord's version was. */
const INSTEAD: Partial<Record<FixtureId, string>> = { cricketer: 'poster', almanac: 'calendar', rug: 'rug' };

const suffix = (id: ItemId | null): string | null => id?.slice(id.indexOf('-') + 1) ?? null;

/** Draws everything he owns in its place, and again whenever something changes. */
export class Furnishings {
  private readonly images = new Map<FixtureId, Image>();
  private readonly shadows = new Map<FixtureId, Image>();
  private readonly walls = new Map<FixtureId, Phaser.Physics.Arcade.StaticBody>();
  private paint: Image | null = null;
  private lino: Image | null = null;
  private cards: Image[] = [];

  constructor(private readonly world: World, private readonly layout: Layout) {
    for (const [id, sprite] of Object.entries({ ...wallThings, ...floorThings })) registerSprite(world.scene, KEY + id, sprite);
  }

  get(id: FixtureId): Image | undefined {
    return this.images.get(id);
  }

  refresh(): void {
    for (const id of Object.keys(this.layout.places) as FixtureId[]) this.place(id);
    this.paintWall();
    this.layFloor();
    this.dressMap();
    this.hangCards();
  }

  destroy(): void {
    for (const body of this.walls.values()) this.world.removeWall(body);
  }

  /** Puts a thing in its place, or takes it away again. */
  private place(id: FixtureId): void {
    const wanted = ALWAYS.has(id) || owns(this.world.state, id as ItemId);
    const old = INSTEAD[id];
    if (old) this.world.prop(old)?.setVisible(!wanted);
    if (wanted && !this.images.has(id)) this.stand(id);
    this.images.get(id)?.setVisible(wanted);
    this.shadows.get(id)?.setVisible(wanted);
    if (!wanted) this.clearWay(id);
  }

  private stand(id: FixtureId): void {
    const { x, y, depth } = this.layout.places[id];
    const image = this.world.scene.add.image(x, y, KEY + id, 0).setOrigin(0.5, 1).setDepth(depth ?? y);
    if (depth === undefined) this.shadows.set(id, this.world.scene.add.image(x - 2, y, 'shadow', 0).setDisplaySize(image.width + 4, 8).setDepth(3).setAlpha(0.78));
    this.images.set(id, image);
  }

  private clearWay(id: FixtureId): void {
    const body = this.walls.get(id);
    if (body) this.world.removeWall(body);
    this.walls.delete(id);
  }

  /** Walls go up only when he is not standing inside them. */
  update(): void {
    const { x, y } = this.world.player;
    for (const [id, image] of this.images) {
      const { wall } = this.layout.places[id];
      if (!wall || !image.visible || this.walls.has(id)) continue;
      const [left, top, w, h] = wall;
      if (x + 6 > left && x - 6 < left + w && y > top && y - 10 < top + h) continue;
      this.walls.set(id, this.world.addWall(wall));
    }
  }

  private overlay(key: string, x: number, y: number, sprite: Sprite, depth: number): Image {
    registerSprite(this.world.scene, key, sprite);
    return this.world.scene.add.image(x, y, key, 0).setOrigin(0).setDepth(depth);
  }

  private paintWall(): void {
    this.paint?.destroy();
    this.paint = null;
    const color = paintOf(inUse(this.world.state, 'wall'));
    if (!color) return;
    const { wall: { x, y, w, h = 32 }, glass, bare } = this.layout;
    this.paint = this.overlay(`${KEY}wall-${color}-${w}`, x, y, { w, h, draw: (p) => {
      if (h > 32) p.rect(0, 0, w, h - 32, PAINTS[color].wash.base);
      freshWall(p, 0, h - 32, w, color);
      if (glass) p.clear(glass.x, 0, glass.w, h);
      if (bare) return;
      paintedWires(p, color, [[28, 2, 28, 5], [28, 5, 36, 5], [36, 5, 36, 18], [43, 18, 43, 3], [43, 3, 81, 3], [81, 3, 81, 0]]);
    } }, PAINT);
  }

  /** The books he had on the floor move on to the shelf, or make room for the cooler. */
  private layFloor(): void {
    this.lino?.destroy();
    this.lino = null;
    const { state } = this.world;
    const { bare } = this.layout;
    const tidy = bare || owns(state, 'bookshelf') || owns(state, 'cooler');
    const wood = owns(state, 'lino');
    if (bare && !wood) return;
    if (!tidy && !wood) return;
    const { x, y, w, h } = this.layout.floor;
    this.lino = this.overlay(`${KEY}floor${Number(wood)}${Number(tidy)}${bare ? w : ''}`, x, y, { w, h, draw: p => bare ? planks(p, 0, 0, w, h) : wood ? woodenFloor(p, w, h, tidy) : bareCorner(p, w, h) }, LINO);
  }

  /** Whatever the map has already gets new clothes, and keeps its frames. */
  private dressMap(): void {
    const { state } = this.world;
    const has = (id: ItemId): boolean => owns(state, id);
    const cloth = (suffix(inUse(state, 'curtains')) ?? 'old') as ClothId;
    this.dress('curtains', KEY + 'curtains-' + cloth, curtainsOf(cloth));
    this.dress('tubelight', has('shade') ? KEY + 'shade' : 'tubelight', null);
    this.dress('wardrobe', has('wardrobe') ? KEY + 'wardrobe' : 'wardrobe', null);
    const cookery = { stove: has('stove'), cooker: has('cooker'), kettle: has('kettle') };
    const cooks = Object.values(cookery).map(Number).join('');
    this.dress('kitchen', cooks === '000' ? 'kitchen' : KEY + 'kitchen' + cooks, kitchenOf(home.kitchen, cookery));
    const top = { desk: has('desk'), pc: has('pc'), lamp: has('lamp') };
    const tops = Object.values(top).map(Number).join('');
    this.dress('laptop', tops === '000' ? 'laptop' : KEY + 'desk' + tops, desktop(top));
    this.makeBed(suffix(inUse(state, 'sheet')) as SheetId | null, has('mattress'));
  }

  /** The bed has his own face in it, so it is drawn again after every haircut. */
  private makeBed(sheet: SheetId | null, mattress: boolean): void {
    if (!sheet && !mattress) return this.dress('bed', 'bed', null);
    const figure = figureOf(this.world.state);
    const key = [KEY + 'bed', sheet, mattress && 'foam', signature(figure)].filter(Boolean).join('-');
    this.dress('bed', key, sleeper(bedOf(sheet, mattress ? null : home.bed), figure, PILLOW));
  }

  private dress(name: string, key: string, sprite: Sprite | null): void {
    const prop = this.world.prop(name);
    if (!prop || prop.texture.key === key) return;
    if (sprite) registerSprite(this.world.scene, key, sprite);
    const frame = prop.frame.name;
    prop.setTexture(key, prop.texture.frameTotal > 2 ? frame : 0);
  }

  /** The four newest postcards. The rest are in the album. */
  private hangCards(): void {
    for (const card of this.cards) card.destroy();
    this.cards = [];
    const string = this.images.get('photos');
    if (!string?.visible) return;
    const { postcards } = this.world.state.life.outings;
    this.cards = postcards.slice(-PEGS.length).map((_, i) => {
      const n = postcards.length - Math.min(PEGS.length, postcards.length) + i;
      const color = POSTCARD_COLORS[n % POSTCARD_COLORS.length];
      registerSprite(this.world.scene, KEY + 'card' + color, { w: 4, h: 5, draw: p => postcard(p, color) });
      return this.world.scene.add.image(string.x - 11 + PEGS[i], string.y - 6, KEY + 'card' + color, 0).setOrigin(0).setDepth(string.depth + 0.01);
    });
  }
}

function postcard(p: Pix, color: string): void {
  p.rect(0, 0, 4, 5, '#f6f1e4');
  p.rect(1, 1, 2, 3, color);
  p.rect(1, 1, 2, 1, '#cfe6ee');
}

/** Laid around whatever he did not feel like moving. */
function woodenFloor(p: Pix, w: number, h: number, tidy: boolean): void {
  planks(p, 0, 0, w, h);
  sack(p, 62, 54, 20, 8);
  paintTinPlant(p, 8, 50, '#b5563f');
  if (!tidy) books(p, 118, 60);
}

/** The same cement as everywhere, where the books were. */
function bareCorner(p: Pix, w: number, h: number): void {
  cement(p, 0, 0, w, h, 4);
  p.clear(0, 0, w, 47);
  p.clear(0, 47, 116, h - 47);
  p.clear(134, 47, w - 134, h - 47);
}
