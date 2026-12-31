import Phaser from 'phaser';
import { ROOF } from '../../art/terrace/roof.ts';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../../config.ts';
import { KINDS, type KindId, type Vehicle } from '../../drivers.ts';
import { patchLife } from '../../life/index.ts';
import { mixColor } from '../../light.ts';
import { STAGES } from '../../places.ts';
import { MARKET_ROAD, POTHOLES, surfaceAt } from '../../surface.ts';
import { ring } from '../../district.ts';
import type { Point, World } from '../world.ts';
import type { Climate, Part } from './climate.ts';
import { between, Flock, inside } from './flock.ts';
import { openAir } from './openAir.ts';

const BATHS: Partial<Record<KindId, string>> = {
  auto: 'Baptised by a rickshaw. He did not even slow down to bless me.',
  bus: 'The whole city bus watched me get this bath.',
  truck: 'HORN PLEASE, it said on the back. It never mentioned a bath.',
};
/** Half widths and heights of the three puddles in art/weather.ts. */
const SIZES = [[10, 4], [19, 6], [33, 9]] as const;
const RIPPLES = 44;
const RIPPLE_FRAME = 0.11;
const SPRAYS = 90;
const GRAVITY = 260;
/** Water is never quite as dark as the sky above it. */
const SHEEN = 0xe4eeff;

interface Puddle extends Point { size: number; /** Low ground fills first and dries last. */ low: number; frame: number }
interface Ripple extends Point { age: number }
interface Spray extends Point { vx: number; vy: number; ground: number }

/** Road and footpath get most of them. Every pothole is one, which is how Delhi hides potholes. */
function placePuddles(): Puddle[] {
  const random = new Phaser.Math.RandomDataGenerator(['puddles']);
  const puddles: Puddle[] = POTHOLES.map(({ x, y }) => ({ x, y: y + 3, size: 1, low: 0.9, frame: -1 }));
  const add = (x: number, y: number): void => {
    if (puddles.some(other => Math.abs(other.x - x) < 62 && Math.abs(other.y - y) < 22)) return;
    puddles.push({ x, y, size: random.weightedPick([1, 1, 0, 2, 0]), low: random.realInRange(0.15, 0.85), frame: -1 });
  };
  for (let i = 0; i < 150; i++) add(random.between(290, WORLD_WIDTH - 20), random.between(312, 442));
  for (let i = 0; i < 900; i++) {
    const [x, y] = [random.between(20, WORLD_WIDTH - 20), random.between(460, WORLD_HEIGHT - 20)];
    const surface = surfaceAt(x, y);
    if (surface === 'road' || surface === 'paving' || (surface === 'track' && random.frac() < 0.5)) add(x, y);
  }
  const [left, top, w, h] = STAGES.terrace.rect;
  for (let i = 0; i < 9; i++) add(random.between(left + 40, left + w - 40), random.between(top + ROOF.floor + 14, top + h - 20));
  // The widest reach 33 to each side, and none of that may lie on a carpet.
  return puddles.filter(({ x, y }) => [-33, 0, 33].every(reach => openAir(x + reach, y - 9) && openAir(x + reach, y + 9)));
}

/** On a road or within splashing distance of one. */
const besideRoad = (x: number, y: number): boolean => [-8, 0, 8].some(reach => surfaceAt(x, y + reach) === 'road');

/** Water on the ground: grows, ripples, reflects the sky, gets driven through and slowly dries. */
export class Puddles implements Part {
  private readonly world: World;
  private readonly puddles = placePuddles();
  private readonly water: Flock;
  private readonly rings: Flock;
  private readonly drops: Flock;
  private readonly ripples: Ripple[] = Array.from({ length: RIPPLES }, () => ({ x: 0, y: 0, age: 9 }));
  private readonly sprays: Spray[] = Array.from({ length: SPRAYS }, () => ({ x: 0, y: 1, vx: 0, vy: 0, ground: 0 }));
  private near: Puddle[] = [];
  private lookIn = 0;
  private nextRipple = 0;
  private nextSpray = 0;
  private quietFor = 0;
  private bathedOn = 0;

