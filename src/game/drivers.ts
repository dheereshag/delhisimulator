import { DEPTH } from './art/voxel.ts';
import { SPEED, WHEELS_KMH } from './config.ts';
import { LANE, roads, type Lane, type Spot } from './roadNetwork.ts';
import { BREAKERS, ROAD } from './surface.ts';
import type { Point } from './systems/world.ts';
import { stopDistance, type Signal } from './traffic.ts';
import { inPicture } from './view.ts';

interface Kind {
  length: number;
  width: number;
  /** Slowest and fastest on an empty road, in km/h. */
  speed: readonly [number, number];
  pull: number;
  /** How many of them there are, by day and after ten at night. */
  share: readonly [day: number, night: number];
  paints: number;
  /** Seconds behind something slow before he goes round it. Infinity for those who never do. */
  patience: number;
}

export const KINDS = {
  car: { length: 50, width: 21, speed: SPEED.car, pull: 105, share: [8, 8], paints: 5, patience: 1.1 },
  auto: { length: 35, width: 17, speed: SPEED.auto, pull: 100, share: [7, 4], paints: 2, patience: 0.6 },
  motorbike: { length: 28, width: 9, speed: [26, 38], pull: 145, share: [5, 3], paints: 2, patience: 0.3 },
  bus: { length: 98, width: 29, speed: [18, 25], pull: 52, share: [1.4, 0.3], paints: 2, patience: 2.5 },
  truck: { length: 84, width: 29, speed: [16, 22], pull: 46, share: [0.9, 4], paints: 2, patience: 3 },
  rickshaw: { length: 35, width: 15, speed: [13, 17], pull: 72, share: [3, 0], paints: 2, patience: 1.5 },
  bicycle: { length: 26, width: 9, speed: [10, 14], pull: 60, share: [1.6, 0.4], paints: 1, patience: Infinity },
  cart: { length: 42, width: 15, speed: [4, 5], pull: 40, share: [0.8, 0], paints: 1, patience: Infinity },
} as const satisfies Record<string, Kind>;

export type KindId = keyof typeof KINDS;

/** Something on foot, parked or grazing that a driver would rather not hit. */
export interface Obstacle extends Point { width: number; vx?: number; vy?: number }

export interface Vehicle extends Spot {
  id: number;
  kind: KindId;
  paint: number;
  lane: Lane;
  /** How far along the lane its middle is, and how far right of the lane's middle. */
  s: number;
  side: number;
  /** Where in the lane this driver likes to be. */
  home: number;
  /** Set while going round something. */
  passing: number | null;
  /** The way he takes at the next junction. */
  way: Lane | null;
  /** The way across a junction that is kept clear for him until his tail is out of it. */
  claimed: Lane | null;
  cruise: number;
  speed: number;
  braking: boolean;
  /** Seconds spent behind something slower than he likes, and seconds spent not moving at all. */
  stuck: number;
  idle: number;
  behind: Vehicle | Obstacle | null;
  /** Seconds he keeps to the kerb because somebody asked nicely. */
  yielding: number;
  /** Waiting for a light or for his turn, so not worth overtaking. */
  queueing: boolean;
  /** Seconds before he drives on after being hit. */
  stunned: number;
  hornIn: number;
}

/** What the drivers can see. */
export interface Sight {
  minute: number;
  /** The player. Traffic only exists around him. */
  focus: Point;
  /** What the camera shows. Nothing may appear or vanish in there. */
  view: { x: number; y: number; width: number; height: number };
  signals: readonly Signal[];
  obstacles: readonly Obstacle[];
}

const PLANNED_BRAKING = 220;
const HARD_BRAKING = 900;
const GAP = 7;
/** Added on roads towards the top of the screen, where whoever is in front hides the nose of the one behind. */
const ROOF = 9;
const TURN_SPEED = 88;
const BUMP_SPEED = 58;
/** Ways across a junction have parted after this distance. */
const PARTING = 48;
/** Overtaking further out than this would put him in the opposite gutter. */
const WIDEST = 32;
/** Share of their widths that two vehicles need free, until one has stood nose to nose for too long to care about paint. */
const SQUEEZE = 0.92;
const FED_UP = 4;
const FAR = 520;
export const BUBBLE = 900;
const SIGHT = 280;

