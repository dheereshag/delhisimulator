import type Phaser from 'phaser';
import { LAYOUT, pieces, solidsOf, type Occasion, type Put } from '../../art/country/layout.ts';
import { place, placeRect } from '../../art/country/plan.ts';
import type { Piece } from '../../art/landmarks/kit.ts';
import { DEPTH_CEILING, DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';
import { PIECES } from './painter.ts';

type Image = Phaser.GameObjects.Image;

interface Prop { put: Put; piece: Piece; at: Point; image: Image; lit: Image | null; lamps: Image[]; bodies: Phaser.Physics.Arcade.StaticBody[]; up: boolean }

const MARGIN = 60;
const LOOK_AROUND = 0.2;
const FAINT = 0.36;
/** Lower than this, nothing can hide him. */
const TALL = 34;
/** A roof over a road lets him see what is standing under it, a good braking distance before he is there. */
const [BRAKING, LANES] = [150, 34];

/** Everything that stands still in the countryside, whether today or always. */
export class Props {
  private readonly all: Prop[];
  private near: Prop[] = [];
  private lookIn = 0;
  private power = 0;
  private now: ReadonlySet<Occasion> = new Set();

  constructor(private readonly world: World) {
    this.all = LAYOUT.map(put => this.build(put));
  }

  private build(put: Put): Prop {
    const { scene } = this.world;
    const piece = pieces[put.piece];
    const at = place(put);
    const picture = (frame: string, depth: number): Image =>
      scene.add.image(at.x, at.y, PIECES, `${put.piece}:${frame}`).setOrigin(0.5, 1).setDepth(depth).setFlipX(!!put.flip).setVisible(false);
    return {
      put, piece, at, up: false, bodies: [],
      image: picture('0', put.over ? DEPTH_CEILING : at.y),
      lit: piece.lit ? picture('lit:0', DEPTH_GLOW).setAlpha(0) : null,
      lamps: (piece.lamps ?? []).map(({ x, y, scale, tint }) => this.world.glow(at.x + x, at.y + y, scale, { tint, always: true }).setVisible(false)),
    };
  }

  /** Puts up what today needs and takes down what it does not. */
  show(now: ReadonlySet<Occasion>): void {
    this.now = now;
    for (const prop of this.all) {
      const up = !prop.put.when || now.has(prop.put.when);
      if (up === prop.up) continue;
      prop.up = up;
      for (const body of prop.bodies) this.world.removeWall(body);
      prop.bodies = up ? solidsOf(prop.put).map(rect => this.world.addWall(placeRect(rect))) : [];
    }
    this.lookIn = 0;
  }

  has(occasion: Occasion): boolean { return this.now.has(occasion); }
  /** The picture of the first piece with this name, for whoever moves it. */
  find(name: string): Image | undefined { return this.all.find(({ put }) => put.piece === name)?.image; }

  light(power: number): void {
    this.power = power;
    for (const { lit, lamps, image } of this.all) {
      lit?.setAlpha(power * image.alpha);
      for (const lamp of lamps) lamp.setAlpha(0.66 * power);
    }
  }

  update(dt: number): void {
    if ((this.lookIn -= dt) <= 0) this.lookAround();
    for (const prop of this.near) if (prop.put.over || prop.piece.h > TALL) this.reveal(prop, dt);
  }

  private lookAround(): void {
    this.lookIn = LOOK_AROUND;
    const { x, y, right, bottom } = this.world.scene.cameras.main.worldView;
    this.near = [];
    for (const prop of this.all) {
      const { at, piece, image, lit, lamps, up } = prop;
      const seen = up && at.x + piece.w / 2 > x - MARGIN && at.x - piece.w / 2 < right + MARGIN && at.y > y - MARGIN && at.y - piece.h < bottom + MARGIN;
      if (seen) this.near.push(prop);
      if (image.visible === seen) continue;
      image.setVisible(seen);
      lit?.setVisible(seen);
      for (const lamp of lamps) lamp.setVisible(seen);
    }
  }

  private hides({ put, at, piece, image }: Prop): boolean {
    const { x, y } = this.world.player;
    if (put.over) return Math.abs(x - at.x) < piece.w / 2 + BRAKING && y > at.y - piece.h - LANES && y < at.y + LANES;
    return image.depth > y && Math.abs(x - at.x) < piece.w / 2 - 2 && y > at.y - piece.h + 6 && y - 16 < at.y;
  }

  /** Whatever he is behind goes thin until he has come out again. */
  private reveal(prop: Prop, dt: number): void {
    const { image, lit } = prop;
    const goal = this.hides(prop) ? FAINT : 1;
    if (image.alpha === goal) return;
    image.setAlpha(Math.abs(goal - image.alpha) < 0.03 ? goal : image.alpha + (goal - image.alpha) * Math.min(1, dt * 10));
    lit?.setAlpha(this.power * image.alpha);
  }

  destroy(): void {
    for (const { bodies } of this.all) for (const body of bodies) this.world.removeWall(body);
  }
}
