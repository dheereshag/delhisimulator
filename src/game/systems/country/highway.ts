import Phaser from 'phaser';
import { local, place, TOLL } from '../../art/country/plan.ts';
import { headingFrame } from '../../art/voxel.ts';
import { contactOf, type Contact, type Rider } from '../../contact.ts';
import { halves, KINDS, type KindId } from '../../drivers.ts';
import { applyEffects } from '../../life/effects.ts';
import { inCar } from '../../life/garage.ts';
import { showOff } from '../../life/stunts.ts';
import { speedOf } from '../../riding.ts';
import { brushedLine, driverName, hitLine, HORNS } from '../../roadTalk.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';
import { drive, enter, pick, trailer, WAYS, type Mover, type Way, type WayId } from './convoy.ts';
import { PIECES } from './painter.ts';

type Image = Phaser.GameObjects.Image;
interface Rig { body: Image; shadow: Image; beam: Image }
interface Boom { image: Image; wall: Phaser.Physics.Arcade.StaticBody; up: number; way: 'east' | 'west'; /** Seconds he has stood there, and whether it is up for him. */ asked: number; mine: boolean }

const HEADINGS = 32;
const VIEW = 330;
/** Kept clear around him when he arrives. */
const ROOM = 260;
/** Movers kept on each way, whether or not anybody is looking. */
const CROWD: Record<WayId, number> = { east: 9, west: 9, in: 2, out: 2 };
/** Half the width of a lane as a driver sees it. */
const LANE_HALF = 17;
const [SHAVE, SHAVE_SPEED] = [10, 130];
export const TOLL_FEE = 45;
/** Seconds of standing at the bar before somebody looks up. */
const LOOKS_UP = 0.8;

/** The highway, the old road and the way into the villages, with everybody on them. */
export class Highway {
  private readonly movers: Mover[] = [];
  private readonly rigs: Rig[] = [];
  private readonly booms: Boom[];
  private readonly beside = new Map<number, { along: number; touched: number }>();
  private readonly me: Rider & Point = { x: 0, y: 0, vx: 0, vy: 0, heading: 0, long: 4, wide: 4 };
  private clock = 0;
  private lamps = 0;
  private hornIn = 2;

  constructor(private readonly world: World, private readonly obstacles: () => readonly Point[], private readonly closed: () => boolean = () => false) {
    this.booms = [this.boom('east', TOLL.x + 26, 96), this.boom('west', TOLL.x - 26, 136)];
  }

  private boom(way: 'east' | 'west', x: number, y: number): Boom {
    const at = place({ x, y });
    return {
      way, up: 0, asked: 0, mine: false, wall: this.world.addWall([at.x - 2, at.y + 6, 5, 20]),
      image: this.world.scene.add.image(at.x, at.y + 34, PIECES, 'barrier:0').setOrigin(0.5, 1).setDepth(at.y + 28),
    };
  }

  /** Spread along the road, as if they had been driving all morning. */
  fill(): void {
    this.movers.length = 0;
    this.beside.clear();
    for (const id of Object.keys(WAYS) as WayId[]) {
      const way = WAYS[id];
      for (let i = 0; i < this.crowd(id); i++) this.movers.push(enter(way, pick(id, Math.random()), way.length * (i + 0.2 + Math.random() * 0.5) / this.crowd(id)));
    }
    // Nobody is already where he comes round the corner.
    const me = local(this.world.player);
    for (const mover of [...this.movers]) if (Math.hypot(mover.x - me.x, mover.y - me.y) < ROOM) this.movers.splice(this.movers.indexOf(mover), 1);
  }

  private shut(id: WayId): boolean { return (id === 'in' || id === 'out') && this.closed(); }

  /** Trucks own the night, and there are fewer of everybody else. */
  private crowd(id: WayId): number {
    if (this.shut(id)) return 0;
    const { minuteOfDay } = this.world.state;
    return Math.max(1, Math.round(CROWD[id] * (minuteOfDay < 330 || minuteOfDay > 1350 ? 0.5 : 1)));
  }

  light(lamps: number): void { this.lamps = lamps; }

  update(dt: number): void {
    this.clock += dt;
    this.lookAtMe();
    const things = this.obstacles().map(local);
    for (const mover of this.movers) drive(mover, this.movers, each => this.ahead(each, things), dt);
    this.recycle();
    this.moveBooms(dt);
    this.meetAll();
    this.draw();
    this.horns(dt);
  }

  private recycle(): void {
    for (const [i, { way, s }] of this.movers.entries()) if (s >= way.length - 2 || this.shut(way.id)) this.movers.splice(i, 1);
    for (const id of Object.keys(WAYS) as WayId[]) {
      const way = WAYS[id];
      const mine = this.movers.filter(mover => mover.way === way);
      if (mine.length < this.crowd(id) && mine.every(({ s }) => s > 170) && Math.random() < 0.02 && this.unseen(way)) this.movers.push(enter(way, pick(id, Math.random()), 0));
    }
  }

