import type { FolkId } from '../../art/landmarks/folk.ts';
import { stride, type Carry } from '../../city/acts.ts';
import { open } from '../../city/ground.ts';
import { isZebra, NODES, route, type NodeId } from '../../city/paths.ts';
import { halves, heldUp, type Vehicle } from '../../drivers.ts';
import type { FacingDir } from '../../types.ts';
import { personFrame, directionOf } from '../../walkers.ts';
import { inHisWay } from '../bystanders.ts';
import type { Point } from '../world.ts';
import type { Figure } from './figure.ts';
import { between, type Street } from './street.ts';

const ARRIVED = 3;
/** Two walk side by side, and the next two follow this many seconds later. */
const BEHIND = 0.75;
const TRAIL_STEP = 0.05;
const ABREAST = { x: 7, y: 3, lag: 9 } as const;
const PERSONAL_SPACE = 13;
const KERB = 9;
/** Seconds they wait for a gap in the traffic, for somebody who has parked on the stripes, and for a driver who is waiting for them. */
const PATIENCE = { gap: 7, bumper: 16, nod: 2 } as const;
/** How far back and to the side people spread out while they wait, and how far ahead of their feet they look. */
const QUEUE = { back: 20, side: 17 } as const;
const NEXT_STEP = 12;
const UMBRELLA_HEIGHT = -13;
const SCARVES = 3;
const SCARF_HEIGHT = -6;
const TRAFFIC_VIEW = 70;
/** Slower than this, a driver has seen them. */
const CREEPING = 14;
/** Seconds a driver has to wait for people before the next ones at the kerb let him go. */
const COURTESY = 5;

interface Footstep extends Point { facing: FacingDir }

/** Whether somebody with feet here would be standing in a vehicle. */
function covers(v: Vehicle, { x, y }: Point): boolean {
  const [dx, dy] = [x - v.x, y - v.y];
  if (Math.abs(dx) > 70 || Math.abs(dy) > 70) return false;
  const [c, s] = [Math.cos(v.heading), Math.sin(v.heading)];
  const [long, wide] = halves(v);
  return Math.abs(dx * c + dy * s) < long + 3 && Math.abs(dy * c - dx * s) < wide + 3;
}

/** On the move, or kept waiting by people for so long that it is his turn. */
const goesFirst = (v: Vehicle): boolean => v.speed > CREEPING || (v.idle > COURTESY && heldUp(v));

/** Somebody walking along the footpaths, with family or friends. */
export class Party {
  readonly who: readonly FolkId[];
  readonly figures: Figure[];
  x: number;
  y: number;
  private readonly street: Street;
  private readonly pace: number;
  private readonly keep: number;
  private readonly brolly: number;
  private way: NodeId[] = [];
  private step = 0;
  private speed = 0;
  private walked = Math.random();
  private facing: FacingDir = 'down';
  private pause = 0;
  private waited = 0;
  private shuffling = false;
  /** Where they stand among the others at the kerb. */
  private stand: Point = { x: 0, y: 0 };
  /** Where they set out from, when that was not a corner of the footpaths. */
  private readonly start: Point;
  private readonly aside: Point = { x: 0, y: 0 };
  private trailIn = 0;
  private readonly trail: Footstep[] = [];
  /** Where each of them is, compared with the middle of their row. */
  private readonly places: Point[];

  constructor(street: Street, who: readonly FolkId[], pace: number, from: NodeId, to: NodeId, start?: Point) {
    this.street = street;
    this.who = who;
    this.pace = pace * between(0.9, 1.12);
    this.keep = between(-3, 3);
    this.brolly = Math.random() < 0.75 ? Math.floor(between(0, 5)) : -1;
    this.figures = street.wardrobe.take(who.length);
    this.places = who.map(() => ({ x: 0, y: 0 }));
    this.start = start ?? NODES[from];
    ({ x: this.x, y: this.y } = this.start);
    this.head(from, to);
    if (start) this.step = 0;
  }

  private head(from: NodeId, to: NodeId): void {
    this.way = route(from, to);
    this.step = 1;
  }

  /** Where they have got to, to be asked where next. */
  get arrived(): NodeId | null {
    return this.step >= this.way.length && this.pause <= 0 ? this.way.at(-1)! : null;
  }

