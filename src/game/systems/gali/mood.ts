import Phaser from 'phaser';
import { festivalOn, seasonOf } from '../../calendar.ts';
import { keeps, floodAt } from '../../life/lane.ts';
import { FLOORS, place, placeRect } from '../../art/gali/plan.ts';
import { powerCut, skyAt, wetness } from '../../weather.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';
import { LANE_ATLAS } from './actor.ts';
import type { Stage } from './stage.ts';

type Image = Phaser.GameObjects.Image;

/** What each light runs on. Oil does not care about the electricity board. */
interface Lamp { x: number; y: number; size: number; tint: number; from: number; to: number; oil?: boolean; needs?: string; season?: string }
/** What people sit round when the electricity goes: candles, and one telephone. */
const CANDLES: ReadonlyArray<readonly [x: number, y: number, tint: number]> = [
  [204, 152, 0xffb04a], [308, 152, 0xffb04a], [388, 152, 0xffb04a], [529, 351, 0xffb04a], [566, 385, 0x9fd0ff], [610, 386, 0xffb04a], [656, 350, 0xffb04a], [786, 526, 0xffb04a],
];

const EVENING = 1110;
const LAMPS: readonly Lamp[] = [
  { x: 118, y: 134, size: 0.42, tint: 0xffb65a, from: EVENING, to: 1500 }, { x: 192, y: 130, size: 0.62, tint: 0xffd08a, from: EVENING, to: 1290 },
  { x: 253, y: 130, size: 0.46, tint: 0xff9ad0, from: EVENING, to: 1260 }, { x: 376, y: 134, size: 0.42, tint: 0xffc06a, from: EVENING, to: 1380 },
  { x: 443, y: 236, size: 0.95, tint: 0xffe0a0, from: EVENING, to: 1800, needs: 'bulb' },
  { x: 471, y: 326, size: 0.52, tint: 0x8fd8ff, from: EVENING, to: 1290 }, { x: 594, y: 328, size: 0.4, tint: 0xffa03a, from: EVENING - 30, to: 1860, oil: true },
  { x: 704, y: 330, size: 0.42, tint: 0xffc06a, from: EVENING, to: 1350 }, { x: 770, y: 505, size: 0.55, tint: 0xffc06a, from: EVENING, to: 1230 },
  { x: 836, y: 502, size: 0.5, tint: 0xfff0c8, from: EVENING, to: 1260 }, { x: 957, y: 504, size: 0.62, tint: 0xffe0a0, from: EVENING, to: 1440 },
  { x: 936, y: 541, size: 0.55, tint: 0xff8a3a, from: 1260, to: 1830, oil: true, season: 'winter' }, { x: 927, y: 606, size: 0.8, tint: 0xffd9a0, from: EVENING, to: 1860 },
];
const PROUD = new Set(['diwali', 'gurpurab', 'eid', 'league']);

/** Where the wires meet badly. */
const JOINTS: readonly Point[] = [{ x: 132, y: 111 }, { x: 347, y: 106 }, { x: 495, y: 306 }, { x: 792, y: 526 }, { x: 936, y: 456 }];

const [MUD, SHINE] = [0x5f5840, 0xc9d2c4];
const RIPPLES = 90;

/** Sun, lamps, water and sparks: everything about the lane that depends on the hour or the sky. */
export class Mood {
  private readonly scene: Phaser.Scene;
  private readonly lamps: Array<Lamp & { image: Image }>;
  private readonly candles: Image[];
  private readonly water: Phaser.GameObjects.Graphics;
  private readonly ripples: Phaser.GameObjects.Graphics;
  private readonly sun: Phaser.GameObjects.Graphics;
  private readonly spark: Image;
  private readonly wades: Image[] = [];
  private readonly smoke: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkIn = 4;
  private clock = 0;
  flood = 0;

  constructor(private readonly world: World, private readonly stage: Stage) {
    const { scene } = world;
    this.scene = scene;
    this.lamps = LAMPS.map(lamp => ({ ...lamp, image: this.lamp(lamp) }));
    this.candles = CANDLES.map(([x, y, tint]) => this.lamp({ x, y, size: 0.34, tint }));
    this.water = scene.add.graphics().setDepth(2.6).setAlpha(0);
    this.water.fillStyle(MUD);
    for (const rect of FLOORS) this.water.fillRect(...placeRect(rect));
    this.ripples = scene.add.graphics().setDepth(2.65).setAlpha(0);
    this.drawRipples();
    this.sun = scene.add.graphics().setDepth(2.7).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    this.drawSun();
    this.spark = scene.add.image(0, 0, LANE_ATLAS, 'spark:0').setDepth(DEPTH_GLOW).setVisible(false);
    const { x, y } = place({ x: 672, y: 316 });
    this.smoke = scene.add.particles(x, y, 'smog', {
      speedX: { min: -6, max: 2 }, speedY: { min: -14, max: -8 }, scale: { start: 0.4, end: 2.2 }, alpha: { start: 0.4, end: 0 },
      lifespan: 2600, frequency: 260, maxAliveParticles: 12, emitting: false,
    }).setDepth(DEPTH_GLOW - 1);
  }

  private lamp({ x, y, size, tint }: Pick<Lamp, 'x' | 'y' | 'size' | 'tint'>): Image {
    const at = place({ x, y });
    return this.world.glow(at.x, at.y, size, { tint, always: true }).setAlpha(0);
  }

