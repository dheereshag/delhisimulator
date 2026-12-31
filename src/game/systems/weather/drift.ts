import Phaser from 'phaser';
import type { SeasonId } from '../../calendar.ts';
import { seasonOf } from '../../calendar.ts';
import { PLACES } from '../../places.ts';
import { DEPTH_AIR, DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import type { Climate, Part } from './climate.ts';
import { between, Flock, inside, type Area } from './flock.ts';
import { openAir } from './openAir.ts';

interface Kind {
  frames: readonly string[];
  /** Pictures a second while it turns over. */
  turn: number;
  /** Share of the wind it takes, pixels a second it sinks, and how far it swings. */
  carried: number;
  sink: number;
  sway: number;
  alpha: number;
  /** How many of them a screen wants right now. */
  wanted: (climate: Climate, season: SeasonId) => number;
}

const names = (sprite: string, count: number, from = 0): string[] => Array.from({ length: count }, (_, i) => `${sprite}/${from + i}`);
const LEAVES: Record<SeasonId, number> = { smog: 5, winter: 7, spring: 1, summer: 2, monsoon: 1 };
const still = ({ sky }: Climate): number => sky.rain > 0.1 ? 0 : 1;

const KINDS: readonly Kind[] = [
  { frames: names('leaf', 4, 4), turn: 5, carried: 0.8, sink: 15, sway: 12, alpha: 1,
    wanted: (climate, season) => LEAVES[season] * 0.6 + climate.sky.dust * 14 + climate.sky.rain * 3 },
  { frames: names('leaf', 4, 8), turn: 6, carried: 0.9, sink: 13, sway: 14, alpha: 1,
    wanted: (climate, season) => LEAVES[season] * 0.4 + climate.sky.dust * 10 },
  { frames: names('paper', 4), turn: 7, carried: 1.1, sink: 6, sway: 20, alpha: 1, wanted: ({ sky }) => sky.dust * 9 },
  { frames: names('polythene', 4), turn: 4, carried: 1, sink: -3, sway: 22, alpha: 0.95, wanted: ({ sky }) => sky.dust * 6 + Number(sky.wind > 40) },
  { frames: ['grit/0'], turn: 0, carried: 3.4, sink: 8, sway: 2, alpha: 0.7, wanted: ({ sky }) => sky.dust * 70 },
  { frames: names('petal', 3), turn: 4, carried: 0.6, sink: 11, sway: 10, alpha: 1, wanted: (climate, season) => season === 'spring' ? 13 * still(climate) : 0 },
  { frames: names('petal', 3, 3), turn: 4, carried: 0.6, sink: 13, sway: 9, alpha: 1,
    wanted: (climate, season) => season === 'spring' || season === 'summer' ? 5 * still(climate) : 0 },
  // The silk-cotton trees let go of their fluff as the heat begins.
  { frames: names('fluff', 2), turn: 1, carried: 0.35, sink: 4, sway: 16, alpha: 0.85,
    wanted: (climate, season) => season === 'summer' ? 16 * still(climate) * climate.light.day : season === 'spring' ? 5 * climate.light.day : 0 },
  { frames: ['mote/0'], turn: 0, carried: 0.3, sink: 2, sway: 8, alpha: 0.4, wanted: ({ sky }) => (sky.smog * 34 + sky.heat * 8) * (1 - sky.rain) },
];
const MOST = 150;

interface Mote { kind: Kind | null; x: number; y: number; age: number; seed: number }

/** Leaves, paper, petals, cotton and dust, in whatever numbers the day calls for. */
export class Drift implements Part {
  private readonly world: World;
  private readonly flock: Flock;
  private readonly motes: Mote[] = Array.from({ length: MOST }, () => ({ kind: null, x: 0, y: 0, age: 0, seed: 0 }));

  constructor(world: World) {
    this.world = world;
    this.flock = new Flock(world.scene, MOST, DEPTH_AIR);
  }

  update(dt: number, climate: Climate): void {
    this.flock.setVisible(climate.outdoors);
    if (!climate.outdoors) return;
    const season = seasonOf(this.world.state.day).id;
    const room = climate.view.w * climate.view.h / (430 * 270);
    const missing = KINDS.map(kind => ({ kind, count: Math.round(kind.wanted(climate, season) * room) }));
    for (const mote of this.motes) {
      const entry = missing.find(({ kind }) => kind === mote.kind);
      if (entry) entry.count--;
    }
    this.motes.forEach((mote, i) => {
      if (!mote.kind) this.start(mote, missing.find(({ count }) => count > 0), climate);
      if (mote.kind) this.carry(mote, i, dt, climate);
      else this.flock.hide(i);
    });
  }

  private start(mote: Mote, entry: { kind: Kind; count: number } | undefined, { view }: Climate): void {
    if (!entry) return;
    entry.count--;
    Object.assign(mote, { kind: entry.kind, x: view.x + between(-10, view.w + 10), y: view.y + between(-10, view.h), age: 0, seed: between(0, 9) });
  }

  private carry(mote: Mote, i: number, dt: number, { sky, view }: Climate): void {
    const kind = mote.kind!;
    mote.age += dt;
    mote.x += (sky.wind * kind.carried + Math.cos(mote.age * 1.9 + mote.seed) * kind.sway) * dt;
    mote.y += (kind.sink + Math.sin(mote.age * 2.7 + mote.seed) * kind.sway * 0.6) * dt;
    if (!inside(view, mote.x, mote.y, 24) || mote.age > 14) mote.kind = null;
    // It has blown over a roof that is not in the picture.
    if (!mote.kind || !openAir(mote.x, mote.y)) return this.flock.hide(i);
    const frame = kind.frames[Math.floor(mote.age * kind.turn + mote.seed) % kind.frames.length];
    const fade = Math.min(1, mote.age * 2.5, (14 - mote.age) * 1.5);
    this.flock.show(i, frame, mote.x, mote.y, kind.alpha * fade);
  }
}

const FIREFLIES = 26;

/** Over the wet grass of the old garden, on warm monsoon nights. */
export class Fireflies implements Part {
  private readonly world: World;
  private readonly flock: Flock;
  private readonly homes: Area[];
  private age = 0;

  constructor(world: World) {
    this.world = world;
    this.flock = new Flock(world.scene, FIREFLIES, DEPTH_GLOW + 2, Phaser.BlendModes.ADD);
    this.homes = [PLACES.garden, PLACES.park].map(({ rect: [x, y, w, h] }) => ({ x, y, w, h }));
  }

  update(dt: number, { sky, light, view, outdoors }: Climate): void {
    const warm = ['monsoon', 'summer'].includes(seasonOf(this.world.state.day).id);
    const home = this.homes.find(({ x, y, w, h }) => x < view.x + view.w && x + w > view.x && y < view.y + view.h && y + h > view.y);
    const out = outdoors && warm && !!home && light.day < 0.15 && sky.rain < 0.1;
    this.flock.setVisible(out);
    if (!out) return;
    this.age += dt;
    for (let i = 0; i < FIREFLIES; i++) {
      const lit = Math.sin(this.age * (0.9 + i % 5 * 0.13) + i * 2.4);
      if (lit < 0) {
        this.flock.hide(i);
        continue;
      }
      const x = home.x + home.w * (i * 0.618 % 1) + Math.sin(this.age * 0.5 + i) * 16 + Math.sin(this.age * 1.3 + i * 3) * 5;
      const y = home.y + home.h * (i * 0.382 % 1) + Math.cos(this.age * 0.6 + i * 2) * 10;
      this.flock.show(i, `firefly/${lit > 0.6 ? 0 : 1}`, x, y, Math.min(1, lit * 1.6));
    }
  }
}
