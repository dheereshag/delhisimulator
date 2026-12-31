import type { Point } from '../world.ts';
import { Grid } from './farm/grid.ts';
import { Inspector } from './farm/inspector.ts';
import { Pumps } from './farm/pumps.ts';
import { Sale } from './farm/sale.ts';
import type { Land, Part } from './land.ts';

/** Fields to buy, water to bring to them, and the electricity that brings it. */
export function farmland(land: Land): Part {
  const [sale, pumps, grid, inspector] = [new Sale(land), new Pumps(land), new Grid(land), new Inspector(land)];
  return {
    refresh() {
      sale.refresh();
      pumps.refresh();
      grid.refresh();
      inspector.refresh();
    },
    update(dt) {
      pumps.update(dt);
      grid.update(dt);
      inspector.update(dt);
    },
    inTheWay: (): readonly Point[] => inspector.inTheWay(),
    leave() {
      pumps.leave();
      inspector.leave();
    },
    destroy() {
      pumps.destroy();
      inspector.destroy();
    },
  };
}
