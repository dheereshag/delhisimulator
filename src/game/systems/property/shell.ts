import { dwellingOf, LEVEL, type Dwelling } from '../../art/homes/plan.ts';
import { STAGES } from '../../places.ts';
import type { MarketId } from '../../life/property.ts';
import { Clutter } from '../garage/props.ts';
import type { Point, World } from '../world.ts';
import type { Interiors } from './interiors.ts';

export const dwelling = (home: MarketId): Dwelling => dwellingOf(home)!;

/** A point inside a home, measured from the left of its stage and from the foot of the back wall. */
export function inside(home: MarketId, x: number, y: number): Point {
  const [left, top] = STAGES[home].rect;
  return { x: left + x, y: top + LEVEL.floor + y };
}

const FITTED = ['window-view', 'window-frame', 'kitchen'] as const;

/** A home that he does not live in: walls, a window and a cooker, and nothing that belongs to anybody. */
export function empty(world: World, interiors: Interiors, home: MarketId): Clutter {
  const clutter = new Clutter(world);
  const { props, shell } = dwelling(home);
  interiors.show(home);
  for (const [x, y, w, h] of shell) clutter.wall(x, y, w, h);
  for (const [i, name] of FITTED.entries()) {
    const { x, y } = props[name];
    const depth = name === 'kitchen' ? y : 1 + i / 1000;
    clutter.image(world.scene.add.image(x, y, name, 0).setOrigin(0.5, 1).setDepth(depth));
  }
  return clutter;
}
