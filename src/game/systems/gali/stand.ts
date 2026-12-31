import { bikes } from '../../art/gali/bikes.ts';
import { standPieces } from '../../art/gali/stand.ts';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { BAYS } from '../../life/stand.ts';
import type { World } from '../world.ts';
import { LANE_ATLAS } from './actor.ts';

const ATLAS = 'lane-stand';
const LEFT = BAYS[0].x - 27;
const TOP = 309;
/** Shabnam’s other one, which only goes out for weddings. */
const NEIGHBOUR = { bike: 'bike-cream', x: LEFT + 9, y: BAYS[0].y } as const;

/** Where Lane No. 9 leaves its scooters: three bays on the footpath, a sign, and nothing that a wheel could catch on. */
export function buildStand({ scene, shadow }: World): void {
  registerAtlas(scene, ATLAS, standPieces);
  scene.add.image(LEFT, TOP, ATLAS, 'bays:0').setOrigin(0).setDepth(2.2);
  const sign = scene.add.image(LEFT + 66, 311, ATLAS, 'sign:0').setOrigin(0.5, 1).setDepth(311);
  shadow(sign);
  const { bike, x, y } = NEIGHBOUR;
  shadow(scene.add.image(x, y, LANE_ATLAS, `${bike}:1`).setOrigin(0.5, bikes[bike].originY).setDepth(y));
}
