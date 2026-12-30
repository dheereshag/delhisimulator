import { registerAtlas } from '../art/landmarks/atlas.ts';
import { pieces } from '../art/landmarks/index.ts';
import { pillarSign, trainShade } from '../art/landmarks/station.ts';
import { PIERS } from '../city/layout.ts';
import { MetroLine, pillarName } from './landmarks/line.ts';
import { CITY_ATLAS, Props } from './landmarks/props.ts';
import type { System, World } from './world.ts';

function pillarSigns() {
  return Object.fromEntries(PIERS.map((_, i) => [pillarName(i), pillarSign(Number(pillarName(i).split('-')[1]))]));
}

/** The buildings, gardens and railway beyond the market. */
export function createLandmarks(world: World): System {
  let props: Props;
  let line: MetroLine;
  return {
    create() {
      registerAtlas(world.scene, CITY_ATLAS, { ...pieces, ...pillarSigns(), 'train-shade': trainShade });
      props = new Props(world);
      line = new MetroLine(world);
    },
    update(dt) {
      props.update(dt);
      line.update(dt);
    },
    time: () => props.changeDay(),
    light: () => props.light(),
  };
}
