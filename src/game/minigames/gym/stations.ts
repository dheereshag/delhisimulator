import type { StationId } from '../../life/gym/training.ts';
import { Battle } from './battle.ts';
import { Bench } from './bench.ts';
import { Cable } from './cable.ts';
import { Cycle } from './cycle.ts';
import { Deadlift } from './deadlift.ts';
import type { Drill, Setup } from './drill.ts';
import { Plank } from './plank.ts';
import { Rope } from './rope.ts';
import { Row } from './row.ts';
import { Spot } from './spot.ts';
import { Squat } from './squat.ts';
import { Treadmill } from './treadmill.ts';

/** Everything that can be done on a gym floor, and one thing that is done for somebody else. */
export type MoveId = StationId | 'spot';

export const DRILLS: Record<MoveId, new (setup: Setup) => Drill> = {
  bench: Bench, squat: Squat, deadlift: Deadlift, cable: Cable, row: Row, treadmill: Treadmill, cycle: Cycle, rope: Rope, battle: Battle, plank: Plank, spot: Spot,
};

/** How many make a set, where that is not simply how heavy it is. */
const GOALS: Partial<Record<MoveId, (load: number, reps: number) => number>> = {
  deadlift: (_, reps) => Math.min(6, reps), row: () => 11, treadmill: () => 50, cycle: load => load > 4 ? 4 : 3, rope: load => 22 + 4 * load, battle: () => 44, plank: load => load, spot: () => 5,
};

export const goalOf = (move: MoveId, load: number, reps: number): number => GOALS[move]?.(load, reps) ?? reps;