  goOn(to: NodeId): void {
    this.head(this.way.at(-1)!, to);
  }

  rest(seconds: number): void {
    this.pause = seconds;
  }

  update(dt: number): void {
    this.pause -= dt;
    const goal = this.pause > 0 || this.step >= this.way.length ? null : this.goal();
    const wanted = goal && !this.blocked(goal, dt) ? this.pace * this.hurry() : 0;
    this.speed += (wanted - this.speed) * Math.min(1, dt * 5);
    if (goal) this.walk(goal, dt);
    else this.giveWay(0, 1, dt);
    this.leaveTrail(dt);
    this.fallIn(dt);
    this.draw();
  }

  private hurry(): number {
    const { rain } = this.street.sky;
    return rain > 0.1 ? this.brolly >= 0 ? 1.25 : 1.9 : 1;
  }

  /** The last corner they passed. */
  private get last(): Point {
    return this.step ? NODES[this.way[this.step - 1]] : this.start;
  }

  /** The next corner, a little to their own side of the path. */
  private goal(): Point {
    const [from, to] = [this.last, NODES[this.way[this.step]]];
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    return { x: to.x - (to.y - from.y) / length * this.keep, y: to.y + (to.x - from.x) / length * this.keep * 0.6 };
  }

  private walk(goal: Point, dt: number): void {
    const [dx, dy] = [goal.x - this.x, goal.y - this.y];
    const far = Math.hypot(dx, dy);
    if (far < ARRIVED) {
      this.step++;
      this.waited = 0;
      return;
    }
    const stride = Math.min(far, this.speed * dt);
    this.x += dx / far * stride;
    this.y += dy / far * stride;
    this.walked += stride / 26;
    if (this.speed > 3) this.facing = directionOf(dx, dy * 1.2);
    this.giveWay(dx / far, dy / far, dt);
  }

  /** Steps around the player instead of through him, leaps out of the way of his scooter, and finds room at the kerb. */
  private giveWay(dx: number, dy: number, dt: number): void {
    const { world } = this.street;
    const leap = inHisWay(world, this);
    const near = leap || this.street.toPlayer(this) < PERSONAL_SPACE * 1.7;
    const side = (world.player.x - this.x) * -dy + (world.player.y - this.y) * dx > 0 ? -1 : 1;
    const far = near ? side * (leap ? 24 : 12) : 0;
    const waiting = !near && this.waited > 0 && this.speed < 3 && this.atKerb;
    const goal = waiting ? this.stand : { x: -dy * far, y: dx * far * 0.7 };
    const quick = Math.min(1, dt * (leap ? 13 : near ? 6 : 2.6));
    this.shuffling = waiting && Math.hypot(goal.x - this.aside.x, goal.y - this.aside.y) > 2;
    if (this.shuffling) this.walked += dt * 0.8;
    this.aside.x += (goal.x - this.aside.x) * quick;
    this.aside.y += (goal.y - this.aside.y) * quick;
  }

  /** Waits at the kerb for a gap, and in front of a bumper. After a while they go anyway, as everybody does. */
  private blocked(goal: Point, dt: number): boolean {
    if (!this.crossing) return false;
    const { atKerb } = this;
    const bumper = this.facingMetal(goal);
    const patience = bumper ? heldUp(bumper) ? PATIENCE.nod : PATIENCE.bumper : atKerb && !this.roadClear(goal) ? PATIENCE.gap : 0;
    if (!patience) return false;
    if (!this.waited && atKerb) this.stand = this.findRoom(goal);
    this.waited += dt;
    return this.waited < patience;
  }

  private get crossing(): boolean {
    return this.step > 0 && this.step < this.way.length && isZebra(this.way[this.step - 1], this.way[this.step]);
  }

  private get atKerb(): boolean {
    return Math.hypot(this.x - this.last.x, this.y - this.last.y) < KERB;
  }

  /** A free bit of footpath behind the corner, so that nobody stands inside anybody. */
  private findRoom({ x, y }: Point): Point {
    const far = Math.hypot(x - this.x, y - this.y) || 1;
    const [dx, dy] = [(x - this.x) / far, (y - this.y) / far];
    for (let i = 0; i < 6; i++) {
      const [back, side] = [between(0, QUEUE.back), between(-QUEUE.side, QUEUE.side)];
      const spot = { x: -dx * back - dy * side, y: -dy * back + dx * side };
      if (open({ x: this.x + spot.x, y: this.y + spot.y }, 4)) return spot;
    }
    return { x: 0, y: 0 };
  }