/** Vehicles around the player and share of the open-road speed, by hour. */
const HOURS: ReadonlyArray<readonly [hour: number, count: number, flow: number]> = [
  [0, 11, 0.95], [5, 12, 0.95], [7, 30, 0.78], [8.5, 58, 0.52], [9.5, 58, 0.52], [11, 40, 0.72], [16.5, 42, 0.7], [17.75, 62, 0.5],
  [19, 60, 0.52], [20.5, 40, 0.72], [22, 20, 0.86], [24, 11, 0.95],
];

/** How many vehicles share his part of town, and how freely they move. */
export function rush(minute: number): { count: number; flow: number } {
  const hour = minute / 60;
  const i = Math.max(1, HOURS.findIndex(([from]) => from >= hour));
  const [[h0, n0, f0], [h1, n1, f1]] = [HOURS[i - 1], HOURS[i]];
  const share = (hour - h0) / (h1 - h0);
  return { count: Math.round(n0 + (n1 - n0) * share), flow: f0 + (f1 - f0) * share };
}

/** Half of its length and width as they lie on the map, which is squashed towards the top. */
export function halves({ kind, heading }: Pick<Vehicle, 'kind' | 'heading'>): [along: number, across: number] {
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  const { length, width } = KINDS[kind];
  // One step along the heading on the screen is this many on the ground.
  const step = Math.hypot(c, s / DEPTH);
  return [length / 2 / step, width / 2 * (s * s / DEPTH + c * c * DEPTH) / step];
}

const ROAD_LENGTH = roads.lanes.reduce((sum, { length }) => sum + length, 0);

/** Where breakers cross each lane. */
const humps = new Map<Lane, number[]>(roads.lanes.map(lane => [lane, humpsOn(lane)]));

function humpsOn(lane: Lane): number[] {
  const found: number[] = [];
  for (const breaker of BREAKERS) {
    let [best, from] = [0, 46];
    for (let s = 0; s <= lane.length; s += 4) {
      const { x, y } = lane.at(s);
      const distance = Math.hypot(x - breaker.x, y - breaker.y);
      if (distance < from) [best, from] = [s, distance];
    }
    if (from < 46) found.push(best);
  }
  return found;
}

const isVehicle = (thing: Vehicle | Obstacle | null): thing is Vehicle => thing !== null && 'kind' in thing;
/** Kept waiting by somebody on foot, or by something in the road. */
export const heldUp = ({ behind }: Vehicle): boolean => behind !== null && !isVehicle(behind);
/** Fastest he may go now and still be down to `speed` after `distance`. */
const slowingTo = (speed: number, distance: number): number => Math.sqrt(speed ** 2 + 2 * PLANNED_BRAKING * Math.max(0, distance));

/** Everything on wheels near the player. Knows nothing about pictures or sound. */
export class Fleet {
  readonly vehicles: Vehicle[] = [];
  /** Drivers who used the horn during the last update. */
  readonly honks: Vehicle[] = [];
  private readonly roll: () => number;
  private readonly byLane = new Map<Lane, Vehicle[]>();
  private next = 1;
  private frame = 0;
  private flow = 1;

  constructor(roll: () => number = Math.random) {
    this.roll = roll;
  }

  /** Fills the roads at once, in view or not. */
  fill(sight: Sight): void {
    const { count } = rush(sight.minute);
    for (let i = 0; i < count * 6 && this.vehicles.length < count; i++) this.arrive({ ...sight, view: { x: 0, y: 0, width: 0, height: 0 } });
  }

  update(dt: number, sight: Sight): void {
    const { count, flow } = rush(sight.minute);
    this.flow = flow;
    this.frame++;
    this.honks.length = 0;
    this.sortLanes();
    for (const v of [...this.vehicles]) {
      const far = Math.hypot(v.x - sight.focus.x, v.y - sight.focus.y);
      if (far > BUBBLE + 120) this.remove(v);
      else if (far < FAR || inPicture(sight.view, v, 60)) this.drive(v, dt, sight);
      else if ((this.frame + v.id) % 4 === 0) this.drive(v, dt * 4, { ...sight, obstacles: [] });
    }
    if (this.vehicles.length < count) this.arrive(sight);
    else if (this.vehicles.length > count + 3) this.leave(sight);
  }

  private sortLanes(): void {
    this.byLane.clear();
    for (const v of this.vehicles) {
      const lane = this.byLane.get(v.lane);
      if (lane) lane.push(v);
      else this.byLane.set(v.lane, [v]);
    }
    for (const lane of this.byLane.values()) lane.sort((a, b) => a.s - b.s);
  }