  /** Traffic comes from somewhere, never out of thin air. */
  private unseen(way: Way): boolean {
    const { x, y } = place(way.at(0));
    return Math.hypot(x - this.me.x, y - this.me.y) > ROOM;
  }

  // --- What they see ---

  private lookAtMe(): void {
    const { player, state, motion } = this.world;
    const { velocity } = player.body!;
    const wheels = state.riding || state.pushing;
    const car = state.riding && inCar(state);
    Object.assign(this.me, { x: player.x, y: player.y, vx: velocity.x, vy: velocity.y, heading: motion.heading, long: car ? 21 : wheels ? 12 : 4, wide: car ? 9 : 4 });
  }

  private ahead(mover: Mover, things: readonly Point[]): number {
    const [dx, dy] = [Math.cos(mover.heading), Math.sin(mover.heading)];
    const front = KINDS[mover.what.kind].length / 2;
    let gap = Infinity;
    const me = local(this.me);
    for (const [i, { x, y }] of [me, ...things].entries()) {
      const along = (x - mover.x) * dx + (y - mover.y) * dy;
      const across = Math.abs((y - mover.y) * dx - (x - mover.x) * dy);
      if (along > 0 && along < 260 && across < LANE_HALF) gap = Math.min(gap, along - front - (i ? 16 : this.me.long));
    }
    return gap;
  }

  // --- The toll ---

  private moveBooms(dt: number): void {
    for (const boom of this.booms) {
      const wanted = this.movers.some(({ way, paid, waits, s }) => way.id === boom.way && paid && (waits < 0.6) && this.passing(way.id, s)) || this.opensForMe(boom, dt);
      boom.up = Math.max(0, Math.min(1, boom.up + (wanted ? 4 : -2.4) * dt));
      const frame = `barrier:${boom.up > 0.75 ? 2 : boom.up > 0.25 ? 1 : 0}`;
      if (boom.image.frame.name !== frame) boom.image.setFrame(frame);
      boom.wall.enable = boom.up < 0.25;
    }
  }

  /** From the booth until the last wheel is clear of the bar. */
  private passing(id: string, s: number): boolean {
    const x = WAYS[id as 'east'].at(s).x;
    return Math.abs(x - TOLL.x) < 118;
  }

  /** One look, one payment, and then it stays up until he has driven clear of it. */
  private opensForMe(boom: Boom, dt: number): boolean {
    const { wall, way } = boom;
    const { world, me } = this;
    const away = me.x - wall.center.x;
    const near = world.state.riding && Math.abs(away) < 48 && me.y > wall.top - 8 && me.y < wall.bottom + 10;
    if (!near) {
      boom.asked = 0;
      return boom.mine = false;
    }
    if (boom.mine) return true;
    // From behind there is nobody to pay, and nobody to stop him.
    if ((way === 'east') !== (away < 0)) return boom.mine = true;
    boom.asked += dt;
    if (boom.asked < LOOKS_UP) return false;
    this.pay();
    return boom.mine = true;
  }

  private pay(): void {
    const { world } = this;
    const at = place({ x: TOLL.x + 34, y: 112 });
    if (!inCar(world.state)) return world.shout('Two wheels go free. They made that gap for you, and then they gave it to a cow.', at, 'Toll clerk', 4200);
    if (world.state.balanceInr < TOLL_FEE) return world.shout('No change? No anything? Go, go. There is a queue.', at, 'Toll clerk', 3600);
    world.apply(state => applyEffects(state, { cash: -TOLL_FEE }));
    world.float(`-₹${TOLL_FEE}`, 'bad');
    world.shout('Forty-five rupees. For the road. No, I do not know which road.', at, 'Toll clerk', 3800);
  }

  // --- Meeting him ---

  private meetAll(): void {
    const { world, me } = this;
    if (!world.free) return this.beside.clear();
    for (const mover of this.movers) {
      const at = place(mover);
      if (Math.abs(at.x - me.x) > 150 || Math.abs(at.y - me.y) > 110) { this.beside.delete(mover.id); continue; }
      this.meet(mover, contactOf({ ...at, heading: mover.heading, speed: mover.speed, kind: mover.what.kind }, me));
      if (mover.what.tows) this.meetTrolley(mover);
      if (world.state.incident) return;
    }
  }

  private meetTrolley(mover: Mover): void {
    const behind = trailer(mover);
    const contact = contactOf({ ...place(behind), heading: behind.heading, speed: mover.speed, kind: 'truck' }, this.me);
    // A trolley is shorter than a truck, so only its sides count.
    if (contact.gap < 0 && Math.abs(contact.along) < 32) this.hit(mover, contact);
  }

  private meet(mover: Mover, contact: Contact): void {
    const { along, gap, passing } = contact;
    const before = this.beside.get(mover.id);
    const now = { along, touched: before?.touched ?? -9 };
    this.beside.set(mover.id, now);
    if (gap < 0) return this.hit(mover, contact);
    const passed = before && Math.sign(before.along) !== Math.sign(along) && Math.abs(along - before.along) < 60;
    if (passed && this.world.state.riding && gap < SHAVE && passing > SHAVE_SPEED && speedOf(this.world.motion) > SHAVE_SPEED && this.clock - now.touched > 1.5) this.shave(mover);
  }

