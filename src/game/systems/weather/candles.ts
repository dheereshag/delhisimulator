import Phaser from 'phaser';
import { balconyWindows } from '../../art/shops.ts';
import { SHOP_HOURS } from '../../config.ts';
import { stageAt } from '../../places.ts';
import { powerCut } from '../../weather.ts';
import type { Point, World } from '../world.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Climate, Part } from './climate.ts';
import { between, Flock, inside } from './flock.ts';

/** From the feet of whatever has a counter to the candle on it. */
const COUNTERS: Record<string, Point> = {
  'shop-general': { x: -6, y: -17 }, 'shop-sweets': { x: 6, y: -17 }, 'shop-mobile': { x: -4, y: -15 }, 'shop-salon': { x: 10, y: -19 },
  'shop-tailor': { x: -4, y: -16 }, 'tea-stall': { x: 9, y: -21 }, barrow: { x: 14, y: -17 },
};
/** Seconds of darkness before somebody finds the matches. */
const MATCHES = [2, 16] as const;
const LIGHTING = 0.8;
const MOST = 48;

interface Candle extends Point { counter: boolean; seed: number; litAt: number }

function candlesIn(scene: Phaser.Scene): Candle[] {
  const candles: Candle[] = [];
  const add = (x: number, y: number, counter: boolean): void => { candles.push({ x: Math.round(x), y: Math.round(y), counter, seed: between(0, 9), litAt: between(...MATCHES) }); };
  for (const child of scene.children.list) {
    if (!(child instanceof Phaser.GameObjects.Image) || stageAt(child.x, child.y)) continue;
    const name = child.texture.key.replace(/-shut$/, '');
    const counter = COUNTERS[name];
    if (counter) add(child.x + counter.x, child.y + counter.y, true);
    for (const pane of balconyWindows(name)) add(child.x + pane.x + 5 + (candles.length % 3) * 3, child.y + pane.y + 12, false);
  }
  return candles;
}

/** When the power goes, the street finds its matches and lights up again, one small flame at a time. */
export class Candles implements Part {
  private readonly world: World;
  private readonly halos: Flock;
  private readonly flames: Flock;
  private candles: Candle[] | null = null;
  private darkFor = 0;
  private age = 0;

  constructor(world: World) {
    this.world = world;
    this.halos = new Flock(world.scene, MOST, DEPTH_GLOW, Phaser.BlendModes.ADD);
    this.flames = new Flock(world.scene, MOST, DEPTH_GLOW + 1);
  }

  update(dt: number, { light, view, stage, outdoors }: Climate): void {
    const { state } = this.world;
    const dark = outdoors && !stage && light.lamps > 0.5 && powerCut(state.day, state.minuteOfDay);
    this.halos.setVisible(dark);
    this.flames.setVisible(dark);
    if (!dark) return void (this.darkFor = 0);
    this.candles ??= candlesIn(this.world.scene);
    this.age += dt;
    this.darkFor += dt;
    const open = state.minuteOfDay >= SHOP_HOURS.open && state.minuteOfDay < SHOP_HOURS.close;
    let used = 0;
    for (const candle of this.candles) {
      const lit = Math.min(1, (this.darkFor - candle.litAt) / LIGHTING);
      if (lit > 0 && used < MOST && (open || !candle.counter) && inside(view, candle.x, candle.y, 40)) this.burn(used++, candle, lit);
    }
    for (let i = used; i < MOST; i++) {
      this.halos.hide(i);
      this.flames.hide(i);
    }
  }

  private burn(i: number, { x, y, counter, seed }: Candle, lit: number): void {
    const flicker = 0.8 + 0.12 * Math.sin(this.age * 7 + seed * 5) + 0.08 * Math.sin(this.age * 19 + seed);
    this.halos.show(i, counter ? 'halo/1' : 'halo/0', x, y + 24, lit * flicker);
    this.flames.show(i, `candle/${Math.floor(this.age * 6 + seed) % 3}`, x, y, lit);
  }
}
