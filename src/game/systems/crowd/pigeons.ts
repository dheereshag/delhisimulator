import { isSunday } from '../../simulation.ts';
import { DEPTH_CEILING } from '../depth.ts';
import type { Point } from '../world.ts';
import type { Figure } from './figure.ts';
import { between, type Life, type Street } from './street.ts';

interface Site extends Point { rx: number; ry: number; birds: number; on?: 'weekdays' }

/** Open ground where somebody once dropped some grain. */
const SITES: readonly Site[] = [
  { x: 1232, y: 1891, rx: 34, ry: 7, birds: 11 }, { x: 1452, y: 1348, rx: 16, ry: 12, birds: 9 }, { x: 566, y: 1236, rx: 30, ry: 12, birds: 9 },
  { x: 1262, y: 776, rx: 34, ry: 9, birds: 8, on: 'weekdays' }, { x: 946, y: 1889, rx: 22, ry: 6, birds: 7 }, { x: 1444, y: 1872, rx: 14, ry: 6, birds: 7 },
];

const SCARED = { walking: 32, riding: 66 } as const;
const BRAVE = 95;
const HEIGHT = 78;
const ORBIT = { x: 105, y: 42 } as const;

interface Bird extends Point { homeX: number; homeY: number; lift: number; vx: number; vy: number; right: boolean; wait: number; peck: number }

/** A flock that eats, bursts, wheels round twice to make its point, and comes back. */
export class Pigeons implements Life {
  private readonly street: Street;
  private readonly site: Site;
  private readonly birds: Bird[];
  private readonly figures: Figure[] = [];
  private flown = 0;
  private flying = false;
  private landing = false;

  static everywhere(street: Street): Pigeons[] {
    return SITES.map(site => new Pigeons(street, site));
  }

  constructor(street: Street, site: Site) {
    this.street = street;
    this.site = site;
    this.birds = Array.from({ length: site.birds }, () => ({ x: 0, y: 0, homeX: 0, homeY: 0, lift: 0, vx: 0, vy: 0, right: Math.random() < 0.5, wait: 0, peck: Math.random() * 9 }));
    for (const bird of this.birds) this.settle(bird, true);
  }

  private settle(bird: Bird, now = false): void {
    const [angle, far] = [between(0, Math.PI * 2), Math.sqrt(Math.random())];
    bird.homeX = this.site.x + Math.cos(angle) * far * this.site.rx;
    bird.homeY = this.site.y + Math.sin(angle) * far * this.site.ry;
    if (now) [bird.x, bird.y, bird.lift] = [bird.homeX, bird.homeY, 0];
  }

  update(dt: number): void {
    const { street, figures } = this;
    const taken = this.site.on === 'weekdays' && isSunday(street.world.state.day);
    const awake = !taken && street.hour > 6 && street.hour < 18.75 && street.sky.rain < 0.3;
    if (!street.inView(this.site, 150) || !(awake || this.flying)) {
      if (figures.length) this.goHome();
      return;
    }
    if (!figures.length) figures.push(...street.wardrobe.take(this.birds.length));
    this.watch(dt, awake);
    for (const [i, bird] of this.birds.entries()) {
      if (this.flying) this.fly(bird, i, dt);
      else this.eat(bird, dt);
      this.draw(bird, figures[i]);
    }
  }

  private goHome(): void {
    this.street.wardrobe.give(this.figures);
    this.flying = this.landing = false;
    for (const bird of this.birds) this.settle(bird, true);
  }

  private watch(dt: number, awake: boolean): void {
    const { street, site } = this;
    const near = street.toPlayer({ x: Math.max(site.x - site.rx, Math.min(site.x + site.rx, street.world.player.x)), y: site.y });
    if (!this.flying) {
      if (near < (street.riding ? SCARED.riding : SCARED.walking)) this.burst();
      return;
    }
    this.flown += dt;
    if (!this.landing && this.flown > 7 && (near > BRAVE || this.flown > 26) && awake) this.landing = true;
    if (!this.landing || this.birds.some(({ lift }) => lift > 0)) return;
    this.flying = this.landing = false;
  }

  private burst(): void {
    const { player, audio } = this.street.world;
    this.flying = true;
    this.landing = false;
    this.flown = 0;
    audio.cue('wings', { volume: 0.13, rate: between(0.95, 1.08) });
    for (const bird of this.birds) {
      const [dx, dy] = [bird.x - player.x, bird.y - player.y];
      const far = Math.hypot(dx, dy) || 1;
      bird.wait = far * 0.004 + Math.random() * 0.14;
      bird.vx = dx / far * between(50, 110) + between(-35, 35);
      bird.vy = dy / far * between(16, 40);
      this.settle(bird);
    }
  }

  /** Up and away, then round and round, each a little out of place, then down where it was. */
  private fly(bird: Bird, i: number, dt: number): void {
    if ((bird.wait -= dt) > 0) return;
    const turn = this.flown * 1.15 + i * 0.09;
    const goal = this.landing
      ? { x: bird.homeX, y: bird.homeY, lift: 0 }
      : { x: this.site.x + Math.cos(turn) * ORBIT.x + Math.sin(i * 7) * 22, y: this.site.y + Math.sin(turn) * ORBIT.y + Math.cos(i * 5) * 12, lift: HEIGHT + Math.sin(i * 3 + this.flown) * 12 };
    const [dx, dy] = [goal.x - bird.x, goal.y - bird.y];
    const pull = this.landing ? 2.6 : 1.7;
    bird.vx += (dx * pull - bird.vx) * Math.min(1, dt * 1.9);
    bird.vy += (dy * pull - bird.vy) * Math.min(1, dt * 1.9);
    bird.x += bird.vx * dt;
    bird.y += bird.vy * dt;
    const climb = this.landing ? Math.max(0, Math.hypot(dx, dy) - 5) * 0.9 : goal.lift;
    bird.lift += (climb - bird.lift) * Math.min(1, dt * (this.landing ? 4 : 1.8));
    if (Math.abs(bird.vx) > 4) bird.right = bird.vx > 0;
    if (this.landing && Math.hypot(dx, dy) < 6 && bird.lift < 2) [bird.x, bird.y, bird.lift] = [bird.homeX, bird.homeY, 0];
  }

  private eat(bird: Bird, dt: number): void {
    bird.peck += dt;
    if (bird.peck < 4) return;
    bird.peck = Math.random() * 3;
    const hop = between(-7, 7);
    if (Math.abs(bird.x + hop - this.site.x) < this.site.rx) bird.x += hop;
    bird.right = hop > 0;
  }

  private draw(bird: Bird, figure: Figure): void {
    const aloft = bird.lift > 1;
    const beat = Math.floor((this.street.now + bird.homeX) * 11) % 2;
    const frame = aloft ? 2 + beat : bird.peck % 1.1 > 0.7 ? 1 : 0;
    figure.show({
      frame: `pigeon:${frame}`, x: Math.round(bird.x), y: Math.round(bird.y), lift: Math.round(bird.lift), flip: !bird.right, shade: 8,
      depth: bird.lift > 18 ? DEPTH_CEILING + 7 : bird.y,
    });
  }
}
