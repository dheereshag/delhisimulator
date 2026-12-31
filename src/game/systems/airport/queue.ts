import type { Point, World } from '../world.ts';
import { Flyer, traveller } from './people.ts';

const GAP = 17;
/** Wider than this, for longer than this, and it is an invitation. */
const HOLE = 32;
const PATIENCE = 2.4;
const NARROW = 13;
/** Further away than this nobody sees whether they move. */
const SEEN = 300;

export interface LaneAt { x: number; y: number; from: number; people: number; every: number }

const THANKS = ['“I was only looking for my wife.”', '“Oh, is this a queue?”', '“I am older than this queue, son.”', '“Two minutes. I am with him.”'];

/** One line of people who all want to be at the front of it. He walks in it himself, and a hole gets filled. */
export class Lane {
  private readonly people: Flyer[] = [];
  private leaving: Flyer[] = [];
  private clock: number;
  private hole = 0;
  private cutter: Flyer | null = null;
  private cuts = 0;
  private joined = 0;

  constructor(private readonly world: World, private readonly lane: LaneAt, private readonly seed: number, private readonly out: Point) {
    for (let i = 0; i < lane.people; i++) this.people.push(new Flyer(world, traveller(seed + i * 5), { x: lane.x - i * GAP, y: lane.y }).face('right'));
    this.clock = lane.every;
  }

  /** He is between the ropes. */
  get inside(): boolean {
    const { player: { x, y } } = this.world;
    const { lane } = this;
    return Math.abs(y - lane.y) < NARROW && x > lane.from && x < lane.x + 30;
  }

  /** Nobody is between him and the counter. */
  get first(): boolean {
    return this.inside && !this.ahead.length;
  }

  /** Those who were here before him, from the counter backwards. */
  private get ahead(): Flyer[] {
    return this.people.filter(({ x }) => x > this.world.player.x);
  }

  update(dt: number): void {
    if (Math.abs(this.world.player.x - this.lane.x) > SEEN) return;
    for (const one of [...this.people, ...this.leaving]) one.update(dt);
    if (!this.inside || this.ahead.length) this.serve(dt);
    this.close();
    if (!this.inside || !this.world.free) return;
    this.hold();
    this.watch(dt);
  }

  private serve(dt: number): void {
    this.clock -= dt;
    if (this.clock > 0 || !this.people.length) return;
    this.clock = this.lane.every * (0.8 + Math.random() * 0.4);
    const gone = this.people.shift()!;
    if (gone === this.cutter) this.cutter = null;
    this.dismiss(gone, [{ x: this.out.x, y: this.lane.y }, this.out]);
    if (this.short) this.join();
  }

  private dismiss(one: Flyer, path: readonly Point[]): void {
    this.leaving.push(one.go(path, () => {
      one.destroy();
      this.leaving = this.leaving.filter(each => each !== one);
    }));
  }

  /** One place is free, or nobody is breathing down his neck. */
  private get short(): boolean {
    return this.inside ? this.people.length === this.ahead.length : this.people.length < this.lane.people;
  }

  /** The hall never runs out of people who want to go somewhere. */
  private join(): void {
    const { world, lane, seed } = this;
    this.people.push(new Flyer(world, traveller(seed + 3 + ++this.joined * 7), { x: lane.from, y: lane.y }).face('right'));
  }

  /** Everybody moves up to whoever is in front, except where he stands. */
  private close(): void {
    let front = this.lane.x + GAP;
    const { x: mine } = this.world.player;
    for (const one of this.people) {
      if (this.inside && mine > one.x && mine < front) front = mine;
      const goal = Math.min(front - GAP, this.lane.x);
      if (!one.walking && goal - one.x > 3) one.go([{ x: goal, y: this.lane.y }]);
      front = Math.min(front, Math.max(one.x, goal));
    }
  }

  /** Nobody walks through anybody. */
  private hold(): void {
    const next = this.ahead.at(-1);
    const { player } = this.world;
    if (next && player.x > next.x - 12) player.setX(next.x - 12);
  }

  private watch(dt: number): void {
    const { player } = this.world;
    const next = this.ahead.at(-1);
    const front = next?.x ?? this.lane.x + GAP;
    this.hole = front - player.x > HOLE ? this.hole + dt : 0;
    if (this.hole > PATIENCE && this.cuts < 3) this.fill(front);
  }

  /** Somebody has been standing beside the rope for exactly this. */
  private fill(front: number): void {
    this.hole = 0;
    this.cuts++;
    const { world, lane, seed } = this;
    const at = { x: Math.max(world.player.x + 14, front - GAP), y: lane.y };
    const one = new Flyer(world, traveller(seed + this.cuts * 3 + 1), { x: at.x, y: lane.y - 20 }).go([at]);
    this.cutter = one;
    this.people.splice(this.ahead.length, 0, one);
    this.people.sort((a, b) => b.x - a.x);
    world.shout(THANKS[(seed + this.cuts) % THANKS.length].slice(1, -1), one, 'A man with a gap in front of him', 2600);
  }

  /** The last one who slipped in, while he is still close enough to be told. */
  get slipped(): Flyer | null {
    const { cutter, world: { player } } = this;
    return cutter && this.people.includes(cutter) && cutter.x - player.x < 30 ? cutter : null;
  }

  /** Out he goes, to the end of the line, where he will tell everybody about it. */
  sendBack(): void {
    const { slipped } = this;
    if (!slipped) return;
    this.people.splice(this.people.indexOf(slipped), 1);
    this.dismiss(slipped, [{ x: slipped.x, y: this.lane.y - 18 }, { x: this.lane.from - 14, y: this.lane.y - 18 }]);
    this.cutter = null;
  }

  destroy(): void {
    for (const one of [...this.people, ...this.leaving]) one.destroy();
  }
}
