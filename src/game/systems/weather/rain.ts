import { RAIN_SIZES, SLANTS } from '../../art/weather.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { World } from '../world.ts';
import type { Climate, Part } from './climate.ts';
import { between, Flock } from './flock.ts';
import { openAir } from './openAir.ts';

const DROPS = 640;
const SPLASHES = 130;
const SPLASH_FRAME = 0.055;
/** How far above its landing point a drop appears, and pixels a second for each size. */
const FALL = [90, 210] as const;
const SPEED = [250, 340, 430] as const;

interface Drop { x: number; y: number; ground: number; size: number }
interface Splash { x: number; y: number; age: number }

/** Drops fall to a point on the ground in the world, so the rain stays put while the camera moves. */
export class Rain implements Part {
  private readonly drops: Drop[] = [];
  private readonly splashes: Splash[] = [];
  private readonly air: Flock;
  private readonly ground: Flock;
  private nextSplash = 0;
  /** Where the top of the picture was when it last rained. */
  private top = 0;

  constructor({ scene }: World) {
    this.air = new Flock(scene, DROPS, DEPTH_AIR + 2);
    this.ground = new Flock(scene, SPLASHES, 2.4);
    for (let i = 0; i < DROPS; i++) this.drops.push({ x: 0, y: 1, ground: 0, size: 0 });
    for (let i = 0; i < SPLASHES; i++) this.splashes.push({ x: 0, y: 0, age: 1 });
  }

  update(dt: number, climate: Climate): void {
    const { rain } = climate.sky;
    const falling = climate.open && rain > 0.03;
    this.air.setVisible(falling);
    this.ground.setVisible(climate.open);
    if (!climate.open) return;
    this.splash(dt);
    if (falling) this.fall(dt, climate);
  }

  private fall(dt: number, climate: Climate): void {
    const { sky: { rain, wind }, light, view } = climate;
    this.follow(view);
    // A wide window shows more street, and needs more drops to look as wet.
    const count = Math.min(DROPS, DROPS * (0.08 + 0.92 * rain) * view.w * view.h / (430 * 270));
    const lean = Math.max(-1, Math.min(1, wind / 150)) * 0.62;
    const slant = Math.round((lean / 0.62 + 1) / 2 * (SLANTS - 1));
    const alpha = (0.36 + 0.34 * rain) * (0.65 + 0.35 * light.day);
    for (let i = 0; i < DROPS; i++) {
      const drop = this.drops[i];
      if (i >= count) {
        this.air.hide(i);
        continue;
      }
      drop.y += SPEED[drop.size] * dt;
      drop.x += SPEED[drop.size] * lean * dt;
      if (drop.y >= drop.ground) this.land(drop, climate, lean);
      const x = this.wrap(drop.x, climate);
      // From the street he looks into corridors and offices, and it does not rain in there.
      if (openAir(x, drop.y)) this.air.show(i, `drop${drop.size}/${slant}`, x, drop.y, alpha);
      else this.air.hide(i);
    }
  }

  /** After a fade he is somewhere else, and the rain has to be there already instead of still falling where he was. */
  private follow({ y, h }: Climate['view']): void {
    const moved = y - this.top;
    this.top = y;
    if (Math.abs(moved) < h / 2) return;
    for (const drop of this.drops) {
      drop.y += moved;
      drop.ground += moved;
    }
  }

  private wrap(x: number, { view }: Climate): number {
    return view.x + ((x - view.x) % view.w + view.w) % view.w;
  }

  /** Splashes where it fell and starts the next one somewhere above the street in view. */
  private land(drop: Drop, climate: Climate, lean: number): void {
    const { view, sky } = climate;
    const x = this.wrap(drop.x, climate);
    if (drop.ground > view.y && drop.ground < view.y + view.h && openAir(x, drop.ground)) {
      Object.assign(this.splashes[this.nextSplash], { x, y: drop.ground, age: 0 });
      this.nextSplash = (this.nextSplash + 1) % SPLASHES;
    }
    drop.size = Math.min(RAIN_SIZES.length - 1, Math.floor(between(0, 0.9) + sky.rain * 2));
    drop.ground = view.y + between(0, view.h + 40);
    drop.y = drop.ground - between(...FALL);
    drop.x = view.x + between(0, view.w) - lean * (drop.ground - drop.y) / 2;
  }

  private splash(dt: number): void {
    this.splashes.forEach((splash, i) => {
      const frame = Math.floor((splash.age += dt) / SPLASH_FRAME);
      if (frame > 2) this.ground.hide(i);
      else this.ground.show(i, `splash/${frame}`, splash.x, splash.y, 0.75);
    });
  }
}
