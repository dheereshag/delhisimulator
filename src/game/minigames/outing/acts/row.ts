import type Phaser from 'phaser';
import { HEADINGS, lakeSprites } from '../../../art/trips/oarsmen.ts';
import { mixColor } from '../../../light.ts';
import { registerSprite } from '../../../textures.ts';
import { Oars, WATER, type Floating, type OarEvent } from '../rules/oars.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
/** What grows beside the water: how far from it, and where along it. The same again after every lap. */
const BANK = [['neem', -34, 40], ['bush', -22, 120], ['gold', -72, 190], ['grey', 40, 80], ['bush', 24, 170], ['neem', 76, 250], ['lamp', 22, 300], ['dusty', -40, 330], ['bush', -80, 90], ['gold', 82, 20]] as const;
const LAP = 390;
const WET = ['A duck has given way to me. It did not look happy about it.', 'Sorry! Sorry. I am new.', 'They were proposing. They have started again.'];

/** Across the lake to the pavilion, before the boatman rings his bell. */
export class Row implements Act {
  private readonly oars = new Oars(Math.random);
  private readonly water: Phaser.GameObjects.Graphics;
  private readonly boat: Image;
  private readonly rower: Image;
  private readonly blades: Record<'left' | 'right', Image>;
  private readonly floats: Image[];
  private readonly bank: Image[];
  private readonly goal: Image;
  private readonly spray: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly left: number;
  private readonly foot: number;
  private readonly tones: readonly [number, number, number];

  constructor(private readonly stage: ActStage) {
    const { scene, w, h } = stage;
    this.left = Math.round((w - WATER.w) / 2);
    this.foot = h - 84;
    for (const [key, sprite] of Object.entries(lakeSprites)) registerSprite(scene, 'outing-' + key, sprite);
    const night = (color: number): number => mixColor(color, 0x142040, stage.dark * 0.6);
    this.tones = [night(0x4f8a94), night(0x6fa8ac), night(0x5f8f4e)];
    this.water = scene.add.graphics();
    this.bank = BANK.map(([piece], i) => stage.image('trips-hauzkhas', 0, 0, 12 + i / 100, piece + ':0'));
    this.goal = scene.add.image(w / 2, 0, 'outing-pavilion').setOrigin(0.5, 1).setDepth(3);
    this.floats = this.oars.floating.map(({ kind }) => scene.add.image(0, 0, `outing-${kind === 'boat' ? 'other' : kind}`).setDepth(kind === 'lily' ? 4 : 6));
    this.blades = { left: scene.add.image(0, 0, 'outing-oar').setOrigin(0, 0.5).setFlipX(true).setDepth(9), right: scene.add.image(0, 0, 'outing-oar').setOrigin(0, 0.5).setDepth(9) };
    this.boat = scene.add.image(0, 0, 'outing-boat', 4).setDepth(10);
    this.rower = stage.me(0, 0, 11, 0);
    this.spray = scene.add.particles(0, 0, 'outing-drop', { speed: { min: 14, max: 60 }, angle: { min: 200, max: 340 }, gravityY: 160, lifespan: 420, alpha: { start: 0.9, end: 0 }, emitting: false }).setDepth(FRONT);
    stage.press('A LEFT', () => this.pull('left'));
    stage.press('D RIGHT', () => this.pull('right'));
    stage.audio.bed('birds', 0.09);
    stage.say('Left, right, left. The left one turns you right. Do not think about it.', w / 2, 100, 3.6);
    this.draw();
  }

  private pull(side: 'left' | 'right'): void {
    const { stage, boat } = this;
    if (this.oars.over) return;
    const event = this.oars.pull(side);
    stage.audio.cue('splash', { volume: event === 'crab' ? 0.14 : 0.06, rate: event === 'crab' ? 0.8 : 1.3 });
    if (event === 'crab') stage.shout('Too soon', 'info');
    this.spray.emitParticleAt(boat.x + (side === 'left' ? -30 : 30), boat.y, event === 'crab' ? 14 : 5);
  }

  update(dt: number): void {
    for (const event of this.oars.step(dt)) this.happen(event);
    this.draw();
  }