  private hit(mover: Mover, { nx, ny, gap, closing }: Contact): void {
    const { world } = this;
    world.player.setPosition(world.player.x - nx * gap, world.player.y - ny * gap);
    if (closing <= 0) return;
    const nudge = this.beside.get(mover.id);
    const fresh = !nudge || this.clock - nudge.touched > 1.5;
    if (nudge) nudge.touched = this.clock;
    if (fresh) mover.waits = 0.5 + closing / 200;
    if (!world.state.riding) return;
    const fell = world.knock(nx, ny, closing);
    if (!fresh) return;
    world.audio.cue(closing > 150 ? 'crash' : 'clank', { volume: 0.05 + Math.min(0.12, closing / 2500) });
    if (closing > 45 || fell) this.say(mover, hitLine(mover.what.kind, Math.random()));
  }

  private shave(mover: Mover): void {
    const { world } = this;
    world.scene.events.emit('ride:near');
    world.apply(state => showOff(state, 1, 1));
    world.float('Phew', 'good');
    world.audio.cue('whoosh', { volume: 0.08 });
    if (Math.random() < 0.3) this.say(mover, brushedLine(Math.random()));
  }

  private say(mover: Mover, words: string): void {
    const { kind, texture, driver } = mover.what;
    this.world.shout(words, this.rigFor(mover) ?? place(mover), driver ?? driverName(kind, Number(texture.at(-1)) || 0), 3000);
  }

  private rigFor(mover: Mover): Image | null {
    const at = place(mover);
    return this.rigs.find(({ body }) => body.visible && Math.abs(body.x - at.x) < 3)?.body ?? null;
  }

  private horns(dt: number): void {
    if ((this.hornIn -= dt) > 0) return;
    this.hornIn = 2.5 + Math.random() * 5;
    const near = this.movers.filter(mover => Math.abs(place(mover).x - this.me.x) < VIEW && Math.abs(place(mover).y - this.me.y) < 200);
    const loud = near.find(({ speed, what }) => speed < what.pace * 0.4) ?? near[0];
    if (!loud) return;
    const { rate, volume } = HORNS[loud.what.kind];
    if (loud.what.kind === 'bicycle') this.world.audio.cue('bell', { volume, rate: 1.6 });
    else this.world.audio.playHonk(rate * (0.95 + Math.random() * 0.1), volume * 0.7);
  }

  // --- Drawing ---

  private rig(i: number): Rig {
    const { scene } = this.world;
    return this.rigs[i] ??= {
      shadow: scene.add.image(0, 0, 'shadow').setDepth(3).setAlpha(0.7), body: scene.add.image(0, 0, 'shadow'),
      beam: scene.add.image(0, 0, 'beam').setOrigin(0, 0.5).setDepth(DEPTH_GLOW).setBlendMode(Phaser.BlendModes.ADD),
    };
  }

  private put(i: number, texture: string, kind: KindId, { x, y, heading }: Point & { heading: number }, lit: boolean, speed: number): void {
    const { body, shadow, beam } = this.rig(i);
    const at = place({ x, y });
    const [half, wide] = halves({ kind, heading } as Parameters<typeof halves>[0]);
    const shake = speed > 4 && speed < 90 && (texture.startsWith('country-tractor') || kind === 'truck') ? Math.floor(this.clock * 13 + i) % 2 : 0;
    body.setTexture(texture, headingFrame(heading, HEADINGS)).setPosition(at.x, at.y - shake).setDepth(at.y).setVisible(true);
    shadow.setPosition(at.x, at.y + 1).setRotation(heading).setDisplaySize(half * 2 + 8, wide * 2 + 7).setVisible(true);
    beam.setPosition(at.x + Math.cos(heading) * half, at.y + Math.sin(heading) * half / 2 - 8).setRotation(heading).setAlpha(0.72 * this.lamps).setVisible(lit && this.lamps > 0.03);
  }

  private draw(): void {
    const { centerX, centerY } = this.world.scene.cameras.main.worldView;
    const { textures } = this.world.scene;
    let used = 0;
    for (const mover of this.movers) {
      const at = place(mover);
      const { texture, kind, tows } = mover.what;
      if (Math.abs(at.x - centerX) > VIEW + 60 || Math.abs(at.y - centerY) > 250 || !textures.exists(texture)) continue;
      this.put(used++, texture, kind, mover, kind !== 'bicycle', mover.speed);
      if (tows) this.put(used++, tows, 'truck', trailer(mover), false, mover.speed);
    }
    this.hide(used);
  }

  hide(from = 0): void {
    for (const { body, shadow, beam } of this.rigs.slice(from)) for (const part of [body, shadow, beam]) part.setVisible(false);
  }

  destroy(): void {
    for (const { wall } of this.booms) this.world.removeWall(wall);
  }
}
