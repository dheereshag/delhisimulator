import type { Drill } from '../../../minigames/gym/drill.ts';
import type { MoveId } from '../../../minigames/gym/stations.ts';
import { battle } from './battle.ts';
import { bench } from './bench.ts';
import { cable } from './cable.ts';
import { cycle } from './cycle.ts';
import { deadlift } from './deadlift.ts';
import { plank } from './plank.ts';
import { rope } from './rope.ts';
import { row } from './row.ts';
import type { Shot } from './shot.ts';
import { spot, squat } from './squat.ts';
import { treadmill } from './treadmill.ts';

export const SHOTS = { bench, squat, deadlift, cable, row, treadmill, cycle, rope, battle, plank, spot } as unknown as Record<MoveId, Shot<Drill>>;