  private on(lane: Lane): readonly Vehicle[] {
    return this.byLane.get(lane) ?? [];
  }

  /** Those on a lane, and those who have not yet turned off it on another way across the junction. */
  private sharing(lane: Lane): readonly Vehicle[] {
    return lane.siblings ? lane.siblings.flatMap(way => way === lane ? this.on(way) : this.on(way).filter(o => o.s < PARTING)) : this.on(lane);
  }

  remove(v: Vehicle): void {
    this.vehicles.splice(this.vehicles.indexOf(v), 1);
  }

  /** A horn from behind. Some move over and some honk back. */
  makeWay(from: Point, heading: number): void {
    for (const v of this.vehicles) {
      const [dx, dy] = [v.x - from.x, v.y - from.y];
      const ahead = dx * Math.cos(heading) + dy * Math.sin(heading);
      if (ahead < 0 || ahead > 190 || Math.abs(dy * Math.cos(heading) - dx * Math.sin(heading)) > 26 || v.queueing) continue;
      if (this.roll() < 0.75) v.yielding = 2.5;
      else v.hornIn = Math.min(v.hornIn, -1);
    }
  }

  // --- Coming and going ---

  private pickKind(minute: number): KindId {
    const column = minute >= 22 * 60 || minute < 5 * 60 ? 1 : 0;
    const kinds = Object.entries(KINDS) as [KindId, Kind][];
    let left = this.roll() * kinds.reduce((sum, [, { share }]) => sum + share[column], 0);
    return kinds.find(([, { share }]) => (left -= share[column]) < 0)?.[0] ?? 'car';
  }

  /** Tries one random place out of sight. */
  private arrive({ minute, focus, view }: Sight): void {
    const [lane, s] = this.somewhere();
    const { x, y } = lane.at(s);
    if (Math.hypot(x - focus.x, y - focus.y) > BUBBLE) return;
    if (x > view.x - 90 && x < view.x + view.width + 90 && y > view.y - 70 && y < view.y + view.height + 70) return;
    const kind = this.pickKind(minute);
    if (this.vehicles.some(o => Math.hypot(o.x - x, o.y - y) < (KINDS[o.kind].length + KINDS[kind].length) / 2 + 40)) return;
    this.vehicles.push(this.create(kind, lane, s));
  }

  /** Every metre of road is as likely as the next. */
  private somewhere(): [lane: Lane, s: number] {
    let left = this.roll() * ROAD_LENGTH;
    const lane = roads.lanes.find(({ length }) => (left -= length) < 0)!;
    return [lane, left + lane.length];
  }

  create(kind: KindId, lane: Lane, s: number): Vehicle {
    const { speed: [slow, fast], paints, length, width } = KINDS[kind];
    const home = length > 60 || kind === 'car' ? 0 : -(1 - this.roll() ** 2) * (LANE - 4 - width / 2) * 0.7;
    const cruise = (slow + (fast - slow) * this.roll()) * WHEELS_KMH;
    return {
      ...lane.at(s), id: this.next++, kind, paint: Math.floor(this.roll() * paints), lane, s, side: home, home, passing: null,
      way: this.chooseWay(kind, lane), claimed: null, cruise, speed: cruise * 0.5, braking: false, stuck: 0, idle: 0, behind: null,
      yielding: 0, queueing: false, stunned: 0, hornIn: 2 + this.roll() * 10,
    };
  }

  private leave({ focus, view }: Sight): void {
    const idle = this.vehicles.find(v => Math.hypot(v.x - focus.x, v.y - focus.y) > FAR + 80 && !inPicture(view, v, 90));
    if (idle) this.remove(idle);
  }

  /** Mostly straight on. Long vehicles avoid stretches they would not fit on. */
  private chooseWay(kind: KindId, lane: Lane): Lane | null {
    const ways = lane.exits.filter(way => way.exits[0].length > KINDS[kind].length + 60 || lane.exits.length === 1);
    const weight = (way: Lane): number => Math.abs(way.bend * way.length) < 0.6 ? 3 : 1.2;
    let left = this.roll() * ways.reduce((sum, way) => sum + weight(way), 0);
    return ways.find(way => (left -= weight(way)) < 0) ?? ways[0] ?? null;
  }

  // --- Driving ---

