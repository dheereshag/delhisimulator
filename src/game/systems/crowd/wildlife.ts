import { DEPTH_CEILING } from '../depth.ts';
import { open } from '../../city/ground.ts';
import { openAir } from '../weather/openAir.ts';
import type { Point } from '../world.ts';
import type { Figure, Stance } from './figure.ts';
import { between, pick, type Life, type Street } from './street.ts';

/** Creatures that live in one spot and are only worked out while somebody can see them. */
abstract class Residents implements Life {
  protected readonly street: Street;
  protected readonly figures: Figure[] = [];
  private readonly at: Point;
  private readonly count: number;
  private readonly margin: number;

  constructor(street: Street, at: Point, count: number, margin = 80) {
    this.street = street;
    [this.at, this.count, this.margin] = [at, count, margin];
  }

  protected get out(): boolean {
    return true;
  }

  update(dt: number): void {
    const seen = this.out && this.street.inView(this.at, this.margin);
    if (!seen) {
      if (this.figures.length) this.street.wardrobe.give(this.figures);
      return;
    }
    if (!this.figures.length) this.figures.push(...this.street.wardrobe.take(this.count));
    for (const [i, figure] of this.figures.entries()) figure.show(this.stance(i, dt));
  }

  protected abstract stance(i: number, dt: number): Stance;
}

interface Perch extends Point { lift: number }

/** Ledges of the tomb, its plinth and the grass beside it. */
const LEDGES: readonly Perch[] = [
  { x: 1372, y: 1293, lift: 70 }, { x: 1392, y: 1293, lift: 70 }, { x: 1452, y: 1293, lift: 70 }, { x: 1470, y: 1293, lift: 70 },
  { x: 1366, y: 1293, lift: 15 }, { x: 1476, y: 1293, lift: 15 }, { x: 1364, y: 1310, lift: 0 }, { x: 1482, y: 1312, lift: 0 }, { x: 1398, y: 1298, lift: 0 },
];
const LEAP = 0.62;

interface Monkey { from: number; to: number; at: number; left: number; doing: number }

/** Three of them have run the monument since before the department did. */
export class Monkeys extends Residents {
  private readonly monkeys: Monkey[] = [0, 3, 4].map(perch => ({ from: perch, to: perch, at: LEAP, left: between(2, 7), doing: 2 }));

  constructor(street: Street) {
    super(street, { x: 1420, y: 1250 }, 3);
  }

  protected override get out(): boolean {
    return this.street.hour > 5.5 && this.street.hour < 18.8;
  }

  protected stance(i: number, dt: number): Stance {
    const monkey = this.monkeys[i];
    const [from, to] = [LEDGES[monkey.from], LEDGES[monkey.to]];
    if (monkey.at < LEAP) {
      monkey.at += dt;
      const way = Math.min(1, monkey.at / LEAP);
      return {
        frame: `monkey:${Math.floor(way * 5) % 2}`, flip: to.x < from.x, x: from.x + (to.x - from.x) * way, y: from.y + (to.y - from.y) * way,
        lift: from.lift + (to.lift - from.lift) * way + Math.sin(way * Math.PI) * 16, depth: 1313, shade: 0,
      };
    }
    monkey.left -= dt;
    const crowded = to.lift < 20 && this.street.toPlayer(to) < 40;
    if (monkey.left <= 0 || crowded) this.move(monkey, crowded);
    const frame = monkey.doing === 2 || this.street.now * 3 % 2 < 1 ? 2 : monkey.doing;
    return { frame: `monkey:${frame}`, x: to.x, y: to.y, lift: to.lift, flip: i === 1, shade: to.lift ? 0 : 15 };
  }

  private move(monkey: Monkey, scared: boolean): void {
    monkey.left = between(2, 8);
    monkey.doing = pick([2, 3, 4]);
    if (!scared && Math.random() < 0.45) return;
    const free = LEDGES.map((_, i) => i).filter(i => this.monkeys.every(({ to }) => to !== i) && Math.abs(LEDGES[i].x - LEDGES[monkey.to].x) < 95 && (!scared || LEDGES[i].lift > 20));
    if (free.length) Object.assign(monkey, { from: monkey.to, to: pick(free), at: 0 });
  }
}

