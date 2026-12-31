/** Who comes along the side of a line, and what they want. */
export type Comer = 'uncle' | 'grandma' | 'file' | 'student';
export type LineEvent = 'moved' | 'stepped' | 'blocked' | 'squeezed' | 'let' | 'refused' | 'helped' | 'splash' | 'shielded' | 'rude' | 'end' | 'comes';

export interface Visitor { kind: Comer; /** 1 far off, 0 with a shoulder in the line. */ far: number; gone: boolean }

export const PLACES = 9;
/** Seconds a gap may stay open before somebody thinks of it. */
export const GAP = 2.2;
/** A shoulder has to be close before one can say something about it. */
export const REACH = 0.42;
const WALK = 0.42;
/** Seconds of notice before water arrives. */
export const NOTICE = 0.95;
const HOLD = 2.6;

export interface LineSetup { roll: () => number; rain: boolean; /** Sneha or Kamla may be standing about. */ friend: Comer | null; ahead: number }

/** Holding a place in a line, which is a sport with one rule and no referee. */
export class Line {
  /** People between him and the gate. */
  ahead: number;
  gap = false;
  open = 0;
  visitor: Visitor | null = null;
  /** Seconds until the next splash lands, or null while the road is behaving. */
  water: number | null = null;
  shield = false;
  tired = 0;
  damp = 0;
  lost = 0;
  manners = 0;
  time = 0;
  over = false;
  private moveIn = 2;
  private comeIn = 3.2;
  private splashIn: number;
  private readonly order: Comer[];
  private readonly roll: () => number;
  private readonly rain: boolean;

  constructor({ roll, rain, friend, ahead }: LineSetup) {
    this.roll = roll;
    this.ahead = ahead;
    this.splashIn = rain ? 4 : 7;
    this.rain = rain;
    this.order = friend ? ['uncle', friend, 'grandma', 'uncle', 'file', 'uncle', 'grandma', 'file'] : ['uncle', 'grandma', 'uncle', 'file', 'uncle', 'grandma', 'file'];
  }

  step(dt: number, shield: boolean): LineEvent[] {
    if (this.over) return [];
    this.time += dt;
    this.tired = Math.max(0, Math.min(1, this.tired + (shield ? dt / HOLD : -dt / 2)));
    this.shield = shield && this.tired < 1;
    return [...this.shuffle(dt), ...this.sides(dt), ...this.road(dt)];
  }

  // --- In front ---

  private shuffle(dt: number): LineEvent[] {
    if (this.gap) {
      this.open += dt;
      if (this.open < GAP) return [];
      this.gap = false;
      this.lost++;
      return ['squeezed'];
    }
    this.moveIn -= dt;
    if (this.moveIn > 0) return [];
    this.gap = true;
    this.open = 0;
    return ['moved'];
  }

  forward(): LineEvent[] {
    if (!this.gap || this.over) return [];
    this.gap = false;
    this.ahead--;
    this.moveIn = 1.5 + this.roll() * 2.1;
    if (this.ahead > 0) return ['stepped'];
    this.over = true;
    return ['stepped', 'end'];
  }

  // --- From the side ---

  private sides(dt: number): LineEvent[] {
    const { visitor } = this;
    if (!visitor) return this.arrive(dt);
    if (visitor.gone) {
      visitor.far += dt * 0.8;
      if (visitor.far > 1.1) this.leave();
      return [];
    }
    visitor.far = Math.max(0, visitor.far - dt * WALK);
    if (visitor.far > 0) return [];
    return this.arrived(visitor);
  }

  private arrive(dt: number): LineEvent[] {
    this.comeIn -= dt;
    const next = this.order[0];
    if (this.comeIn > 0 || !next || this.ahead < 2) return [];
    this.order.shift();
    this.visitor = { kind: next, far: 1, gone: false };
    return ['comes'];
  }

  private arrived(visitor: Visitor): LineEvent[] {
    if (visitor.kind === 'uncle' || visitor.kind === 'file') {
      this.ahead++;
      this.lost++;
      this.leave();
      return ['squeezed'];
    }
    // The other two only stand there and wait. After a while somebody else is nicer.
    visitor.gone = true;
    this.manners -= visitor.kind === 'grandma' ? 1 : 0;
    return visitor.kind === 'grandma' ? ['rude'] : [];
  }

  private leave(): void {
    this.visitor = null;
    this.comeIn = 2.1 + this.roll() * 1.7;
  }

  /** “The line starts at the tree.” True for everybody, and wrong for some. */
  block(): LineEvent[] {
    const { visitor } = this;
    if (!visitor || visitor.gone || visitor.far > REACH) return [];
    visitor.gone = true;
    if (visitor.kind === 'uncle' || visitor.kind === 'file') return ['blocked'];
    this.manners--;
    return ['refused'];
  }

  /** One place, given away. It comes back in ways that are hard to count. */
  let(): LineEvent[] {
    const { visitor } = this;
    if (!visitor || visitor.gone || visitor.far > REACH) return [];
    const { kind } = visitor;
    this.leave();
    this.ahead++;
    if (kind === 'uncle' || kind === 'file') {
      this.lost++;
      return ['squeezed'];
    }
    this.manners += 2;
    return [kind === 'grandma' ? 'let' : 'helped'];
  }

  // --- From the road ---

  private road(dt: number): LineEvent[] {
    if (this.water !== null) {
      this.water -= dt;
      if (this.water > 0) return [];
      this.water = null;
      this.splashIn = (this.rain ? 3.2 : 7) + this.roll() * 3;
      if (this.shield) return ['shielded'];
      this.damp++;
      return ['splash'];
    }
    this.splashIn -= dt;
    if (this.splashIn <= 0) this.water = NOTICE;
    return [];
  }
}
