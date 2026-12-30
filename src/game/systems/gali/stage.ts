import Phaser from 'phaser';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { FRONTAGE, LANE_JOBS } from '../../art/gali/backdrop.ts';
import { bikes, parkedRickshaw } from '../../art/gali/bikes.ts';
import { animals, passers, people } from '../../art/gali/neighbours.ts';
import { sheets, type Sheets } from '../../art/gali/openings.ts';
import { FAIRY, HUNG, type Hung } from '../../art/gali/overhead.ts';
import { FLOORS, LANE, place, placeRect, POSTS, wallsAround } from '../../art/gali/plan.ts';
import { things, type ThingId } from '../../art/gali/things.ts';
import type { Rect } from '../../map.ts';
import { DEPTH_CEILING, DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import { LANE_ATLAS } from './actor.ts';

type Image = Phaser.GameObjects.Image;

const OVER_ATLAS = 'lane-over';
const DAY = 'lane-day';
const LIT = 'lane-lit';
/** Frames between two pieces of painting, so that breakfast does not stutter. */
const REST = 3;

interface Standing { thing: ThingId; x: number; y: number; solid?: readonly [w: number, h: number]; flip?: boolean }

/** Things nobody has moved since they were put down for a minute. */
const STANDING: readonly Standing[] = [
  { thing: 'drum-blue', x: 143, y: 151, solid: [12, 3] }, { thing: 'bucket-red', x: 235, y: 153 },
  { thing: 'barber-chair', x: 447, y: 156, solid: [11, 5] }, { thing: 'chair', x: 433, y: 208, solid: [2, 6] }, { thing: 'pump-box', x: 432, y: 277, solid: [4, 8] },
  { thing: 'tap', x: 498, y: 351, solid: [8, 5] }, { thing: 'water-slate', x: 548, y: 336 }, { thing: 'drum-blue', x: 540, y: 350, solid: [12, 5] }, { thing: 'drum-grey', x: 553, y: 349, solid: [12, 4] },
  { thing: 'ironing', x: 634, y: 355, solid: [31, 6] }, { thing: 'tree', x: 610, y: 403, solid: [24, 9] },
  { thing: 'sack', x: 814, y: 530, solid: [12, 5] }, { thing: 'stool', x: 951, y: 536, solid: [12, 6] },
  ...POSTS.map(({ x, y }) => ({ thing: 'post' as const, x, y, solid: [4, 4] as const })),
];

const RICKSHAW = { x: 846, y: 531, heading: 2 } as const;
const CROWN = { x: 610, y: 379 } as const;

interface Overhead { image: Image; hung: Hung; bounds: Phaser.Geom.Rectangle }

/** The lane itself: what it is painted on, what stands in it and what hangs over it. */
export class Stage {
  private readonly scene: Phaser.Scene;
  private readonly bodies: Phaser.Physics.Arcade.StaticBody[] = [];
  private readonly overhead: Overhead[] = [];
  private readonly fairy: Image[] = [];
  private fresh: Sheets | null = null;
  private job = 0;
  private wait = REST;
  private clock = 0;
  private backdrop: Image | null = null;
  lit: Image | null = null;

  constructor(private readonly world: World) {
    this.scene = world.scene;
    registerAtlas(this.scene, LANE_ATLAS, { ...people, ...passers, ...animals, ...things, ...bikes, rickshaw: parkedRickshaw });
    registerAtlas(this.scene, OVER_ATLAS, Object.fromEntries([...HUNG, ...FAIRY].map(({ id, sprite }) => [id, sprite])), 512);
    for (const rect of wallsAround(FLOORS, [0, 0, LANE.w, LANE.h])) this.wall(rect);
    for (const each of STANDING) this.stand(each);
    this.parkRickshaw();
    for (const hung of HUNG) this.hang(hung);
    this.hangCrown();
    for (const { id, x, y } of FAIRY) this.fairy.push(this.over(id, x, y).setDepth(DEPTH_GLOW).setVisible(false));
    if (this.scene.textures.exists(DAY)) this.show();
  }

  private wall(rect: Rect): void {
    this.bodies.push(this.world.addWall(placeRect(rect)));
  }

  private stand({ thing, x, y, solid }: Standing): void {
    const at = place({ x, y });
    const image = this.scene.add.image(at.x, at.y, LANE_ATLAS, thing + ':0').setOrigin(0.5, 1).setDepth(at.y);
    this.world.shadow(image);
    if (solid) this.wall([x - solid[0] / 2, y - solid[1], ...solid]);
  }

  private parkRickshaw(): void {
    const { x, y, heading } = RICKSHAW;
    const at = place({ x, y });
    this.scene.add.image(at.x, at.y, LANE_ATLAS, 'rickshaw:' + heading).setOrigin(0.5, parkedRickshaw.originY).setDepth(at.y + 4);
    this.wall([x - 17, y - 6, 34, 11]);
  }

  private over(id: string, x: number, y: number): Image {
    const at = place({ x, y });
    return this.scene.add.image(at.x, at.y, OVER_ATLAS, id + ':0').setOrigin(0).setDepth(DEPTH_CEILING);
  }

  private hang(hung: Hung): void {
    const image = this.over(hung.id, hung.x, hung.y);
    this.overhead.push({ image, hung, bounds: new Phaser.Geom.Rectangle(image.x, image.y, image.width, image.height) });
  }

  private hangCrown(): void {
    const at = place(CROWN);
    const image = this.scene.add.image(at.x, at.y, LANE_ATLAS, 'crown:0').setOrigin(0.5, 1).setDepth(DEPTH_CEILING);
    this.overhead.push({ image, hung: { id: 'crown', ...CROWN, sprite: things.crown, fades: true }, bounds: new Phaser.Geom.Rectangle(image.x - 28, image.y - 38, 56, 38) });
  }

  // --- Painting ---

  get painted(): boolean { return this.backdrop !== null; }

  private paintNext(): void {
    this.fresh ??= sheets(LANE.w, LANE.h);
    LANE_JOBS[this.job++](this.fresh);
    if (this.job < LANE_JOBS.length) return;
    this.register(DAY, this.fresh.day.data);
    this.register(LIT, this.fresh.lit.data);
    this.fresh = null;
    this.show();
  }

  private register(key: string, data: Uint8ClampedArray<ArrayBuffer>): void {
    const texture = this.scene.textures.createCanvas(key, LANE.w, LANE.h)!;
    texture.getContext().putImageData(new ImageData(data, LANE.w, LANE.h), 0, 0);
    texture.refresh();
  }

  /** He is already at the door, so the rest is painted while he is still in the dark. */
  finish(): void {
    while (!this.painted) this.paintNext();
  }

  private show(): void {
    const { x, y } = place({ x: 0, y: 0 });
    this.backdrop = this.scene.add.image(x, y, DAY).setOrigin(0).setDepth(1);
    this.lit = this.scene.add.image(x, y, LIT).setOrigin(0).setDepth(DEPTH_GLOW).setAlpha(0);
    // The roofs between him and the road, once more, in front of whatever drives past.
    for (const [left, top, right, bottom] of FRONTAGE) {
      this.scene.add.image(x, y, DAY).setOrigin(0).setCrop(left, top, right - left, bottom - top).setDepth(y + LANE.h);
    }
  }

  // --- Every frame ---

  update(dt: number, inside: boolean, wind: number): void {
    if (!this.painted && --this.wait <= 0) {
      this.wait = REST;
      this.paintNext();
    }
    if (!inside) return;
    this.clock += dt;
    const { x, y } = this.world.player;
    for (const { image, hung, bounds } of this.overhead) {
      if (hung.sways) image.setAngle(Math.sin(this.clock * 1.7 + image.x) * (0.5 + wind * 2.2));
      if (!hung.fades) continue;
      const under = x > bounds.x - 5 && x < bounds.right + 5 && y > bounds.y + 2 && y - 24 < bounds.bottom;
      const alpha = under ? 0.34 : 1;
      if (image.alpha !== alpha) image.setAlpha(Phaser.Math.Linear(image.alpha, alpha, Math.min(1, dt * 9)));
    }
    for (const image of this.fairy) if (image.visible) image.setFrame(image.frame.name.replace(/:\d$/, ':' + Math.floor(this.clock * 2.4) % 2));
  }

  celebrate(on: boolean): void {
    for (const image of this.fairy) image.setVisible(on);
  }

  destroy(): void {
    for (const body of this.bodies) this.world.removeWall(body);
  }
}