  private drive(v: Vehicle, dt: number, sight: Sight): void {
    v.hornIn -= dt;
    if ((v.stunned -= dt) > 0) {
      v.speed = 0;
      v.braking = true;
      return;
    }
    const limit = Math.min(v.cruise * this.flow, this.traffic(v, sight), this.corner(v), this.hump(v), this.stops(v, sight));
    const { pull } = KINDS[v.kind];
    v.braking = limit < v.speed - 1 || limit < 4;
    v.speed = limit < v.speed ? Math.max(limit, v.speed - HARD_BRAKING * dt) : Math.min(limit, v.speed + pull * dt);
    v.idle = v.speed < 3 ? v.idle + dt : Math.max(0, v.idle - dt * 3);
    // Somebody boxed him in before he got there, so others may go first.
    if (v.speed < 3 && !v.lane.crossing && v.claimed === v.way && (inLine(v) || heldUp(v))) v.claimed = null;
    this.goRound(v, dt, sight);
    this.advance(v, dt);
    this.useHorn(v, dt);
  }

  /** Slower through a junction than towards it. */
  private corner(v: Vehicle): number {
    const [half] = halves(v);
    if (v.lane.crossing) return TURN_SPEED;
    return v.way ? slowingTo(TURN_SPEED, v.lane.length - v.s - half) : Infinity;
  }

  private hump(v: Vehicle): number {
    const [half] = halves(v);
    let limit = Infinity;
    for (const at of humps.get(v.lane) ?? []) {
      if (at > v.s - half - 4) limit = Math.min(limit, slowingTo(BUMP_SPEED, at - v.s - half - 4));
    }
    return limit;
  }

  /** Red lights on the market road, and junctions that somebody else is using. */
  private stops(v: Vehicle, { signals }: Sight): number {
    v.queueing = isVehicle(v.behind) && v.behind.queueing && v.speed < 30;
    if (v.lane.crossing) return Infinity;
    const [half] = halves(v);
    let room = Infinity;
    if (v.lane.id.startsWith('market')) {
      const direction = Math.sign(Math.cos(v.heading));
      room = stopDistance(signals, v.x + direction * half, direction, v.speed) - 4;
    }
    const left = v.lane.length - v.s - half;
    if (v.way && v.claimed !== v.way && left < 40 + v.speed ** 2 / (2 * PLANNED_BRAKING) && !this.claim(v)) room = Math.min(room, left - 2);
    if (room < 60) v.queueing = true;
    return slowingTo(0, room);
  }

  /** Takes the junction if nobody in it is in the way, there is space on the far side and nobody who could go has waited longer. */
  private claim(v: Vehicle): boolean {
    const crosses = (way: Lane | null): boolean => way !== null && v.way!.conflicts!.includes(way);
    if (inLine(v) || !this.fits(v) || this.vehicles.some(o => o !== v && crosses(o.claimed))) return false;
    if (this.vehicles.some(o => o.idle > Math.max(5, v.idle + 1) && !o.claimed && crosses(o.way) && !inLine(o) && !heldUp(o) && this.fits(o))) return false;
    v.claimed = v.way;
    return true;
  }

  /** Whether the road he wants has space for him, after everybody else who is on the way there. */
  private fits(v: Vehicle): boolean {
    const exit = v.way!.exits[0];
    const last = this.on(exit)[0];
    let room = last ? last.s - halves(last)[0] : exit.length;
    for (const o of this.vehicles) if (o !== v && o.claimed?.exits[0] === exit && o.lane !== exit) room -= KINDS[o.kind].length + GAP;
    return room > KINDS[v.kind].length + GAP;
  }

  /** Whatever is next in his way, whoever it belongs to. */
  private traffic(v: Vehicle, sight: Sight): number {
    let limit = Infinity;
    v.behind = null;
    const keep = GAP + ROOF * Math.abs(Math.sin(v.heading));
    const meet = (thing: Vehicle | Obstacle, gap: number, speed: number): void => {
      // Closer than that already, he hangs back until the gap opens.
      const safe = slowingTo(Math.max(0, speed), gap - keep) * Math.min(1, Math.max(0, gap / keep));
      if (safe < limit) [limit, v.behind] = [safe, thing];
    };
    this.meetVehicles(v, meet);
    for (const thing of sight.obstacles) this.meetThing(v, thing, meet);
    this.meetOncoming(v, meet);
    return limit;
  }

