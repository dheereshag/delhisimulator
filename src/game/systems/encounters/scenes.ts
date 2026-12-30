import type { EncounterId } from '../../life/encounters.ts';
import { animals } from './animals.ts';
import { money } from './money.ts';
import { play } from './play.ts';
import { road } from './road.ts';
import type { Scene } from './scene.ts';
import { talk } from './talk.ts';

/** Every plan in life/encounters.ts and what it looks like. */
export const SCENES = { ...money, ...animals, ...play, ...road, ...talk } as Readonly<Record<EncounterId, Scene>>;