  /** The car that the next step would be into the side of. */
  private facingMetal({ x, y }: Point): Vehicle | undefined {
    const far = Math.hypot(x - this.x, y - this.y) || 1;
    const ahead = { x: this.x + (x - this.x) / far * NEXT_STEP, y: this.y + (y - this.y) / far * NEXT_STEP };
    return this.street.world.traffic.vehicles.find(v => covers(v, ahead) && !covers(v, this));
  }

  private roadClear(goal: Point): boolean {
    const [x, y] = [(this.x + goal.x) / 2, (this.y + goal.y) / 2];
    return !this.street.world.traffic.vehicles.some(v => goesFirst(v) && Math.abs(v.x - x) < TRAFFIC_VIEW && Math.abs(v.y - y) < TRAFFIC_VIEW);
  }

  private leaveTrail(dt: number): void {
    if (this.figures.length < 3 || this.speed < 2) return;
    this.trailIn -= dt;
    if (this.trailIn > 0) return;
    this.trailIn = TRAIL_STEP;
    this.trail.unshift({ x: this.x + this.aside.x, y: this.y + this.aside.y, facing: this.facing });
    this.trail.length = Math.min(this.trail.length, Math.ceil(this.who.length / 2 * BEHIND * 30 / this.pace / TRAIL_STEP) + 1);
  }

  /** Beside each other across the path, whichever way it runs. The odd one out walks in the middle. */
  private fallIn(dt: number): void {
    const sideways = this.facing === 'left' || this.facing === 'right';
    const ahead = this.facing === 'left' ? -1 : 1;
    for (const [i, place] of this.places.entries()) {
      const partner = this.who.length > (i ^ 1);
      const side = partner ? i % 2 ? 1 : -1 : 0;
      const [x, y] = sideways ? [-side * ahead * ABREAST.lag / 2, side * ABREAST.y] : [side * ABREAST.x, 0];
      place.x += (x - place.x) * Math.min(1, dt * 5);
      place.y += (y - place.y) * Math.min(1, dt * 5);
    }
  }

  private draw(): void {
    const moving = this.speed > 3 || this.shuffling;
    for (const [i, figure] of this.figures.entries()) {
      const { x, y, facing } = this.row(i >> 1);
      const first = personFrame(facing, 0);
      const frame = moving ? stride(this.walked + i * 0.13, first, 4.6) : first;
      const place = this.places[i];
      figure.show({ frame: `${this.who[i]}:${frame}`, x: Math.round(x + place.x), y: Math.round((y + place.y) * 2) / 2, carry: this.dress(i, frame) });
    }
  }

  /** Everybody after the first two walks in their footsteps. */
  private row(n: number): Footstep {
    const lag = Math.floor(n * BEHIND * 30 / this.pace / TRAIL_STEP);
    const here = { x: this.x + this.aside.x, y: this.y + this.aside.y, facing: this.facing };
    return n === 0 ? here : this.trail[Math.min(lag, this.trail.length - 1)] ?? { ...here, y: here.y - 9 };
  }

  /** An umbrella between two, or a scarf when it is cold. */
  private dress(i: number, frame: number): Carry | null {
    const { sky, cold } = this.street;
    if (sky.rain > 0.1) return this.brolly >= 0 && i % 2 === 0 ? this.umbrella(i, frame) : null;
    const view = Math.min(2, Math.floor(frame / 3));
    return cold && (this.brolly + i) % 4 > 0 ? { frame: `scarf:${(this.brolly + i) % SCARVES * 3 + view}`, dx: 0, dy: SCARF_HEIGHT } : null;
  }

  private umbrella(i: number, frame: number): Carry {
    const partner = this.places[i + 1];
    const shared = partner ? (partner.x - this.places[i].x) / 2 : 0;
    return { frame: `umbrella:${(this.brolly + i) % 5}`, dx: 1 + shared, dy: UMBRELLA_HEIGHT + (frame % 3 ? 0 : 1) };
  }
}
