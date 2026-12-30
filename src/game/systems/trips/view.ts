import type Phaser from 'phaser';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { Pix } from '../../art/pix.ts';
import { sheets, type Sheets } from '../../art/gali/openings.ts';
import { backdrops } from '../../art/trips/index.ts';
import { composeSky, STAGE, type Backdrop, type Standing } from '../../art/trips/kit.ts';
import { cast } from '../../art/trips/people.ts';
import type { SpriteSet } from '../../art/pix.ts';
import type { TripId } from '../../life/outings/places.ts';
import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';
import { skyAt, type Sky } from '../../weather.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';

type Image = Phaser.GameObjects.Image;

const DEPTH = { sky: 0.1, far: 0.2, water: 0.3, near: 0.4 } as const;
/** How much more slowly the distance goes by. */
const DRIFT = { sky: 0.86, far: 0.3 } as const;
/** Above this line the buildings hide the lights behind them. Below it people stand in front. */
const EAVES = 138;
/** The colour and strength of the night, as DelhiScene draws it. */
const NIGHT = [11, 16, 48] as const;
const DARKEST = 0.48;
/** Minutes a painted sky lasts: at dawn and dusk it changes while one looks at it. */
const LASTS = { slow: 24, quick: 5 } as const;
const quickHour = (minute: number): boolean => (minute > 320 && minute < 450) || (minute > 960 && minute < 1190);
/** Seconds between two states of the water. */
const RIPPLE = 0.7;

export const atlasOf = (place: TripId): string => 'trips-' + place;

/** What a view is made of: the names its pictures go by, where it lies on the map, and who and what is in it. */
export interface Setting {
  /** In front of the names of all its pictures. */
  key: string;
  atlas: string;
  rect: Rect;
  backdrop: Backdrop;
  people: SpriteSet;
  sky(day: number, minute: number): Sky;
}
export const settingOf = (place: TripId): Setting =>
  ({ key: 'trips', atlas: atlasOf(place), rect: STAGES[place].rect, backdrop: backdrops[place], people: cast[place], sky: skyAt });
export const waterOf = ({ key, atlas }: Setting): string => `${key}-water-${atlas}`;

const paint = (jobs: Backdrop['far'], w: number, h: number): Sheets => {
  const s = sheets(w, h);
  for (const job of jobs) job(s);
  return s;
};

/** Adds to every pixel what the night adds, so that a grey tint is all it needs to match its surroundings. */
function lifted(p: Pix): Pix {
  const out = new Pix(p.w, p.h);
  out.data.set(p.data);
  for (let i = 0; i < out.data.length; i += 4) for (let c = 0; c < 3; c++) out.data[i + c] += NIGHT[c] * DARKEST / (1 - DARKEST);
  return out;
}

/** What a place looks like behind the people: sky, distance, water, houses and what stands in front of them. */
export class View {
  private readonly scene: Phaser.Scene;
  private readonly backdrop: Backdrop;
  private readonly images: Image[] = [];
  private readonly glows: Image[] = [];
  private readonly lit: Image[] = [];
  private readonly veils: Image[] = [];
  private readonly standing = new Map<string, Image[]>();
  private readonly sky: Image;
  private readonly far: Image[];
  private readonly water: Image | null;
  private readonly distance: Sheets;
  private readonly left: number;
  private readonly top: number;
  private readonly wide: number;
  private paintedAt = 0;
  private dark = 0;

  constructor(private readonly world: World, private readonly setting: Setting) {
    this.scene = world.scene;
    const { key, atlas, backdrop, people } = setting;
    this.backdrop = backdrop;
    [this.left, this.top, this.wide] = setting.rect;
    registerAtlas(this.scene, atlas, { ...backdrop.pieces, ...people });
    this.distance = paint(backdrop.far, this.wide, STAGE.sky);
    const near = paint(backdrop.near, this.wide, STAGE.h);
    this.fill(key + '-far', this.distance.day);
    this.fill(key + '-far-lit', this.distance.lit);
    this.fill(key + '-near', near.day);
    this.fill(key + '-near-lit', near.lit);
    this.fill(key + '-veil', lifted(near.day));
    this.canvas(key + '-sky', this.wide, STAGE.sky);
    this.sky = this.layer(key + '-sky', DEPTH.sky);
    this.far = [this.layer(key + '-far', DEPTH.far), this.shine(this.layer(key + '-far-lit', DEPTH_GLOW))];
    this.layer(key + '-near', DEPTH.near);
    this.veils.push(this.layer(key + '-veil', DEPTH_GLOW + 0.1).setCrop(0, 0, this.wide, EAVES));
    this.shine(this.layer(key + '-near-lit', DEPTH_GLOW + 0.3));
    this.water = this.backdrop.water ? this.pour() : null;
    for (const each of this.backdrop.standing) this.stand(each);
    this.repaint();
  }

  // --- Building ---

  private canvas(key: string, w: number, h: number): Phaser.Textures.CanvasTexture {
    const { textures } = this.scene;
    return textures.exists(key) ? textures.get(key) as Phaser.Textures.CanvasTexture : textures.createCanvas(key, w, h)!;
  }

  private fill(key: string, pix: Pix): void {
    const texture = this.canvas(key, pix.w, pix.h);
    texture.getContext().putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
    texture.refresh();
  }

  private layer(key: string, depth: number): Image {
    return this.keep(this.scene.add.image(this.left, this.top, key).setOrigin(0).setDepth(depth));
  }

  private keep(image: Image): Image {
    this.images.push(image);
    return image;
  }

  private shine(image: Image): Image {
    this.lit.push(image);
    return image;
  }

