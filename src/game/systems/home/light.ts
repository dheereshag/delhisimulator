import type Phaser from 'phaser';
import { owns } from '../../life/flat.ts';
import { hasPower } from '../../simulation.ts';
import { tintImage } from '../../textures.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import type { Furnishings } from './furnish.ts';
import type { FixtureId, Layout } from './layout.ts';

type Image = Phaser.GameObjects.Image;

const BULBS = [0xff9a6a, 0xffdf80, 0x8fdcff, 0xc4f090] as const;
/** What each channel throws on the floor. */
const SCREEN = [0, 0x7fb0ff, 0x8fe08a, 0xff8ab0, 0xffc860, 0xa8e088, 0xffe8c8, 0x6fc8ff] as const;

/** Seconds. */
const LEFT_ON = 90;
/** Coloured bulbs have less to say under a tube light, and would bleach the wall together with it. */
const OUTSHONE = 0.3;

/** Lamps that he bought. They need the dark, and electricity. */
export class HomeLight {
  private readonly strings: Image[];
  private readonly lamp: Image;
  private readonly screen: Image;
  /** Which channel is on: 1 to 7, and 0 for none. */
  private channel = 0;
  private left = 0;
  private clock = 0;
  /** Everything is off already, and nobody is at home to switch it on. */
  private asleep = false;
  dark = 0;

  constructor(private readonly world: World, private readonly furniture: Furnishings, private readonly layout: Layout) {
    const { fairylights, tv } = layout.places;
    const glow = (x: number, y: number, scale: number, tint: number): Image => world.glow(x, y, scale, { tint, always: true }).setAlpha(0);
    this.strings = BULBS.map((tint, i) => glow(fairylights.x - 38 + i * 25, fairylights.y - 2, 0.42, tint));
    this.lamp = glow(layout.lamp.x + 6, layout.lamp.y + 4, 0.36, 0xffd890);
    this.screen = glow(tv.x - 2, tv.y + 14, 0.7, 0xffffff);
  }

  /** It stays on when he gets up, as in every other house, and talks to the furniture for a while. */
  play(channel: number): void {
    this.channel = channel;
    this.left = LEFT_ON;
  }

  update(dt: number): void {
    const { state } = this.world;
    this.clock += dt;
    const home = state.zone === 'room' || state.zone === 'corridor';
    if (!home && this.asleep) return;
    this.asleep = !home;
    const on = home && hasPower(state);
    if (!on || state.zone !== 'room' || (this.left -= dt) <= 0) this.channel = 0;
    const lit = on ? this.dark : 0;
    const bulbs = owns(state, 'fairylights') ? lit * (state.devices.lightOn ? OUTSHONE : 1) : 0;
    this.strings.forEach((glow, i) => glow.setAlpha(bulbs * (0.5 + 0.16 * Math.sin(this.clock * 3.5 + i * 1.7))));
    this.lamp.setAlpha(owns(state, 'lamp') ? lit * 0.6 : 0);
    this.flicker();
    this.shine('fairylights', lit > 0.4);
    this.shine('tv', this.channel > 0);
  }

  /** What makes its own light is not darkened by the night. */
  private shine(id: FixtureId, bright: boolean): void {
    const { depth, y } = this.layout.places[id];
    this.furniture.get(id)?.setDepth(bright ? DEPTH_GLOW : depth ?? y);
  }

  /** Cuts in the film, seen from the side of the room that is not watching it. */
  private flicker(): void {
    this.furniture.get('tv')?.setFrame(this.channel);
    if (!this.channel) return void this.screen.setAlpha(0);
    const cut = Math.sin(Math.floor(this.clock * 5) * 12.9898) * 0.5 + 0.5;
    tintImage(this.screen, SCREEN[this.channel]).setAlpha((0.12 + 0.3 * this.dark) * (0.65 + 0.35 * cut));
  }
}
