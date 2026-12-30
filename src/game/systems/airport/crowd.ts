import { doorY, HALL, place, ROOMS, SEATS } from '../../art/airport/plan.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import type { Point, World } from '../world.ts';
import { Flyer, traveller } from './people.ts';

const WALKERS = 11;
const between = (low: number, high: number): number => low + Math.random() * (high - low);

interface Span { from: number; to: number; /** Heights at which nothing stands in the way, where something does elsewhere. */ aisles?: readonly number[] }

/** Everybody else, on their way to somewhere else, and most of them later than he is. */
export class Travellers {
  readonly walkers: Flyer[] = [];
  private readonly sitting: Flyer[] = [];

  constructor(private readonly world: World, private readonly spans: readonly Span[], seats: readonly { x: number; y: number }[] = SEATS, count = WALKERS) {
    for (let i = 0; i < count; i++) this.enter(i, true);
    for (const [i, { x, y }] of seats.entries()) for (let n = 0; n < 4; n++) if ((i * 3 + n + world.state.day) % 5 < 2) this.sit(i * 4 + n, x - 25 + n * 17, y);
  }

  private sit(n: number, x: number, y: number): void {
    const at = place({ x, y: y - 3 });
    this.sitting.push(new Flyer(this.world, traveller(n * 3 + this.world.state.day), at, at.y + 3.2).pose(n % 3 ? POSE.sit : POSE.eat));
  }

  /** The way across one room, with a look at something in the middle. */
  private route({ from, to, aisles }: Span, aisle: number | null): Point[] {
    const x = (): number => between(from + 30, to - 30);
    const door = { x: to - 6, y: doorY + between(-14, 14) };
    const way = aisles && aisle !== null
      ? [{ x: from + 50, y: aisle }, { x: to - 60, y: aisle }, door]
      : [{ x: x(), y: between(HALL.wall + 26, HALL.foot - 8) }, { x: x(), y: between(HALL.wall + 60, HALL.foot - 8) }, door];
    return way.map(place);
  }

  private enter(n: number, anywhere = false): void {
    const span = this.spans[n % this.spans.length];
    const aisle = span.aisles ? span.aisles[n % span.aisles.length] + between(-6, 6) : null;
    const inside = anywhere && aisle === null;
    const start = place({ x: inside ? between(span.from + 30, span.to - 30) : span.from + 6, y: inside ? between(HALL.wall + 40, HALL.foot - 8) : doorY });
    const one = new Flyer(this.world, traveller(n * 7 + this.world.state.day), start);
    this.walkers[n] = one;
    one.go(this.route(span, aisle), () => {
      one.destroy();
      this.enter(n);
    });
  }

  update(dt: number): void {
    const { player } = this.world;
    for (const one of this.walkers) {
      // They let him pass, eventually.
      if (Math.hypot(one.x - player.x, one.y - player.y) > 11) one.update(dt);
    }
  }

  /** A sound that a whole hall makes. */
  groan(): void {
    for (const [i, one] of this.sitting.entries()) {
      this.world.scene.time.delayedCall(i * 60, () => { if (one.image.active) one.pose(POSE.cheer); });
      this.world.scene.time.delayedCall(700 + i * 60, () => { if (one.image.active) one.pose(POSE.sit); });
    }
  }

  destroy(): void {
    for (const one of [...this.walkers, ...this.sitting]) one.destroy();
  }
}

export const DEPARTING: readonly Span[] = [ROOMS.desk, ROOMS.gate, ROOMS.gate];