/** Round and round the lotus, with somewhere to be. */
export class Ducks extends Residents {
  constructor(street: Street) {
    super(street, { x: 1535, y: 1342 }, 3);
  }

  protected stance(i: number): Stance {
    const t = this.street.now * (0.13 + i * 0.02) + i * 2.2;
    const x = 1535 + Math.cos(t) * (32 - i * 4);
    return { frame: `duck:${(this.street.now * 0.6 + i * 0.4) % 3 < 0.5 ? 1 : 0}`, x: Math.round(x), y: Math.round(1345 + Math.sin(t) * 11), flip: Math.sin(t) > 0, shade: 0 };
  }
}

const TRUNKS: readonly Point[] = [{ x: 1588, y: 1254 }, { x: 1532, y: 1232 }, { x: 1182, y: 1372 }, { x: 618, y: 966 }, { x: 784, y: 1302 }];

/** Down for a crumb, up at the first footstep. */
export class Squirrel extends Residents {
  private readonly trunk: Point;
  private courage = 0;
  private spot = 14;

  static everywhere(street: Street): Squirrel[] {
    return TRUNKS.map(trunk => new Squirrel(street, trunk));
  }

  constructor(street: Street, trunk: Point) {
    super(street, trunk, 1, 20);
    this.trunk = trunk;
  }

  protected override get out(): boolean {
    return this.street.hour > 6 && this.street.hour < 18.5;
  }

  /** `courage` runs from 0, safe in the leaves, to 1, on the grass. */
  protected stance(_: number, dt: number): Stance {
    const safe = this.street.toPlayer(this.trunk) < 48;
    const before = this.courage;
    this.courage = Math.max(0, Math.min(1, this.courage + (safe ? -2.6 : 0.16) * dt));
    if (before === 0 && this.courage > 0) this.spot = between(12, 22) * (Math.random() < 0.5 ? -1 : 1);
    const climb = Math.max(0, 1 - this.courage * 2.4);
    const along = Math.max(0, (this.courage - 0.42) / 0.58);
    const running = this.courage > 0 && this.courage < 1;
    return {
      frame: `squirrel:${running ? Math.floor(this.street.now * 12) % 2 : 2}`, x: Math.round(this.trunk.x + this.spot * along), y: this.trunk.y + 2,
      lift: Math.round(climb * 30), flip: (this.spot < 0) !== safe, shade: climb ? 0 : 10, alpha: climb > 0.95 ? 0 : 1,
    };
  }
}

/** Walks about like the owner. Opens the fan for rain, and for nobody else. */
export class Peacock extends Residents {
  private x = 1562;
  private y = 1308;
  private goal: Point = { x: 1562, y: 1308 };
  private right = false;

  constructor(street: Street) {
    super(street, { x: 1562, y: 1308 }, 1);
  }

  protected override get out(): boolean {
    const { hour, sky } = this.street;
    return hour > 5 && hour < 18.6 && (hour < 7.5 || sky.rain > 0.05 || sky.overcast > 0.55);
  }

  protected stance(_: number, dt: number): Stance {
    const { sky, now } = this.street;
    const dancing = sky.rain > 0.05 || sky.overcast > 0.8;
    const [dx, dy] = [this.goal.x - this.x, this.goal.y - this.y];
    const far = Math.hypot(dx, dy);
    if (far > 1 && !dancing) {
      this.x += dx / far * 9 * dt;
      this.y += dy / far * 9 * dt;
      this.right = dx > 0;
    } else if (Math.random() < dt * 0.2) {
      const next = { x: between(1510, 1590), y: between(1290, 1314) };
      if (open(next, 12)) this.goal = next;
    }
    const frame = dancing ? 2 + Math.floor(now * 7) % 2 : far > 1 ? Math.floor(now * 3) % 2 : 0;
    return { frame: `peacock:${frame}`, x: Math.round(this.x), y: Math.round(this.y), flip: dancing ? Math.floor(now / 3) % 2 > 0 : !this.right, shade: 24 };
  }
}