  /** Short lines of sky, or the water is only a brown floor. */
  private drawRipples(): void {
    const random = new Phaser.Math.RandomDataGenerator(['lane-water']);
    for (let i = 0; i < RIPPLES; i++) {
      const [x, y, w, h] = placeRect(FLOORS[i % FLOORS.length]);
      const long = random.between(3, 11);
      this.ripples.fillStyle(SHINE, random.realInRange(0.25, 0.7)).fillRect(random.between(x + 4, x + w - long - 4), random.between(y + 4, y + h - 3), long, 1);
    }
  }

  /** At noon the sun finds the gaps between the roofs, and nowhere else. */
  private drawSun(): void {
    const { sun } = this;
    const strip = (x: number, y: number, w: number, h: number, slant: number): void => {
      const [a, b] = [place({ x, y }), place({ x: x - slant, y: y + h })];
      sun.fillPoints([new Phaser.Math.Vector2(a.x, a.y), new Phaser.Math.Vector2(a.x + w, a.y), new Phaser.Math.Vector2(b.x + w, b.y), new Phaser.Math.Vector2(b.x, b.y)], true);
    };
    sun.fillStyle(0xffd890, 0.34);
    for (const [x, w] of [[150, 26], [230, 12], [300, 34], [352, 9], [402, 20]] as const) strip(x, 153, w, 25, 12);
    for (const [y, h] of [[222, 16], [250, 30], [310, 14]] as const) strip(434, y, 20, h, 3);
    for (const [x, w] of [[466, 14], [500, 40], [560, 22], [650, 28], [700, 10]] as const) strip(x, 350, w, 30, 14);
    for (const [y, h] of [[392, 14], [420, 10], [488, 22]] as const) strip(716, y, 24, h, 3);
    for (const [x, w] of [[756, 30], [822, 12], [900, 40]] as const) strip(x, 526, w, 46, 20);
  }

  /** Whenever the hour or the sky has moved on. */
  settle(daylight: number): void {
    const { state } = this.world;
    const { day, minuteOfDay: minute } = state;
    const out = powerCut(day, minute);
    const late = minute < 300 ? minute + 1440 : minute;
    const sky = skyAt(day, minute);
    const gloom = Math.max(1 - daylight, sky.fog * 0.6, sky.overcast * 0.35 * Number(minute > 960));
    for (const { image, from, to, oil, needs, season } of this.lamps) {
      const wanted = late >= from && late < to && (!needs || keeps(state, needs)) && (!season || seasonOf(day).id === season) && (oil || !out);
      image.setAlpha(wanted ? Math.min(1, gloom * 1.25) : 0);
    }
    for (const candle of this.candles) candle.setAlpha(out ? gloom : 0);
    this.stage.lit?.setAlpha(out ? 0 : Math.min(1, gloom * 1.3) * (late < 1380 ? 1 : late < 1440 ? 0.6 : 0.22));
    this.stage.celebrate(PROUD.has(festivalOn(day)?.id ?? '') && minute > EVENING - 40 && !out);
    const noon = Math.max(0, 1 - Math.abs(minute - 740) / 190);
    this.sun.setAlpha(noon * sky.sun);
    this.flood = floodAt(day, minute);
    this.water.setAlpha(Math.min(0.86, this.flood * 1.5));
    this.ripples.setVisible(this.flood > 0.12);
    if (minute >= 1140 && minute < 1290) this.smoke.start();
    else this.smoke.stop();
  }

  update(dt: number, wading: readonly Phaser.GameObjects.Image[]): void {
    this.clock += dt;
    this.wade(wading);
    this.ripples.setPosition(Math.sin(this.clock * 0.7) * 3, 0).setAlpha(this.flood * (0.55 + 0.2 * Math.sin(this.clock * 1.9)));
    if ((this.sparkIn -= dt) > 0) return;
    const { day, minuteOfDay } = this.world.state;
    this.sparkIn = 2 + Math.random() * 7;
    if (wetness(day, minuteOfDay) > 0.3 && !powerCut(day, minuteOfDay)) this.fizz();
  }

  /** Rain, a bad joint and forty years of tape. */
  private fizz(): void {
    const { x, y } = place(JOINTS[Math.floor(Math.random() * JOINTS.length)]);
    if (!this.scene.cameras.main.worldView.contains(x, y)) return;
    this.spark.setPosition(x, y).setVisible(true);
    this.world.audio.cue('sparkler', { volume: 0.05, rate: 1.7 });
    for (let i = 0; i < 6; i++) this.scene.time.delayedCall(i * 60, () => this.spark.setFrame('spark:' + i % 3).setVisible(i % 2 === 0));
  }

  /** Deep water starts at everybody's knees, so each pair of legs gets its own piece of it. */
  private wade(actors: readonly Phaser.GameObjects.Image[]): void {
    const deep = this.flood > 0.75 ? 2 : this.flood > 0.4 ? 1 : 0;
    const wet = this.flood > 0.16 ? actors.filter(({ visible }) => visible) : [];
    for (const [i, { x, y, depth, displayWidth }] of wet.entries()) {
      this.wades[i] ??= this.scene.add.image(0, 0, LANE_ATLAS, 'wade:0').setOrigin(0.5, 0.85);
      this.wades[i].setFrame('wade:' + deep).setOrigin(0.5, 0.85).setPosition(x, y + 1 + Math.sin(this.clock * 3 + i) * 0.6).setDepth(depth + 0.5)
        .setScale(Math.max(1, displayWidth / 26), 1).setVisible(true);
    }
    for (const image of this.wades.slice(wet.length)) image.setVisible(false);
  }
}