  private happen(event: OarEvent): void {
    const { stage, oars, boat } = this;
    if (event === 'end') {
      const there = oars.at >= WATER.far;
      return stage.end({ quality: oars.quality, score: Math.round(oars.quality * 100), words: there ? `Across, with ${Math.ceil(oars.left)} seconds left` : 'There is the bell' });
    }
    if (event === 'brush') return stage.audio.cue('whoosh', { volume: 0.05, rate: 0.7 });
    stage.audio.cue(event === 'bump' ? 'groan' : 'bounce', { volume: 0.08 });
    stage.scene.cameras.main.shake(140, 0.004);
    this.spray.emitParticleAt(boat.x, boat.y - 20, 16);
    if (event === 'bump') stage.say(WET[oars.bumps % WET.length], boat.x, boat.y - 60, 2);
  }

  private onScreen(at: number): number {
    return Math.round(this.foot - (at - this.oars.at));
  }

  private draw(): void {
    const { oars, stage, boat } = this;
    const frame = Math.round(oars.turn / 13) + (HEADINGS - 1) / 2;
    boat.setPosition(this.left + Math.round(oars.x), this.foot + Math.floor(stage.clock * 1.6) % 2).setFrame(Math.max(0, Math.min(HEADINGS - 1, frame)));
    this.rower.setPosition(boat.x, boat.y + 14 + (oars.rest.left > 0.2 || oars.rest.right > 0.2 ? 2 : 0));
    this.goal.setY(this.onScreen(WATER.far) - 16);
    for (const side of ['left', 'right'] as const) {
      const sweep = oars.rest[side] / 0.34;
      this.blades[side].setOrigin(side === 'left' ? 1 : 0, 0.5).setPosition(boat.x + (side === 'left' ? -8 : 8), boat.y - 4 + Math.round(sweep * 10)).setFrame(Number(sweep > 0));
    }
    for (const [i, each] of oars.floating.entries()) this.float(this.floats[i], each);
    for (const [i, [, x, at]] of BANK.entries()) {
      const y = (at + oars.at) % LAP - 60;
      this.bank[i].setPosition(x < 0 ? this.left + x : this.left + WATER.w + x, y).setDepth(12 + y / 1000);
    }
    this.paint();
  }

  private float(image: Image, { kind, x, at, drift, hit }: Floating): void {
    const { clock } = this.stage;
    const flown = kind === 'ducks' && hit ? 60 : 0;
    image.setPosition(this.left + Math.round(x) + flown, this.onScreen(at) - flown).setFlipX(kind !== 'boat' && drift < 0);
    if (kind !== 'boat') image.setFrame(Math.floor(clock * (hit ? 8 : 1.5) + at) % 2);
  }

  /** Water between two banks, with light on it that goes the other way. */
  private paint(): void {
    const { water, left, stage: { w, h, clock }, tones: [base, light, grass], oars } = this;
    water.clear().fillStyle(base, 1).fillRect(0, 0, w, h);
    water.fillStyle(light, 0.55);
    for (let i = 0; i < 46; i++) {
      const y = ((i * 53 + oars.at) % (h + 20)) - 10;
      water.fillRect(left + (i * 71 + Math.sin(clock * 0.8 + i) * 6) % WATER.w, y, 10 + (i * 7) % 16, 1);
    }
    for (const side of [0, 1]) for (let y = -16; y < h + 16; y += 8) {
      const row = Math.floor((y - oars.at) / 8);
      const reach = left - 6 + Math.round(Math.sin(row * 0.7 + side * 2) * 6);
      const top = y + oars.at % 8;
      water.fillStyle(0x3f5a3a, 1).fillRect(side ? w - reach - 3 : 0, top, reach + 3, 8).fillStyle(grass, 1).fillRect(side ? w - reach : 0, top, reach, 8);
      if ((row * 7 + side) % 5 === 0) water.fillStyle(0x7fae5a, 1).fillRect(side ? w - reach + 6 : reach - 12, top + 2, 3, 6);
    }
  }

  view(): ReturnType<Act['view']> {
    const { left, at, bumps } = this.oars;
    return { title: 'Out on the lake', stats: [['Bell in', `${Math.ceil(left)} s`], ['To the pavilion', `${Math.max(0, Math.round((WATER.far - at) / 10))} m`], ['Apologies', String(bumps)]], hint: 'Left and right in turn: pull an oar · Twice on one side: turn' };
  }
}