  constructor(world: World) {
    this.world = world;
    const { scene } = world;
    this.water = new Flock(scene, this.puddles.length, 2.2);
    this.rings = new Flock(scene, RIPPLES, 2.3);
    this.drops = new Flock(scene, SPRAYS, WORLD_HEIGHT);
  }

  update(dt: number, climate: Climate): void {
    for (const flock of [this.water, this.rings, this.drops]) flock.setVisible(climate.outdoors);
    if (!climate.outdoors) return;
    this.lookIn -= dt;
    if (this.lookIn <= 0) {
      this.lookIn = 0.2;
      this.fill(climate);
    }
    this.ripple(dt, climate.sky.rain);
    this.spray(dt);
    this.quietFor -= dt;
    this.drivenThrough();
  }

  private fill({ sky: { puddles }, light, view }: Climate): void {
    const tint = mixColor(light.sky, SHEEN, 0.15 + 0.35 * light.lamps);
    this.near = [];
    this.puddles.forEach((puddle, i) => {
      const grown = Math.min(1, (puddles - (1 - puddle.low) * 0.55) / 0.42);
      puddle.frame = grown <= 0 ? -1 : Math.min(3, Math.floor(grown * 4));
      if (puddle.frame < 0 || !inside(view, puddle.x, puddle.y, 40)) return this.water.hide(i);
      this.near.push(puddle);
      const height = SIZES[puddle.size][1];
      this.water.show(i, `puddle${puddle.size}/${puddle.frame}`, puddle.x, puddle.y + height, 0.42 + 0.3 * Math.min(1, grown), tint);
    });
  }

  private ripple(dt: number, rain: number): void {
    if (this.near.length && Math.random() < rain * this.near.length * 7 * dt) {
      const { x, y, size, frame } = this.near[Math.floor(Math.random() * this.near.length)];
      const [w, h] = SIZES[size];
      const reach = (frame + 1) / 5;
      this.ringAt(x + between(-w, w) * reach, y + between(-h, h) * reach);
    }
    this.ripples.forEach((ripple, i) => {
      const frame = Math.floor((ripple.age += dt) / RIPPLE_FRAME);
      if (frame > 3) this.rings.hide(i);
      else this.rings.show(i, `ripple/${frame}`, ripple.x, ripple.y + 4, 0.8);
    });
  }

  private ringAt(x: number, y: number): void {
    Object.assign(this.ripples[this.nextRipple], { x, y, age: 0 });
    this.nextRipple = (this.nextRipple + 1) % RIPPLES;
  }

  private under(x: number, y: number): Puddle | undefined {
    return this.near.find(puddle => {
      const [w, h] = SIZES[puddle.size];
      return puddle.frame > 0 && ((x - puddle.x) / (w + 3)) ** 2 + ((y - puddle.y) / (h + 3)) ** 2 < 1;
    });
  }

  private drivenThrough(): void {
    const { player, traffic } = this.world;
    const speed = player.body!.velocity.length();
    if (speed > 20 && Math.random() < 0.3 && this.under(player.x, player.y)) this.throwUp(player, player.body!.velocity.x, speed);
    for (const vehicle of traffic.vehicles) {
      const { x, y, heading, speed: pace } = vehicle;
      if (pace < 40 || Math.random() > 0.35) continue;
      const reach = KINDS[vehicle.kind].length * 0.3;
      const wheel = { x: x + Math.cos(heading) * reach, y: y + Math.sin(heading) * reach / 2 - 1 };
      if (!this.under(wheel.x, wheel.y)) continue;
      this.throwUp(wheel, Math.cos(heading) * pace, pace * 1.4);
      this.bathe(vehicle);
    }
  }

