import { place, type Spot } from '../../art/enclave/plan.ts';
import type { StrollerId } from '../../art/enclave/people.ts';
import { dressedUp } from '../../life/enclave/wardrobe.ts';
import type { World } from '../world.ts';
import { Figure } from './figure.ts';

interface Walk { who: StrollerId; dog?: 'dog-biscuit' | 'dog-senator'; from: number; to: number; pace: number; path: readonly Spot[] }

const north = (...xs: number[]): Spot[] => xs.map(x => ({ x, y: 203 }));
const south = (...xs: number[]): Spot[] => xs.map(x => ({ x, y: 287 }));

/** Loops, always the same ones, at the hours the doctor recommended. */
const WALKS: readonly Walk[] = [
  { who: 'linen', dog: 'dog-biscuit', from: 360, to: 1290, pace: 20, path: [...north(600, 1240), ...south(1240, 600)] },
  { who: 'blazer', dog: 'dog-senator', from: 420, to: 1320, pace: 17, path: [...south(1480, 1010), { x: 965, y: 300 }, { x: 965, y: 372 }, { x: 836, y: 372 }, { x: 836, y: 287 }, ...south(1480)] },
  { who: 'runner', from: 320, to: 620, pace: 78, path: [...north(150, 1740), ...south(1740, 360), ...north(360)] },
  { who: 'tennis', from: 900, to: 1200, pace: 30, path: [...north(1640, 700), ...south(700, 1640)] },
];
const REMARKS = {
  plain: ['Is the lift working?', 'Oh! I thought you were with the parcels.', 'Good. Somebody has come about the fountain.', 'You must be new. Which house do you clean?'],
  dressed: ['We must have you over. Which house are you, again?', 'Dreadful air today. We had it changed twice.', 'Lovely to see you. It has been far too long.', 'You were so right about the committee.'],
} as const;
const HUSH = 14;
const NEAR = 30;
const LEAD = 15;

interface Stroller { walk: Walk; figure: Figure; dog: Figure | null }

/** People with nothing to do, doing it on time. */
export class Strollers {
  private readonly all: Stroller[];
  private hush = 6;
  private said = 0;

  constructor(private readonly world: World) {
    this.all = WALKS.map(walk => {
      const at = place(walk.path[0]);
      return { walk, figure: new Figure(world, walk.who, at).show(false), dog: walk.dog ? new Figure(world, walk.dog, at, true).show(false) : null };
    });
    this.settle();
  }

  settle(): void {
    const { minuteOfDay } = this.world.state;
    for (const each of this.all) {
      const out = minuteOfDay >= each.walk.from && minuteOfDay < each.walk.to;
      if (out && !each.figure.walking) this.round(each);
      each.figure.show(out);
      each.dog?.show(out);
    }
  }

  private round(each: Stroller): void {
    each.figure.go([...each.walk.path, each.walk.path[0]], each.walk.pace, () => this.round(each));
  }

  update(dt: number): void {
    this.hush -= dt;
    for (const { figure, dog } of this.all) {
      if (!figure.at.visible) continue;
      figure.update(dt);
      if (dog) this.lead(figure, dog, dt);
      if (this.hush <= 0 && this.world.free && Math.hypot(this.world.player.x - figure.at.x, this.world.player.y - figure.at.y) < NEAR) this.remark(figure);
    }
  }

  /** The dog decides, and the owner is told. */
  private lead(owner: Figure, dog: Figure, dt: number): void {
    const { x, y } = owner.at;
    const ahead = owner.facing === 'left' ? -LEAD : LEAD;
    if (Math.hypot(x + ahead - dog.at.x, y + 2 - dog.at.y) > 60) dog.put({ x: x + ahead, y: y + 2 });
    if (!dog.walking || Math.hypot(x + ahead - dog.at.x, y + 2 - dog.at.y) > 8) {
      const [left, top] = [place({ x: 0, y: 0 }).x, place({ x: 0, y: 0 }).y];
      dog.go([{ x: x + ahead * 1.3 - left, y: y + 2 - top }], 40);
    }
    dog.update(dt);
  }

  private remark(figure: Figure): void {
    const lines = REMARKS[dressedUp(this.world.state) ? 'dressed' : 'plain'];
    this.hush = HUSH;
    this.world.shout(lines[this.said++ % lines.length], figure.at, 'A resident');
  }
}
