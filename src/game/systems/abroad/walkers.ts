import { walkersOf } from '../../art/abroad/people.ts';
import { stride } from '../../city/acts.ts';
import { CONTENT } from '../../life/abroad.ts';
import type { Land } from '../../life/abroad/places.ts';
import { snowing } from '../../life/abroad/sky.ts';
import type { Rect } from '../../map.ts';
import type { Figure } from '../crowd/figure.ts';
import { between, pick } from '../crowd/street.ts';
import type { Point } from '../world.ts';
import { giveBack, show, type Living, type Surroundings } from '../trips/life.ts';
import { blocked, wayRound } from './around.ts';

const OUT = 34;
const ROOM = 16;
/** Pixels a second sideways, round whatever stands in the way. */
const SIDESTEP = 38;
/** How full the pavement is through the day, by hour. */
const CURVE = [0.25, 0.14, 0.06, 0.04, 0.06, 0.18, 0.4, 0.75, 1, 0.8, 0.75, 0.85, 1, 0.95, 0.8, 0.8, 0.9, 1, 1, 0.95, 0.85, 0.7, 0.55, 0.4];

interface Walker { look: string; figure: Figure; x: number; y: number; way: 1 | -1; pace: number; step: number; rest: number; clothes: number }

/** What somebody holds over himself, or wears round his neck. */
export function outfit({ clothes }: { clothes: number }, frame: number, wet: boolean, cold: boolean): { frame: string; dx: number; dy: number } | null {
  if (wet) return clothes % 7 ? { frame: `umbrella:${clothes % 5}`, dx: 1, dy: -13 } : null;
  const view = frame < 3 ? 0 : frame < 6 ? 1 : 2;
  return cold && clothes % 3 ? { frame: `scarf:${clothes % 3 * 3 + view}`, dx: 0, dy: -6 } : null;
}
export const umbrellasUp = ({ street }: Surroundings, land: Land): boolean => {
  const { day, minuteOfDay } = street.world.state;
  return street.sky.rain > 0.08 || snowing(land, day, minuteOfDay) > 0.35;
};

/** Everybody who only wants to get to the other end. */
export class Walkers implements Living {
  private readonly all: Walker[] = [];
  private readonly looks: readonly string[];
  private readonly wide: number;
  /** What stands in the way. The two ends of the picture do not. */
  private readonly solid: readonly Rect[];
  private nextIn = 0;
  private begun = false;

  constructor(private readonly air: Surroundings, private readonly land: Land, wide: number, solid: readonly Rect[]) {
    this.looks = walkersOf(land);
    this.wide = wide;
    this.solid = solid.filter(([x, , w]) => x >= 0 && x + w <= wide);
  }

  update(dt: number): void {
    const { street } = this.air;
    const wet = umbrellasUp(this.air, this.land);
    const wanted = Math.round(CONTENT[this.land].busy * CURVE[Math.floor(street.hour) % 24] * (wet ? 0.75 : 1));
    this.nextIn -= dt;
    while (this.all.length < wanted && (!this.begun || this.nextIn <= 0)) this.invite();
    this.begun = true;
    for (const walker of [...this.all]) this.walk(walker, dt, wet, this.all.length > wanted + 3);
  }

  private invite(): void {
    this.nextIn = between(0.3, 1.2);
    const way = Math.random() < 0.5 ? 1 : -1;
    const at = this.place(way);
    this.all.push({
      look: pick(this.looks), figure: this.air.street.wardrobe.take(1)[0], way, pace: between(19, 34), step: Math.random() * 9, rest: 0, clothes: Math.floor(Math.random() * 60), ...at,
    });
  }

  /** At one end of the picture, or, when the curtain rises, anywhere on dry land. */
  private place(way: 1 | -1): Point {
    const [from, to] = pick(CONTENT[this.land].lanes);
    if (this.begun) return { x: way > 0 ? -OUT : this.wide + OUT, y: between(from, to) };
    let at: Point;
    do at = { x: between(0, this.wide), y: between(from, to) };
    while (blocked(this.solid, at.x, at.y));
    return at;
  }

  private walk(walker: Walker, dt: number, wet: boolean, spare: boolean): void {
    const { air: { street, origin }, land } = this;
    if (walker.rest > 0) walker.rest -= dt;
    else this.step(walker, dt, wet);
    const hidden = !street.inView({ x: origin.x + walker.x, y: origin.y + walker.y }, 50);
    if (walker.x < -OUT || walker.x > this.wide + OUT || (spare && hidden)) return this.dismiss(walker);
    const frame = walker.rest > 0 ? (walker.clothes % 3 ? 3 : 0) : stride(walker.step, walker.way > 0 ? 9 : 6, walker.pace / 5.5);
    show(this.air, walker.figure, 'abroad-' + land, { frame: `${walker.look}:${frame}`, x: walker.x, y: walker.y, carry: outfit(walker, frame, wet, street.cold) });
  }

  private step(walker: Walker, dt: number, wet: boolean): void {
    const { street: { world: { player } }, origin } = this.air;
    walker.step += dt;
    walker.x += walker.way * walker.pace * (wet ? 1.25 : 1) * dt;
    if (!wet && Math.random() < dt * 0.025) walker.rest = between(1.5, 5);
    const [dx, dy] = [player.x - origin.x - walker.x, player.y - origin.y - walker.y];
    if (dx * walker.way > 0 && Math.abs(dx) < ROOM * 2 && Math.abs(dy) < ROOM) walker.y += (dy > 0 ? -1 : 1) * dt * 26;
    this.goRound(walker, dt);
  }

  private goRound(walker: Walker, dt: number): void {
    const round = wayRound(this.solid, walker.x, walker.y, walker.way);
    if (round === 'shut') walker.way = walker.way > 0 ? -1 : 1;
    else if (round !== null) walker.y += Math.sign(round - walker.y) * Math.min(Math.abs(round - walker.y), SIDESTEP * dt);
  }

  private dismiss(walker: Walker): void {
    giveBack(this.air, [walker.figure]);
    this.all.splice(this.all.indexOf(walker), 1);
  }

  leave(): void {
    giveBack(this.air, this.all.splice(0).map(({ figure }) => figure));
  }
}