  private throwUp({ x, y }: Point, vx: number, speed: number): void {
    const strength = Math.min(1, speed / 260);
    this.ringAt(x, y);
    for (let i = 0; i < 2 + strength * 9; i++) {
      Object.assign(this.sprays[this.nextSpray], {
        x: x + between(-5, 5), y, ground: y + between(-3, 4),
        vx: between(-1, 1) * (25 + 70 * strength) + vx * 0.2, vy: -between(30, 60 + 95 * strength),
      });
      this.nextSpray = (this.nextSpray + 1) % SPRAYS;
    }
    if (this.quietFor > 0) return;
    this.quietFor = 0.4;
    const away = Math.abs(x - this.world.player.x);
    this.world.audio.cue('splash', { volume: (0.03 + 0.11 * strength) * Math.max(0, 1 - away / 260), rate: between(0.9, 1.15) });
  }

  private spray(dt: number): void {
    this.sprays.forEach((drop, i) => {
      if (drop.vy === 0) return;
      drop.vy += GRAVITY * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      if (drop.vy > 0 && drop.y >= drop.ground) {
        drop.vy = 0;
        this.drops.hide(i);
      } else this.drops.show(i, 'spray/0', drop.x, drop.y, 0.85);
    });
  }

  /** Everyone in Delhi has been through this exactly once a year, always in a white shirt. */
  private bathe(vehicle: Vehicle): void {
    const { world } = this;
    const { player, state } = world;
    if (!world.free || state.riding || state.day === this.bathedOn || state.life.comfort.raincoat) return;
    if (!besideRoad(player.x, player.y) || Math.abs(vehicle.x - player.x) > 40 || Math.abs(vehicle.y - player.y) > 34) return;
    this.bathedOn = state.day;
    this.throwUp({ x: player.x, y: player.y - 4 }, 0, 260);
    world.apply(before => patchLife(before, 'comfort', { soaked: Math.min(100, before.life.comfort.soaked + 24) }));
    world.speak(BATHS[vehicle.kind] ?? 'Somebody’s car just gave me a second shower. No soap.', 3400);
  }
}

const STREAM_TILE = 48;
const KERBS = [MARKET_ROAD.top + 4, MARKET_ROAD.bottom - 1] as const;

/** How strongly the water runs, 0 to 1. It takes a while to build up and goes on after the worst is over. */
export const kerbFlow = ({ rain, puddles }: Climate['sky']): number => Math.max(0, Math.min(1, (rain * 0.6 + puddles * 0.5 - 0.72) / 0.25));

/** In a cloudburst the drains give up and the road runs along both kerbs. */
export class KerbStreams implements Part {
  private readonly flock: Flock;
  private readonly tiles = 14;
  private age = 0;

  constructor({ scene }: World) {
    this.flock = new Flock(scene, this.tiles * KERBS.length, 2.1);
  }

  update(dt: number, { sky, view, outdoors, light }: Climate): void {
    const flow = kerbFlow(sky);
    const near = outdoors && flow > 0 && view.y < KERBS[1] && view.y + view.h > KERBS[0];
    this.flock.setVisible(near);
    if (!near) return;
    this.age += dt;
    const frame = Math.floor(this.age * 9) % 4;
    const first = Math.floor(view.x / STREAM_TILE);
    KERBS.forEach((y, row) => {
      for (let i = 0; i < this.tiles; i++) {
        const x = (first + i) * STREAM_TILE + STREAM_TILE / 2;
        const junction = row === 1 && Math.abs(x - ring.x) < 60;
        const n = row * this.tiles + i;
        if (junction || x > view.x + view.w + STREAM_TILE) this.flock.hide(n);
        else this.flock.show(n, `stream/${row ? 3 - frame : frame}`, x, y + 3, flow * 0.9, mixColor(light.sky, SHEEN, 0.35 + 0.35 * light.lamps));
      }
    });
  }
}
