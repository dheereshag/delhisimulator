import type { ActId } from '../act.ts';
import { ABROAD } from '../abroad/index.ts';
import type { Act, ActStage } from '../stage.ts';
import { Busk } from './busk.ts';
import { Clay } from './clay.ts';
import { Dance } from './dance.ts';
import { Eat } from './eat.ts';
import { Flyer } from './flyer.ts';
import { Portrait } from './portrait.ts';
import { Row } from './row.ts';
import { Sketch } from './sketch.ts';
import { Weave } from './weave.ts';

export const ACTS: Readonly<Record<ActId, new (stage: ActStage) => Act>> = { eat: Eat, weave: Weave, flyer: Flyer, portrait: Portrait, busk: Busk, row: Row, sketch: Sketch, dance: Dance, clay: Clay, ...ABROAD };
