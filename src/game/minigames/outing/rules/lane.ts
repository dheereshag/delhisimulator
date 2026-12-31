export const LANES = 3;
export const COURSE = 2300;
export type Kind = 'walker' | 'porter' | 'cow' | 'cart' | 'hole' | 'pigeons';
export interface Thing { kind: Kind; lane: number; x: number; hit: boolean; /** Has heard the bell, and which way it is going. */ aside: number }
export type LaneEvent = 'bump' | 'jolt' | 'flutter' | 'end';

const SPEED = { slow: 62, usual: 88, fast: 122 } as const;
const COST: Readonly<Record<Kind, number>> = { walker: 16, porter: 18, cow: 20, cart: 20, hole: 9, pigeons: 0 };
const MOVES: readonly Kind[] = ['walker', 'porter'];
const GAP = 128;
/** The bell is heard this far ahead. */
const EARSHOT = 150;
const REACH = 26;
/** Icing that runs down the side of the box, every second. */
const MELTS = 0.75;

/** What stands in the lane. Somewhere there is always a way through. */
export function fill(roll: () => number): Thing[] {
  const things: Thing[] = [];
  for (let x = 300; x < COURSE - 120; x += GAP) {
    const free = Math.floor(roll() * LANES);
    const crowded = roll() < 0.62;
    for (let lane = 0; lane < LANES; lane++) {
      if (lane === free || (!crowded && lane !== (free + 1) % LANES)) continue;
      const kinds: readonly Kind[] = ['walker', 'porter', 'cow', 'cart', 'hole', 'pigeons', 'walker'];
      things.push({ kind: kinds[Math.floor(roll() * kinds.length)], lane, x: x + Math.floor(roll() * 24), hit: false, aside: 0 });
    }
  }
  return things;
}

/** A rickshaw, a lady, and a cake with three floors. */
export class Lane {
  x = 0;
  lane = 1;
  speed: number = SPEED.usual;
  cake = 100;
  readonly things: Thing[];
  /** The last thing that shook the cake. Pigeons only fly up. */
  struck: Thing | null = null;

  constructor(roll: () => number) {
    this.things = fill(roll);
  }

  steer(by: -1 | 1): boolean {
    const lane = this.lane + by;
    if (lane < 0 || lane >= LANES) return false;
    this.lane = lane;
    return true;
  }

  /** Whoever has legs and ears steps aside. The cow has both, and does not. */
  ring(roll: () => number): number {
    const near = this.things.filter(({ kind, lane, x, aside }) => MOVES.includes(kind) && lane === this.lane && !aside && x > this.x && x - this.x < EARSHOT);
    for (const thing of near) thing.aside = thing.lane === 0 ? 1 : thing.lane === LANES - 1 ? -1 : roll() < 0.5 ? -1 : 1;
    return near.length;
  }

  step(dt: number, push: -1 | 0 | 1): LaneEvent[] {
    if (this.over) return [];
    const wanted = push > 0 ? SPEED.fast : push < 0 ? SPEED.slow : SPEED.usual;
    this.speed += (wanted - this.speed) * Math.min(1, dt * 4);
    this.x += this.speed * dt;
    this.cake = Math.max(0, this.cake - MELTS * dt);
    const events = this.things.filter(thing => !thing.hit && thing.lane === this.lane && !thing.aside && Math.abs(thing.x - this.x) < REACH).map((thing): LaneEvent => {
      thing.hit = true;
      this.cake = Math.max(0, this.cake - COST[thing.kind]);
      if (thing.kind === 'pigeons') return 'flutter';
      this.struck = thing;
      this.speed *= thing.kind === 'hole' ? 0.7 : 0.25;
      return thing.kind === 'hole' ? 'jolt' : 'bump';
    });
    return this.over ? [...events, 'end'] : events;
  }

  get over(): boolean {
    return this.x >= COURSE || this.cake <= 0;
  }

  get quality(): number {
    return this.x < COURSE ? 0 : Math.max(0, Math.min(1, (this.cake - 10) / 70));
  }
}
