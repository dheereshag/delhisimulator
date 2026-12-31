type Roll = () => number;
const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));

// --- The beach ---

export type Find = 'pin' | 'button' | 'pipe' | 'plate' | 'coin' | 'ring' | 'top';
export const FINDS: Readonly<Record<Find, { name: string; worth: number }>> = {
  top: { name: 'Bottle top, last Tuesday', worth: 0 }, pin: { name: 'A pin. One of a million', worth: 1 }, button: { name: 'A bone button', worth: 2 }, pipe: { name: 'A clay pipe, 1690', worth: 4 },
  plate: { name: 'Half a blue bridge, 1780', worth: 3 }, coin: { name: 'A farthing, flat with age', worth: 4 }, ring: { name: 'A posy ring. Somebody loved', worth: 8 },
};
export interface Buried { kind: Find; x: number; y: number; dug: number; found: boolean }
export const SHORE = { w: 360, h: 120, time: 48 } as const;
const REACH = 15;
const DIGS = 0.75;

/** Everything glints a little. The tide is not waiting. */
export class Tide {
  x = 30;
  y = 20;
  left: number = SHORE.time;
  readonly things: Buried[];
  worth = 0;
  wet = false;

  constructor(roll: Roll) {
    const kinds: Find[] = ['ring', 'coin', 'pipe', 'pipe', 'plate', 'plate', 'button', 'button', 'button', 'pin', 'pin', 'pin', 'pin', 'top', 'top', 'top'];
    // What is worth most lies furthest down, where the water is
    this.things = kinds.map((kind, i) => ({ kind, x: 14 + (i * 97 + roll() * 40) % (SHORE.w - 28), y: clamp((FINDS[kind].worth > 3 ? 72 : 14) + roll() * 42, 8, SHORE.h - 8), dug: 0, found: false }));
  }

  /** Where the water begins. It comes in slowly, and then it does not. */
  get water(): number { return SHORE.h + 8 - (SHORE.h - 6) * (1 - this.left / SHORE.time) ** 1.7; }
  get over(): boolean { return this.left <= 0 || this.wet; }

  step(dt: number, dx: number, dy: number, dig: boolean): Buried | 'wet' | null {
    this.left = Math.max(0, this.left - dt);
    const pace = dig ? 0 : 62;
    this.x = clamp(this.x + dx * pace * dt, 6, SHORE.w - 6);
    this.y = clamp(this.y + dy * pace * dt, 4, SHORE.h);
    if (this.y > this.water + 3) {
      this.wet = true;
      return 'wet';
    }
    const near = dig && this.near;
    if (!near || (near.dug += dt) < DIGS) return null;
    near.found = true;
    this.worth += FINDS[near.kind].worth;
    return near;
  }

  get near(): Buried | undefined {
    return this.things.filter(({ found, x, y }) => !found && Math.hypot(x - this.x, y - this.y) < REACH).sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y))[0];
  }

  get quality(): number { return clamp(this.worth / 25) * (this.wet ? 0.8 : 1); }
}

// --- One umbrella for two ---

export const BRIDGE = { long: 900, pace: 26 } as const;
interface Puddle { at: number; met: boolean }

/** The rain comes from wherever it likes. The umbrella has to know it first. */
export class Shelter {
  x = 0;
  /** −1 to 1: where the umbrella leans, and where the rain comes from. */
  lean = 0;
  rain = 0;
  /** 1 is bone dry. */
  dry = 1;
  hop = 0;
  splashes = 0;
  readonly puddles: Puddle[];
  private aim = 0.3;
  private turnIn = 2;

  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
    this.puddles = Array.from({ length: 7 }, (_, i) => ({ at: 130 + i * 108 + roll() * 40, met: false }));
  }

  get over(): boolean { return this.x >= BRIDGE.long || this.dry <= 0; }

  step(dt: number, steer: number): 'splash' | 'gust' | null {
    this.x += BRIDGE.pace * dt;
    this.hop = Math.max(0, this.hop - dt);
    this.lean = clamp(this.lean + steer * 1.7 * dt, -1, 1);
    let event: 'splash' | 'gust' | null = null;
    if ((this.turnIn -= dt) <= 0) {
      this.turnIn = 1.7 + this.roll() * 2;
      this.aim = this.roll() * 1.9 - 0.95;
      event = 'gust';
    }
    this.rain += (this.aim - this.rain) * Math.min(1, dt * 1.5);
    const off = Math.abs(this.lean - this.rain);
    this.dry = clamp(this.dry - Math.max(0, off - 0.28) * 0.11 * dt * 1.6);
    const puddle = this.puddles.find(({ at, met }) => !met && this.x >= at);
    if (!puddle) return event;
    puddle.met = true;
    if (this.hop > 0) return event;
    this.splashes++;
    this.dry = clamp(this.dry - 0.07);
    return 'splash';
  }

  jump(): boolean {
    if (this.hop > 0) return false;
    this.hop = 0.8;
    return true;
  }

  get quality(): number { return clamp((this.dry - 0.15) / 0.8) * Math.min(1, this.x / BRIDGE.long); }
}
