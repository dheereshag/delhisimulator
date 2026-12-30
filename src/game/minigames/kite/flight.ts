/** The sky over the lane in pixels. Small y is high up, and `floor` is the edge of the roofs. */
export const SKY = { w: 1080, h: 760, floor: 690 } as const;
/** What the altimeter shows for every pixel. Cotton line runs to about 170 metres. */
export const METRES = 0.25;

export type Random = () => number;
export interface Point { x: number; y: number }

/** Wind the line in, let it run, or neither. */
export type LineMove = 'hold' | 'pull' | 'run';
export interface Stick { turn: number; line: LineMove }

/** How a kite flies. */
export interface KiteSpec {
  /** Radians a second it turns when told to, and when it spins on a slack line by itself. */
  turn: number;
  spin: number;
  /** How keenly it points its nose at the sky again. */
  steady: number;
  /** Pixels a second squared along the nose for a pull, upwards from the wind, and downwards from its weight. */
  pull: number;
  lift: number;
  weight: number;
}

/** One kite in the air and the hands that hold it. */
export interface Craft {
  readonly spec: KiteSpec;
  readonly anchor: Point;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Where the nose points, in radians. Up is -PI / 2. */
  heading: number;
  spinning: number;
  /** Which way it turns when nobody tells it anything: 1 or -1. */
  whirl: number;
  /** 0 taut, 1 hanging loose. */
  slack: number;
  /** Arms tire of pulling and spools run dry. 1 is rested. */
  fresh: { pull: number; run: number };
}

export const UP = -Math.PI / 2;
/** A line looser than this lets the kite spin. */
const LIMP = 0.42;
const DRAG = 2;
/** The line itself gets heavy. */
const LINE_WEIGHT = 0.09;
const TIRE = { pull: 1.5, run: 1.6 } as const;
const REST = { pull: 0.8, run: 0.8 } as const;
const LEAST = 0.12;

export const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));
export const heightOf = (y: number): number => clamp((SKY.floor - y) / SKY.floor);

/** The shortest way round from one angle to another. */
export function turnTo(from: number, to: number): number {
  const turn = (to - from) % (Math.PI * 2);
  return turn > Math.PI ? turn - Math.PI * 2 : turn < -Math.PI ? turn + Math.PI * 2 : turn;
}

export function newCraft(spec: KiteSpec, anchor: Point): Craft {
  return {
    spec, anchor, x: anchor.x, y: anchor.y - 40, vx: 0, vy: -90, heading: UP, spinning: 0, whirl: 1, slack: 0, fresh: { pull: 1, run: 1 },
  };
}

function workLine(craft: Craft, line: LineMove, dt: number): void {
  const change = line === 'run' ? 1.5 : line === 'pull' ? -6 : -1.4;
  craft.slack = clamp(craft.slack + change * dt);
  for (const move of ['pull', 'run'] as const) {
    const by = line === move ? -dt / TIRE[move] : dt / REST[move];
    craft.fresh[move] = clamp(craft.fresh[move] + by, LEAST);
  }
}

/** A taut kite holds its nose up, a slack one spins unless another line props it up, and a pulled one goes where it points. */
function steer(craft: Craft, { turn, line }: Stick, dt: number, propped: boolean): void {
  const { spec, slack } = craft;
  if (turn) craft.whirl = Math.sign(turn);
  let wanted = 0;
  if (turn) wanted = turn * spec.turn * (line === 'pull' ? 0.55 : 0.85 + 0.6 * slack);
  else if (slack > LIMP && !propped) wanted = craft.whirl * spec.spin * slack;
  else if (line !== 'pull') wanted = clamp(turnTo(craft.heading, UP) * spec.steady, -spec.steady, spec.steady);
  craft.spinning += (wanted - craft.spinning) * Math.min(1, dt * 12);
  craft.heading = turnTo(0, craft.heading + craft.spinning * dt);
}

/** Pixels too far to one side of the roof for the wind to hold it up. */
function strayed({ x, y, anchor }: Craft): number {
  const out = x - anchor.x;
  return Math.sign(out) * Math.max(0, Math.abs(out) - 110 - (anchor.y - y));
}

