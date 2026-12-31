import type Phaser from 'phaser';
import { place } from '../../art/gali/plan.ts';
import { DEPTH_AIR } from '../depth.ts';
import { stageAt } from '../../places.ts';
import type { Point } from '../world.ts';
import type { Act, Light, Party } from './party.ts';
import { ember } from './sparks.ts';
import { FESTIVAL_ATLAS } from './show.ts';

const along = (from: Point, to: Point, count: number): Point[] =>
  Array.from({ length: count }, (_, i) => ({ x: from.x + (to.x - from.x) * i / (count - 1), y: from.y + (to.y - from.y) * i / (count - 1) }));

/** Down the inner lane, round the corner and along to Kanta's step, in the order in which he meets them. */
const ROW: readonly Point[] = [
  ...along({ x: 104, y: 176 }, { x: 150, y: 176 }, 2), ...along({ x: 226, y: 176 }, { x: 410, y: 176 }, 7),
  ...along({ x: 434, y: 200 }, { x: 434, y: 326 }, 5), ...along({ x: 462, y: 378 }, { x: 536, y: 378 }, 4), ...along({ x: 630, y: 378 }, { x: 700, y: 378 }, 3),
].map(place);

const REACH = 15;
/** Wind comes every so often, says so first, and does not stay. */
const GUST = { every: 9, warning: 1.1, blows: 1.5 } as const;
const STILL = 8;

interface Lamp { at: Point; image: Phaser.GameObjects.Image; light: Light; lit: boolean }

/** Every clay lamp in the lane, whoever is lighting them. */
export class Lamps {
  readonly all: Lamp[];
  private clock = 0;

  constructor(private readonly party: Party, lit: boolean) {
    this.all = ROW.map(at => ({ at, lit, image: party.put('lamp', at, { shadow: false, frame: Number(lit) }), light: party.light(at.x, at.y - 5, 0.34, { tint: 0xffa63d, strength: 0.95, burning: lit }) }));
  }

  get left(): number { return this.all.filter(({ lit }) => !lit).length; }
  near({ x, y }: Point): Lamp | undefined { return this.all.find(({ at }) => Math.hypot(at.x - x, at.y - y) < REACH); }

  nearest({ x, y }: Point, lit: boolean): Point | undefined {
    const far = ({ at }: Lamp): number => Math.hypot(at.x - x, at.y - y);
    return this.all.filter(lamp => lamp.lit === lit).sort((a, b) => far(a) - far(b))[0]?.at;
  }

  light(lamp: Lamp): void {
    lamp.lit = lamp.light.burning = true;
    this.party.show.flash({ x: lamp.at.x, y: lamp.at.y - 4 }, 0xffb84a, 0.9, 0.7, 0.6);
    this.party.show.glow(...Array.from({ length: 5 }, () => ember(lamp.at.x, lamp.at.y, 0.35)));
    this.party.relight();
  }

  /** Flames lean with the wind, and none of them is ever quite still. */
  update(dt: number, wind = 0): void {
    this.clock += dt;
    for (const [i, { image, lit, light }] of this.all.entries()) {
      if (!lit) continue;
      image.setFrame(`lamp:${wind > 0 ? 2 : 1 + Math.floor(this.clock * 4 + i * 0.7) % 2}`);
      light.image.setScale(0.34 + 0.03 * Math.sin(this.clock * 7 + i * 2) - 0.08 * wind);
    }
  }
}

/** From one to the next with a taper, and standing still for the wind. */
export class Lighting implements Act {
  private readonly taper: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;
  private burning = true;
  private wind: number = GUST.every;
  private last: Point;
  private clock = 0;
  private notes = 0;

  constructor(private readonly party: Party, private readonly lamps: Lamps, private readonly done: () => void) {
    const { scene, player } = party.world;
    this.taper = scene.add.image(player.x, player.y, FESTIVAL_ATLAS, 'taper:0').setOrigin(0.5, 1).setDepth(DEPTH_AIR - 3);
    this.glow = party.world.glow(player.x, player.y, 0.5, { tint: 0xffb04a, always: true });
    this.last = { x: player.x, y: player.y };
  }

  private get blowing(): boolean { return this.wind < 0; }

  update(dt: number): void {
    const { world } = this.party;
    if (stageAt(world.player.x, world.player.y) !== 'gali' || world.state.riding) return this.leave();
    this.clock += dt;
    this.blow(dt);
    const near = this.lamps.near(world.player);
    if (near && this.burning && !near.lit) this.touch(near);
    if (near?.lit && !this.burning && !this.blowing) this.relight();
    this.carry();
    this.lamps.update(0, this.blowing ? 1 : 0);
    this.party.track('festival-lamps', { title: this.burning ? 'Light every lamp' : 'Back to a burning lamp', icon: 'festival-lamp', order: 1, progress: 1 - this.lamps.left / this.lamps.all.length, detail: this.wind < GUST.warning ? 'Wind. Stand still.' : `${this.lamps.left} to go`, target: this.lamps.nearest(world.player, !this.burning) });
    if (!this.lamps.left) {
      this.party.end();
      this.done();
    }
  }

  private touch(lamp: Lamps['all'][number]): void {
    this.lamps.light(lamp);
    this.party.world.audio.cue('tick', { volume: 0.1, rate: 0.8 + (this.notes++ % 8) * 0.1 });
  }

  private relight(): void {
    this.burning = true;
    this.party.world.audio.cue('sparkler', { volume: 0.05, rate: 1.4 });
  }

  /** A warning, and then the thing itself, which only takes the flame of somebody who is walking. */
  private blow(dt: number): void {
    const before = this.wind;
    const { world } = this.party;
    const moved = Math.hypot(world.player.x - this.last.x, world.player.y - this.last.y) / Math.max(dt, 0.001);
    this.last = { x: world.player.x, y: world.player.y };
    this.wind -= dt;
    if (before >= GUST.warning && this.wind < GUST.warning) world.audio.cue('whoosh', { volume: 0.12, rate: 0.6 });
    // Before the first lamp burns there would be nothing to ask for a light.
    if (this.blowing && this.burning && moved > STILL && this.lamps.left < this.lamps.all.length) {
      this.burning = false;
      world.audio.cue('pop', { volume: 0.05, rate: 0.6 });
      world.speak('Out. I will ask one of the others for a light.', 2400);
    }
    if (this.wind < -GUST.blows) this.wind = GUST.every * (0.8 + Math.random() * 0.5);
  }

  private carry(): void {
    const { x, y } = this.party.world.player;
    const lean = this.wind < GUST.warning ? 2 : Math.floor(this.clock * 5) % 2;
    this.taper.setPosition(Math.round(x) + 9, Math.round(y) - 7).setFrame(`taper:${this.burning ? lean : 3}`);
    this.glow.setPosition(x + 9, y - 18).setAlpha(this.burning ? 0.5 + 0.05 * Math.sin(this.clock * 9) : 0);
  }

  /** Whatever is burning goes on burning. The rest waits for him. */
  private leave(): void {
    this.party.end();
    this.party.world.speak('The other lamps can wait a minute. They have nowhere to be.', 2800);
  }

  stop(): void {
    this.taper.destroy();
    this.glow.destroy();
    this.party.track('festival-lamps', null);
  }
}
