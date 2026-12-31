import Phaser from 'phaser';
import { STAGES } from '../../places.ts';
import { DEPTH_AIR, DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import type { Climate, Part } from './climate.ts';
import { between, Flock } from './flock.ts';
import { openAir } from './openAir.ts';

const KITES = 6;
const KITE_HOUR = 14 * 60;
/** The sky is farther away than the street, so it passes more slowly. */
const FAR = 0.35;

const wrap = (value: number, size: number): number => (value % size + size) % size;

/** Specks of colour over the rooftops on bright afternoons with some wind. */
export class Kites implements Part {
  private readonly flock: Flock;
  private readonly world: World;
  private age = 0;

  constructor(world: World) {
    this.world = world;
    this.flock = new Flock(world.scene, KITES, DEPTH_AIR + 1);
  }

  update(dt: number, { sky, light, view, outdoors, stage }: Climate): void {
    const { minuteOfDay } = this.world.state;
    const flying = outdoors && !stage && minuteOfDay > KITE_HOUR && light.sun > 0.35 && sky.rain < 0.05 && sky.dust < 0.1 && Math.abs(sky.wind) > 9;
    this.flock.setVisible(flying);
    if (!flying) return;
    this.age += dt;
    const span = view.w + 260;
    for (let i = 0; i < KITES; i++) {
      const pull = Math.sin(this.age * 0.7 + i * 2.1);
      const x = view.x - 130 + wrap(i * 211 - view.x * FAR + pull * 26, span);
      const y = view.y + 30 + (i * 37) % 44 - view.y * 0.05 + Math.cos(this.age * 1.1 + i * 1.7) * 11;
      const frame = (i % 4) * 2 + Number(Math.sin(this.age * 5 + i) > 0);
      this.flock.show(i, `kite/${frame}`, x, y, openAir(x, y) ? 0.8 : 0);
    }
  }
}

const BIRDS = 11;
const BIRD_SPEED = 62;

/** They leave for the river at dawn and come home at dusk, in a V that somebody always breaks. */
export class Birds implements Part {
  private readonly world: World;
  private readonly flock: Flock;
  private readonly places = Array.from({ length: BIRDS }, (_, i) => {
    const rank = Math.ceil(i / 2);
    return { back: rank * 13 + between(-3, 3), side: (i % 2 ? 1 : -1) * rank * 7 + between(-3, 3), beat: between(0, 4) };
  });
  private lead = { x: 0, y: 0 };
  private flying = false;
  private nextIn = 3;
  private age = 0;
  private way = 1;

  constructor(world: World) {
    this.world = world;
    this.flock = new Flock(world.scene, BIRDS, DEPTH_AIR + 1);
  }

  update(dt: number, climate: Climate): void {
    this.flock.setVisible(climate.outdoors && this.flying);
    if (!climate.outdoors) return;
    if (this.flying) return this.fly(dt, climate);
    this.nextIn -= dt;
    const { light, sky } = climate;
    if (this.nextIn > 0 || light.day < 0.15 || light.day > 0.98 || sky.rain > 0.1 || sky.fog > 0.5) return;
    this.takeOff(climate);
  }

  private takeOff({ view }: Climate): void {
    this.flying = true;
    this.way = this.world.state.minuteOfDay < 720 ? 1 : -1;
    this.lead = { x: this.way > 0 ? view.x - 20 : view.x + view.w + 20, y: view.y + between(50, view.h * 0.7) };
    this.world.audio.cue('wings', { volume: 0.05, rate: 0.8 });
  }

  private fly(dt: number, { view }: Climate): void {
    this.age += dt;
    this.lead.x += BIRD_SPEED * this.way * dt;
    this.lead.y -= 5 * dt;
    let seen = false;
    this.places.forEach(({ back, side, beat }, i) => {
      const x = this.lead.x - back * this.way;
      const y = this.lead.y + side + Math.sin(this.age * 1.7 + beat) * 2;
      if (x > view.x - 40 && x < view.x + view.w + 40) seen = true;
      this.flock.show(i, `bird/${Math.floor(this.age * 7 + beat) % 4}`, x, y, openAir(x, y) ? 0.85 : 0);
    });
    if (seen || this.age < 3) return;
    this.flying = false;
    this.age = 0;
    this.nextIn = between(14, 34);
  }
}

const STARS = 90;
/** The strip above the parapet that is nothing but sky. */
const SKY_DEPTH = 78;
/** Over the painted sky of the terrace and behind its clouds and towers. */
const BEHIND_THE_CITY = 0.15;

/** On the terrace, away from the street lamps, clear nights have stars and a moon that crosses them. */
export class NightSky implements Part {
  private readonly world: World;
  private readonly flock: Flock;
  /** The night is laid over everything down there, so the moon needs some light of its own on top. */
  private readonly shine: Flock;
  private readonly stars = Array.from({ length: STARS }, (_, i) => ({
    x: Math.random(), y: Math.random() ** 1.5, look: i % 9 === 0 ? 1 : i % 13 === 0 ? 2 : 0, seed: between(0, 6),
  }));
  private age = 0;

  constructor(world: World) {
    this.world = world;
    this.flock = new Flock(world.scene, STARS + 1, BEHIND_THE_CITY);
    this.shine = new Flock(world.scene, 1, DEPTH_GLOW + 3, Phaser.BlendModes.ADD);
  }

  update(dt: number, { sky, light, stage }: Climate): void {
    const clear = (1 - light.day * 1.6) * (1 - sky.overcast) * (1 - sky.smog * 0.75) * (1 - sky.fog);
    const [left, top, w] = STAGES.terrace.rect;
    const out = stage === 'terrace' && clear > 0.05;
    this.flock.setVisible(out);
    this.shine.setVisible(out);
    if (!out) return;
    this.age += dt;
    this.stars.forEach(({ x, y, look, seed }, i) => {
      const twinkle = 0.75 + 0.25 * Math.sin(this.age * 1.6 + seed * 7);
      this.flock.show(i, `star/${look}`, left + 6 + x * (w - 12), top + 6 + y * SKY_DEPTH, clear * twinkle);
    });
    const { minuteOfDay } = this.world.state;
    const crossed = wrap(minuteOfDay - 18 * 60, 1440) / (12 * 60);
    const [x, y] = [left + w * (0.12 + 0.76 * crossed), top + 90 - 20 * Math.sin(Math.PI * crossed)];
    this.flock.show(STARS, 'moon/0', x, y, clear);
    this.shine.show(0, 'moon/1', x, y, clear);
  }
}