function forces(craft: Craft, line: LineMove, wind: Wind): Point {
  const { spec, slack, heading, y, fresh } = craft;
  const astray = strayed(craft);
  const facing = 0.4 + 0.6 * Math.max(0, -Math.sin(heading));
  const lift = spec.lift * wind.lift(y) * (1 - slack) * facing * clamp(1 - Math.abs(astray) / 260);
  const thrust = line === 'pull' ? spec.pull * (0.72 + 0.4 * fresh.pull) : 0;
  const air = wind.side(y) * (0.4 + 0.9 * slack);
  return {
    x: Math.cos(heading) * thrust + (air - craft.vx) * DRAG - astray * 1.3,
    y: Math.sin(heading) * thrust + spec.weight + (SKY.floor - y) * LINE_WEIGHT - lift - craft.vy * DRAG,
  };
}

/** Someone always runs across the roof with the line before a low kite touches it. */
function edges(craft: Craft, line: LineMove, dt: number): void {
  const low = clamp((craft.y - SKY.floor + 70) / 60);
  if (low && line !== 'pull') craft.vy -= low * 330 * dt;
  if (craft.y < 46) craft.vy += (46 - craft.y) * 14 * dt;
  craft.x = clamp(craft.x, 24, SKY.w - 24);
  craft.y = Math.max(16, craft.y);
}

export function fly(craft: Craft, stick: Stick, wind: Wind, dt: number, propped = false): void {
  workLine(craft, stick.line, dt);
  steer(craft, stick, dt, propped);
  const force = forces(craft, stick.line, wind);
  craft.vx += force.x * dt;
  craft.vy += force.y * dt;
  edges(craft, stick.line, dt);
  craft.x += craft.vx * dt;
  craft.y += craft.vy * dt;
}

export const crashed = (craft: Craft): boolean => craft.y > SKY.floor - 4;
export const speedOf = ({ vx, vy }: Craft): number => Math.hypot(vx, vy);

// --- Wind ---

/** Share of the day's wind at each height. The roofs break it up, and it is free higher up. */
const LAYERS: readonly (readonly [height: number, share: number])[] = [[0, 0.5], [0.14, 0.82], [0.35, 1.05], [0.65, 1.22], [1, 1.5]];
const GUST = { lasts: 2.6, warning: 1.1 } as const;

function layer(height: number): number {
  const next = Math.max(1, LAYERS.findIndex(([at]) => at >= height));
  const [from, low] = LAYERS[next - 1];
  const [to, high] = LAYERS[next];
  return low + (high - low) * clamp((height - from) / (to - from));
}

/** A day's wind, with layers and gusts. A gust is announced by the streaks that run ahead of it. */
export class Wind {
  /** Signed sideways speed that weather.ts gives the day, in its own units: 8 is hardly any, 30 is a fine kite day. */
  readonly day: number;
  private readonly random: Random;
  private time = 0;
  private gustAt: number;
  private power = 0.5;

  constructor(day: number, random: Random = Math.random) {
    this.day = day;
    this.random = random;
    this.gustAt = 9 + random() * 5;
  }

  update(dt: number): void {
    this.time += dt;
    if (this.time < this.gustAt + GUST.lasts) return;
    this.gustAt = this.time + 6 + this.random() * 8;
    this.power = 0.35 + this.random() * 0.55;
  }

  /** 0 between gusts, up to about 0.9 in the middle of one. */
  get gust(): number {
    const into = (this.time - this.gustAt) / GUST.lasts;
    return into > 0 && into < 1 ? Math.sin(into * Math.PI) * this.power : 0;
  }

  get gustComing(): boolean {
    return this.time > this.gustAt - GUST.warning && this.time < this.gustAt;
  }

  /** Enough to fly in, however still the day is. */
  private get strength(): number {
    return clamp(0.62 + Math.abs(this.day) / 60, 0.72, 1.35);
  }

  lift(y: number): number {
    return this.strength * layer(heightOf(y)) * (1 + 0.45 * this.gust);
  }

  /** Pixels a second. */
  side(y: number): number {
    const sway = 1 + 0.25 * Math.sin(this.time * 0.7);
    return clamp(this.day, -45, 45) * 0.8 * layer(heightOf(y)) * (sway + 1.6 * this.gust);
  }
}