  private meetVehicles(v: Vehicle, meet: (thing: Vehicle, gap: number, speed: number) => void): void {
    const [half, wide] = halves(v);
    let from = -v.s;
    for (let lane: Lane | null = v.lane; lane && from < SIGHT; lane = lane.crossing ? lane.exits[0] : lane === v.lane ? v.way : null) {
      for (const o of this.sharing(lane)) {
        const distance = from + o.s;
        if (o === v || distance <= 0 || distance > SIGHT) continue;
        const [oHalf, oWide] = halves(o);
        // Somebody stranded beside the queue is let back in.
        const stranded = o.passing !== null && o.idle > 1 && distance > half + oHalf;
        // So is somebody on his way back to his own side.
        const across = Math.min(Math.abs(o.side - v.side), o.passing === null ? Math.abs(o.home - v.side) : Infinity);
        if (stranded || across < (wide + oWide) * SQUEEZE) meet(o, distance - half - oHalf, o.speed);
      }
      from += lane.length;
    }
  }

  private meetThing(v: Vehicle, thing: Obstacle, meet: (thing: Obstacle, gap: number, speed: number) => void): void {
    const place = relative(v, thing);
    if (!place || place.along <= 0 || Math.abs(place.across) > place.wide * SQUEEZE) return;
    meet(thing, place.along - place.long, place.speed);
  }

  /** Nose to nose with somebody on the wrong side of the road, on either's part. */
  private meetOncoming(v: Vehicle, meet: (thing: Vehicle, gap: number, speed: number) => void): void {
    if (v.idle > FED_UP) return;
    const [half, wide] = halves(v);
    for (const { o, ahead } of this.oncoming(v)) {
      const [oHalf, oWide] = halves(o);
      if (LANE * 2 - v.side - o.side < (wide + oWide) * SQUEEZE) meet(o, ahead - half - oHalf, 0);
    }
  }

  /** Those still to come on the other side of the same road, and how far off they are. */
  private oncoming(v: Vehicle, reach = SIGHT): { o: Vehicle; ahead: number }[] {
    const { twin } = v.lane;
    if (!twin) return [];
    const place = (o: Vehicle): number => v.lane.length * (1 - o.s / twin.length) - v.s;
    return this.on(twin).map(o => ({ o, ahead: place(o) })).filter(({ ahead }) => ahead > 0 && ahead < reach);
  }

  // --- Going round things ---

  private goRound(v: Vehicle, dt: number, sight: Sight): void {
    const slow = v.behind && !v.queueing && v.speed < v.cruise * this.flow * 0.62;
    v.stuck = slow ? v.stuck + dt : Math.max(0, v.stuck - dt * 2);
    if (v.passing !== null) {
      if (this.clear(v, v.home, -16, 30, sight)) v.passing = null;
    } else if (v.stuck > KINDS[v.kind].patience) this.pullOut(v, sight);
    v.yielding -= dt;
    const goal = v.passing ?? (v.yielding > 0 || this.facing(v) ? LANE + halves(v)[1] - ROAD.half : v.home);
    const step = Math.max(26, Math.min(62, v.speed * 0.5)) * dt;
    v.side += Math.max(-step, Math.min(step, goal - v.side));
  }

  /** Somebody is coming at him over the middle of the road, so he hugs the kerb. */
  private facing(v: Vehicle): boolean {
    return this.oncoming(v).some(({ o }) => o.passing !== null && o.side > 0);
  }

  private pullOut(v: Vehicle, sight: Sight): void {
    const { behind } = v;
    if (!behind || v.lane.crossing || (isVehicle(behind) && (behind.queueing || behind.passing !== null))) return;
    const place = relative(v, behind);
    if (!place) return;
    const cruise = v.cruise * this.flow;
    const needs = (place.along + place.long + 30) * cruise / Math.max(20, cruise - place.speed);
    const side = v.side + place.across + place.wide + 3;
    if (v.lane.length - v.s < needs + 110 || side > WIDEST || this.on(v.lane).some(o => o.passing !== null)) return;
    if (this.clear(v, side, 0, needs / 2, sight) && this.landing(v, behind) && this.free(v, side, needs / cruise)) v.passing = side;
  }

  /** Space to come back in on the far side. */
  private landing(v: Vehicle, past: Vehicle | Obstacle): boolean {
    if (!isVehicle(past)) return true;
    const next = this.on(v.lane).find(o => o.s > past.s);
    return !next || next.s - past.s > halves(next)[0] + halves(past)[0] + halves(v)[0] * 2 + 30;
  }