  /** Two pictures of the same water, one above the other on one canvas. */
  private pour(): Image {
    const h = STAGE.h - this.backdrop.water!.top;
    const texture = this.canvas(waterOf(this.setting), this.wide, h * 2);
    for (const i of [0, 1]) if (!texture.has(String(i))) texture.add(String(i), 0, 0, i * h, this.wide, h);
    return this.keep(this.scene.add.image(this.left, this.top + this.backdrop.water!.top, texture.key, '0').setOrigin(0).setDepth(DEPTH.water));
  }

  private stand({ piece, x, y, flip = false }: Standing): void {
    const { pieces } = this.backdrop;
    const { shade = 0, lamps = [], lit, h } = pieces[piece];
    const at = { x: this.left + x, y: this.top + y };
    const add = (frame: string, depth: number): Image =>
      this.keep(this.scene.add.image(at.x, at.y, this.setting.atlas, frame).setOrigin(0.5, 1).setFlipX(flip).setDepth(depth));
    const image = add(piece + ':0', at.y);
    this.standing.set(piece, [...this.standing.get(piece) ?? [], image]);
    if (shade) this.keep(this.scene.add.image(at.x - 1, at.y - 1, 'shadow').setDepth(3).setDisplaySize(shade, Math.min(13, shade * 0.22 + 3)).setAlpha(0.7));
    if (y - h < EAVES) {
      const veil = add(piece + ':0', DEPTH_GLOW + 0.2).setCrop(0, 0, image.width, EAVES - (y - h));
      this.veils.push(veil);
      this.standing.get(piece)!.push(veil);
    }
    if (lit) this.shine(add(piece + ':lit:0', DEPTH_GLOW + 0.3));
    for (const lamp of lamps) this.lamp(x + lamp.x, y + lamp.y, lamp.scale, lamp.tint);
  }

  /** Something that is only there at some hours. For things without lamps or a shadow. */
  reveal(piece: string, there: boolean): void {
    for (const image of this.standing.get(piece) ?? []) image.setAlpha(Number(there));
  }

  /** A halo that goes out with this place. */
  lamp(x: number, y: number, scale: number, tint = 0xffd8a0): Image {
    const image = this.keep(this.scene.add.image(this.left + x, this.top + y, 'glow').setScale(scale).setBlendMode('ADD').setDepth(DEPTH_GLOW + 0.4).setTint(tint).setAlpha(0));
    this.glows.push(image);
    return image;
  }

  // --- The sky and the water ---

  private repaint(): void {
    const { day, minuteOfDay } = this.world.state;
    this.paintedAt = day * 1440 + minuteOfDay;
    const sky = new Pix(this.wide, STAGE.sky);
    composeSky(sky, minuteOfDay, this.setting.sky(day, minuteOfDay));
    this.fill(this.setting.key + '-sky', sky);
    if (this.water) this.reflect(sky);
  }

  /** Everything above the water line once more, upside down, a little darker, and pushed about row by row. */
  private reflect(sky: Pix): void {
    const { axis, top } = this.backdrop.water!;
    const { day, lit } = this.distance;
    const h = STAGE.h - top;
    const out = new Pix(this.wide, h * 2);
    const glow = this.dark * 0.8;
    for (let phase = 0; phase < 2; phase++) for (let y = 0; y < h; y++) {
      const from = Math.max(0, Math.min(STAGE.sky - 1, 2 * axis - top - y));
      const push = Math.round(Math.sin(y * 1.9 + phase * 2.4) * Math.min(3, 0.5 + y * 0.06));
      mirrorRow(out, y + phase * h, push, from, [[sky, 1], [day, 1], [lit, glow]]);
    }
    this.fill(waterOf(this.setting), out);
  }

  // --- Every frame ---

  update(now: number): void {
    const { day, minuteOfDay } = this.world.state;
    if (Math.abs(day * 1440 + minuteOfDay - this.paintedAt) >= (quickHour(minuteOfDay) ? LASTS.quick : LASTS.slow)) this.repaint();
    const { left, scene: { cameras: { main } } } = this;
    const gone = main.scrollX - left;
    this.sky.x = left + Math.round(gone * DRIFT.sky);
    for (const image of this.far) image.x = left + Math.round(gone * DRIFT.far);
    if (!this.water) return;
    this.water.x = this.far[0].x;
    this.water.setFrame(String(Math.floor(now / RIPPLE) % 2));
  }

  light(day: number): void {
    const changed = Math.abs(1 - day - this.dark) > 0.12;
    this.dark = 1 - day;
    for (const image of this.lit) image.setAlpha(Math.max(0, Math.min(1, this.dark * 1.5 - 0.2)));
    for (const image of this.glows) image.setAlpha(0.5 * Math.max(0, this.dark * 1.3 - 0.2));
    const grey = Math.round(255 * (1 - DARKEST * this.dark)) * 0x10101;
    for (const image of this.veils) image.setVisible(this.dark > 0.1).setTint(grey);
    if (changed) this.repaint();
  }

  get darkness(): number {
    return this.dark;
  }

  /** The distance scrolls, and so does whatever is found in it. */
  get farLeft(): number {
    return this.far[0].x;
  }

  destroy(): void {
    for (const image of this.images) image.destroy();
  }
}

function mirrorRow(out: Pix, y: number, push: number, from: number, layers: ReadonlyArray<readonly [Pix, number]>): void {
  for (let x = 0; x < out.w; x++) {
    const at = (y * out.w + x) * 4;
    const source = (from * out.w + Math.max(0, Math.min(out.w - 1, x + push))) * 4;
    for (const [{ data }, strength] of layers) {
      const alpha = data[source + 3] / 255 * strength;
      for (let c = 0; c < 3; c++) out.data[at + c] += (data[source + c] * 0.88 - out.data[at + c]) * alpha;
    }
    out.data[at + 3] = 255;
  }
}
