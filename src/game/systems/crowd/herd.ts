import type Phaser from 'phaser';
import { COWS, ROAM_DEPTH } from '../../city/animals.ts';
import { clearLine } from '../../city/ground.ts';
import type { Point } from '../world.ts';
import type { Figure } from './figure.ts';
import { between, type Life, type Street } from './street.ts';

interface Cow extends Point {
  coat: string;
  home: Point;
  roam: number;
  lying: boolean;
  left: number;
  goal: Point | null;
  right: boolean;
  figure: Figure | null;
  body: Phaser.Physics.Arcade.StaticBody | null;
}

const PACE = 11;
const MOO = { reach: 90, every: [18, 50] } as const;

/** They graze, they lie down, and they have never been in a hurry. Solid while they stand still. */
export class Herd implements Life {
  private readonly street: Street;
  private readonly cows: Cow[];
  private mooIn = 8;

  constructor(street: Street) {
    this.street = street;
    this.cows = COWS.map(([coat, x, y, roam], i) => ({
      coat, x, y, home: { x, y }, roam, lying: i % 2 > 0, left: between(5, 30), goal: null, right: i % 3 > 0, figure: null, body: null,
    }));
    for (const cow of this.cows) this.stand(cow);
  }

  update(dt: number): void {
    this.mooIn -= dt;
    for (const cow of this.cows) {
      if (!this.street.inView(cow, 60)) {
        if (cow.figure) this.street.wardrobe.give([cow.figure]);
        cow.figure = null;
        continue;
      }
      cow.figure ??= this.street.wardrobe.take(1)[0];
      this.live(cow, dt);
    }
  }

  private live(cow: Cow, dt: number): void {
    cow.left -= dt;
    if (cow.goal) this.walk(cow, cow.goal, dt);
    else if (cow.left <= 0) this.decide(cow);
    if (this.mooIn <= 0 && this.street.toPlayer(cow) < MOO.reach) {
      this.mooIn = between(...MOO.every);
      this.street.world.audio.cue('moo', { volume: 0.07, rate: between(0.9, 1.05) });
    }
    const { now } = this.street;
    const chewing = Math.floor(now * 1.4 + cow.home.x) % 2;
    const frame = cow.goal ? Math.floor(now * 3) % 2 : cow.lying ? 3 + chewing : (now + cow.home.y) % 9 < 6.5 ? 2 : 0;
    cow.figure!.show({ frame: `${cow.coat}:${frame}`, x: Math.round(cow.x), y: Math.round(cow.y), flip: !cow.right, shade: 38 });
  }

  private decide(cow: Cow): void {
    const { hour } = this.street;
    cow.left = between(16, 40);
    cow.lying = Math.random() < (hour > 11.5 && hour < 16 ? 0.8 : hour > 20 || hour < 5 ? 0.95 : 0.3);
    if (cow.lying || !cow.roam || Math.random() < 0.4) return;
    const goal = { x: cow.home.x + between(-cow.roam, cow.roam), y: cow.home.y + between(-cow.roam, cow.roam) * ROAM_DEPTH };
    if (!clearLine(cow, goal, 0) || this.street.toPlayer(cow) < 50) return;
    cow.goal = goal;
    if (cow.body) this.street.world.removeWall(cow.body);
    cow.body = null;
  }

  private walk(cow: Cow, goal: Point, dt: number): void {
    const [dx, dy] = [goal.x - cow.x, goal.y - cow.y];
    const far = Math.hypot(dx, dy);
    if (this.street.toPlayer(cow) < 24) return;
    if (far < 1) {
      cow.goal = null;
      return this.stand(cow);
    }
    cow.x += dx / far * Math.min(far, PACE * dt);
    cow.y += dy / far * Math.min(far, PACE * dt);
    cow.right = dx > 0;
  }

  private stand(cow: Cow): void {
    cow.body = this.street.world.addWall([cow.x - 14, cow.y - 8, 28, 7]);
  }
}