  /** The other half of the road stays empty for as long as it takes, or whoever is in it can hug his kerb. */
  private free(v: Vehicle, side: number, seconds: number): boolean {
    const [, wide] = halves(v);
    return this.oncoming(v, Infinity).every(({ o, ahead }) => {
      const [, oWide] = halves(o);
      const hugging = LANE + oWide - ROAD.half;
      return ahead > seconds * (v.cruise + o.cruise) * this.flow + 60 || (o.passing === null && LANE * 2 - side - hugging > wide + oWide + 2);
    });
  }

  /** Nothing beside or ahead of him at that distance from the lane's middle. */
  private clear(v: Vehicle, side: number, back: number, ahead: number, { obstacles }: Sight): boolean {
    const free = (thing: Vehicle | Obstacle): boolean => {
      const place = relative(v, thing);
      if (!place || place.along < back - place.long || place.along > ahead + place.long) return true;
      return Math.abs(place.across + v.side - side) > place.wide + 1;
    };
    return obstacles.every(free) && this.vehicles.every(o => o === v || free(o));
  }

  private advance(v: Vehicle, dt: number): void {
    v.s += v.speed * dt;
    while (v.s >= v.lane.length) {
      if (!v.lane.exits.length) return this.remove(v);
      v.s -= v.lane.length;
      const arriving = !!v.lane.crossing;
      v.lane = arriving ? v.lane.exits[0] : v.way!;
      if (arriving) v.way = this.chooseWay(v.kind, v.lane);
    }
    if (v.claimed?.exits[0] === v.lane && v.s > halves(v)[0] + 6) v.claimed = null;
    const { x, y, heading } = v.lane.at(v.s);
    v.x = x - Math.sin(heading) * v.side;
    v.y = y + Math.cos(heading) * v.side;
    v.heading = heading;
  }

  /** Held up, or merely alive. */
  private useHorn(v: Vehicle, dt: number): void {
    const cross = v.behind && !isVehicle(v.behind) && v.speed < 25 ? 1.4 : v.stuck > 1.5 ? 0.35 : 0.012;
    if (v.hornIn > 0 || v.kind === 'cart' || this.roll() > cross * dt) return;
    v.hornIn = 2.5 + this.roll() * 6;
    this.honks.push(v);
  }
}

/** Whether a spot lies on the road under him, or within `margin` of it. */
export function touches(v: Pick<Vehicle, 'x' | 'y' | 'kind' | 'heading'>, x: number, y: number, margin = 0): boolean {
  const [dx, dy, cos, sin] = [x - v.x, y - v.y, Math.cos(v.heading), Math.sin(v.heading)];
  const [half, wide] = halves(v);
  return Math.abs(dx * cos + dy * sin) < half + margin && Math.abs(dy * cos - dx * sin) < wide + margin;
}

/** Somebody in front of him in the same lane has yet to be let through. */
function inLine({ behind, lane }: Vehicle): boolean {
  return isVehicle(behind) && behind.lane === lane && behind.claimed !== behind.way;
}

interface Relation { along: number; across: number; long: number; wide: number; speed: number }

/** Where something is as seen by a driver, following the bend of his lane. `long` and `wide` are where they would touch. */
export function relative(v: Vehicle, thing: Vehicle | Obstacle, reach = SIGHT): Relation | null {
  const [dx, dy] = [thing.x - v.x, thing.y - v.y];
  if (Math.abs(dx) > reach || Math.abs(dy) > reach) return null;
  const [cos, sin] = [Math.cos(v.heading), Math.sin(v.heading)];
  const along = dx * cos + dy * sin;
  const across = dy * cos - dx * sin - v.lane.bend * along ** 2 / 2;
  const [half, wide] = halves(v);
  if (isVehicle(thing)) {
    const [long, broad] = halves(thing);
    const toward = Math.cos(thing.heading - v.heading);
    return { along, across, long: half + long, wide: wide + broad, speed: thing.speed * toward };
  }
  const [c, s] = [Math.abs(cos), Math.abs(sin)];
  const [hx, hy] = [thing.width / 2, Math.max(4, thing.width / 2 * DEPTH)];
  return { along, across, long: half + hx * c + hy * s, wide: wide + hx * s + hy * c, speed: (thing.vx ?? 0) * cos + (thing.vy ?? 0) * sin };
}
