import type Phaser from 'phaser';
import type { Piece } from '../../art/landmarks/kit.ts';
import { CITY, isUp, pieceOf, solids, WATERS, type Put } from '../../city/layout.ts';
import { dusk, khauOpen, mains, playtime } from '../../city/hours.ts';
import { SEATS, spin, swing, tilt } from '../../city/motion.ts';
import { awayOn } from '../../life/treats/away.ts';
import { isSunday } from '../../simulation.ts';
import { DEPTH_CEILING, DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';

export const CITY_ATLAS = 'city';

/** How far outside the picture things are kept ready, so that they are there when a scooter arrives. */
const MARGIN = 80;
const LOOK_AROUND = 0.2;
const STALLS = new Set(['chole', 'momo', 'jalebi', 'golgappa', 'kulfi', 'paan']);
const GENTLE = 0.3;
const FAINT = 0.38;

interface Prop {
  put: Put;
  piece: Piece;
  image: Phaser.GameObjects.Image;
  lit: Phaser.GameObjects.Image | null;
  /** How bright its windows are, 0 to 1. They fade together with the wall they are in. */
  power: number;
  lamps: Phaser.GameObjects.Image[];
}

/** Frame of a moving part at a time in seconds. */
const MOVING: Record<string, (seconds: number, playing: boolean, put: Put) => number> = {
  fountain: seconds => Math.floor(seconds * 7) % 3,
  nishan: seconds => Math.floor(seconds * 5) % 3,
  pennant: seconds => Math.floor(seconds * 6) % 3,
  seat: (seconds, playing, { x }) => playing ? swing(seconds, SEATS.indexOf(x)) : 2,
  seesaw: (seconds, playing) => playing ? tilt(seconds) : 0,
  roundabout: (seconds, playing) => playing ? Math.floor(spin(seconds) / (Math.PI / 12)) % 4 : 0,
};

/** Everything that stands still, or at least stays where it is. */
export class Props {
  private readonly world: World;
  private readonly all: Prop[] = [];
  private near: Prop[] = [];
  private lookIn = 0;
  private bodies: Phaser.Physics.Arcade.StaticBody[] = [];
  private sunday: boolean | null = null;
  private playing = false;

  constructor(world: World) {
    this.world = world;
    for (const put of CITY) this.all.push(this.build(put));
    for (const rect of [...WATERS, ...CITY.filter(put => !put.on).flatMap(solids)]) world.addWall(rect);
    this.changeDay();
    this.light();
  }

  private build(put: Put): Prop {
    const piece = pieceOf(put);
    const { scene } = this.world;
    const depth = put.over ? DEPTH_CEILING : put.y + (put.lift ?? 0);
    const picture = (frame: string, at: number) => scene.add.image(put.x, put.y, CITY_ATLAS, frame).setOrigin(0.5, 1).setDepth(at).setFlipX(!!put.flip);
    return {
      put, piece,
      image: picture(put.piece + ':0', depth),
      lit: piece.lit ? picture(put.piece + ':lit:0', DEPTH_GLOW).setAlpha(0) : null,
      power: 0,
      lamps: (piece.lamps ?? []).map(({ x, y, scale, tint }) => this.world.glow(put.x + (put.flip ? -x : x), put.y + y, scale, { tint, always: true })),
    };
  }

  /** Puts up the Sunday bazaar, or takes it down. */
  changeDay(): void {
    this.playing = playtime(this.world.state);
    const sunday = isSunday(this.world.state.day);
    if (sunday === this.sunday) return;
    this.sunday = sunday;
    for (const body of this.bodies) this.world.removeWall(body);
    this.bodies = CITY.filter(put => put.on && isUp(put, sunday)).flatMap(solids).map(rect => this.world.addWall(rect));
    this.lookIn = 0;
  }

  light(): void {
    const { state } = this.world;
    const [street, own, open, away] = [mains(state), dusk(state), khauOpen(state), awayOn(state.day)];
    for (const prop of this.all) {
      const { put, lit, lamps, image } = prop;
      const stall = STALLS.has(put.piece);
      const cooks = open && put.piece !== away;
      prop.power = stall ? cooks ? own : 0 : street;
      if (stall) image.setFrame(`${put.piece}:${cooks ? 0 : 1}`);
      lit?.setAlpha(prop.power * image.alpha);
      for (const lamp of lamps) lamp.setAlpha(0.66 * prop.power);
    }
  }

  update(dt: number): void {
    this.lookIn -= dt;
    if (this.lookIn <= 0) this.lookAround();
    const seconds = this.world.scene.time.now / 1000;
    for (const prop of this.near) {
      const move = MOVING[prop.put.piece];
      if (move) prop.image.setFrame(`${prop.put.piece}:${move(seconds, this.playing, prop.put)}`);
      if (prop.piece.h > 40) this.reveal(prop, dt);
    }
  }

  private lookAround(): void {
    this.lookIn = LOOK_AROUND;
    const { centerX, centerY, width, height } = this.world.scene.cameras.main.worldView;
    const [reachX, reachY] = [width / 2 + MARGIN, height / 2 + MARGIN];
    this.near = [];
    for (const prop of this.all) {
      const { put, piece, image, lit, lamps } = prop;
      const seen = isUp(put, !!this.sunday) && Math.abs(put.x - centerX) < reachX + piece.w / 2 && Math.abs(put.y - piece.h / 2 - centerY) < reachY + piece.h / 2;
      if (seen) this.near.push(prop);
      if (image.visible === seen) continue;
      image.setVisible(seen);
      lit?.setVisible(seen);
      for (const lamp of lamps) lamp.setVisible(seen);
    }
  }

  /** Walls go thin when he is behind them. */
  private reveal({ put, piece, image, lit, power }: Prop, dt: number): void {
    const { player } = this.world;
    const hidden = player.visible && image.depth > player.y && Math.abs(player.x - put.x) < piece.w / 2 - 3 &&
      player.y > put.y - piece.h + 8 && player.y - 16 < put.y;
    const goal = hidden ? FAINT : 1;
    if (image.alpha === goal) return;
    image.setAlpha(Math.abs(goal - image.alpha) < 0.03 ? goal : image.alpha + (goal - image.alpha) * Math.min(1, dt / GENTLE * 3));
    lit?.setAlpha(power * image.alpha);
  }
}
