import { FIRST_CUT, place } from '../../../art/gali/plan.ts';
import { stageAt } from '../../../places.ts';
import type { Point } from '../../world.ts';
import type { Body } from '../people.ts';

/** Along the houses, round the first corner, and down until nobody can see him any more. */
const CORNER = FIRST_CUT[0] + 13;
const WAY_OUT = [place({ x: CORNER, y: 172 }), place({ x: CORNER, y: 330 })];
/** Anywhere else simply along the pavement. */
const wayFrom = ({ x, y }: Point): Point[] => stageAt(x, y) === 'gali' ? WAY_OUT : [{ x: x + 170, y }];

/** Whoever has finished at the gate walks away from it, with his knees or his bag. */
export class Goodbye {
  private readonly leaving = new Set<Body>();

  wave(man: Body): void {
    this.leaving.add(man.go(wayFrom(man), () => this.gone(man)));
  }

  private gone(man: Body): void {
    this.leaving.delete(man);
    man.destroy();
  }

  update(dt: number): void {
    for (const man of [...this.leaving]) man.update(dt);
  }

  destroy(): void {
    for (const man of [...this.leaving]) this.gone(man);
  }
}