/** Crowns of the trees around the garden. */
const CROWNS: readonly Point[] = [{ x: 1200, y: 1164 }, { x: 1588, y: 1202 }, { x: 1532, y: 1186 }, { x: 1182, y: 1318 }, { x: 1420, y: 1168 }];

/** A green argument that moves from tree to tree. */
export class Parakeets extends Residents {
  private tree = 0;
  private last = 0;
  private since = 99;
  private nextIn = 6;

  constructor(street: Street) {
    super(street, { x: 1400, y: 1230 }, 7, 160);
  }

  protected override get out(): boolean {
    return this.street.hour > 5.5 && this.street.hour < 18.9 && this.street.sky.rain < 0.4;
  }

  override update(dt: number): void {
    this.since += dt;
    this.nextIn -= dt;
    if (this.nextIn < 0) {
      this.nextIn = between(9, 22);
      this.since = 0;
      this.last = this.tree;
      this.tree = pick(CROWNS.map((_, i) => i).filter(i => i !== this.last));
    }
    super.update(dt);
  }

  protected stance(i: number): Stance {
    const [from, to] = [CROWNS[this.last], CROWNS[this.tree]];
    const way = Math.max(0, Math.min(1, (this.since - i * 0.13) / 3.1));
    const ease = way * way * (3 - 2 * way);
    const swirl = Math.sin(way * Math.PI);
    const [ox, oy] = [Math.sin(i * 2.4) * 17, Math.cos(i * 3.7) * 9];
    const x = from.x + (to.x - from.x) * ease + ox + Math.sin(this.since * 3 + i) * 14 * swirl;
    const y = from.y + (to.y - from.y) * ease + oy - 46 * swirl + Math.cos(this.since * 4 + i * 2) * 9 * swirl;
    const flying = way > 0 && way < 1;
    const frame = flying ? 2 + Math.floor(this.street.now * 13 + i) % 2 : (this.street.now + i * 1.3) % 5 < 0.5 ? 1 : 0;
    return { frame: `parakeet:${frame}`, x: Math.round(x), y: Math.round(y), flip: flying ? to.x < from.x : i % 2 > 0, shade: 0, depth: DEPTH_CEILING + 8 };
  }
}

const THERMALS: ReadonlyArray<Point & { r: number }> = [{ x: 640, y: 1290, r: 96 }, { x: 1470, y: 1500, r: 120 }, { x: 560, y: 1500, r: 84 }, { x: 1300, y: 1830, r: 110 }, { x: 460, y: 780, r: 90 }];

/** Black kites, circling on the heat of nine million kitchens. */
export class Raptor extends Residents {
  private readonly centre: Point & { r: number };

  static everywhere(street: Street): Raptor[] {
    return THERMALS.map(centre => new Raptor(street, centre));
  }

  constructor(street: Street, centre: Point & { r: number }) {
    super(street, centre, 1, 170);
    this.centre = centre;
  }

  protected override get out(): boolean {
    const { hour, sky } = this.street;
    return hour > 8 && hour < 17.6 && sky.rain < 0.05 && sky.fog < 0.4;
  }

  protected stance(): Stance {
    const { x, y, r } = this.centre;
    const t = this.street.now * 0.36 + x;
    const at = { x: Math.round(x + Math.cos(t) * r), y: Math.round(y + Math.sin(t) * r * 0.5) };
    return {
      frame: `raptor:${(this.street.now + x) % 7 < 1 ? Math.floor(this.street.now * 5) % 2 : 0}`, x: at.x, y: at.y + 120,
      lift: 120, shade: openAir(at.x, at.y + 120) ? 12 : 0, alpha: Number(openAir(at.x, at.y)), depth: DEPTH_CEILING + 12,
    };
  }
}
