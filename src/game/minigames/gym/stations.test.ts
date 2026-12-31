import assert from 'node:assert/strict';
import test from 'node:test';
import { firstLoad, repsFor, STATION_IDS, strainOf } from '../../life/gym/training.ts';
import { createInitialState } from '../../simulation.ts';
import type { Battle } from './battle.ts';
import type { Bench } from './bench.ts';
import type { Cable } from './cable.ts';
import type { Cycle } from './cycle.ts';
import type { Deadlift } from './deadlift.ts';
import type { Balance, Drill, Hands, Key } from './drill.ts';
import type { Plank } from './plank.ts';
import type { Rope } from './rope.ts';
import type { Row } from './row.ts';
import type { Spot } from './spot.ts';
import type { Squat } from './squat.ts';
import { DRILLS, goalOf, type MoveId } from './stations.ts';
import type { Treadmill } from './treadmill.ts';

const DT = 1 / 60;
/** Somebody with thumbs: what he holds down, and what he taps this frame. */
type Player = (drill: never, frame: number) => { hold?: Key[]; tap?: Key[] };

const level = ({ at }: Balance): Key[] => at > 0.12 ? ['right'] : at < -0.12 ? ['left'] : [];
/** On his feet the key is where he leans to, and not which hand pushes. */
const steady = ({ at }: Balance): Key[] => at > 0.12 ? ['left'] : at < -0.12 ? ['right'] : [];
const every = (frames: number, frame: number): boolean => frame % Math.round(frames) === 0;

const GOOD: Record<MoveId, Player> = {
  bench: (d: Bench, frame) => ({ hold: [...level(d.balance), ...(d.touched ? ['up'] as Key[] : frame % 24 < 15 ? ['down'] as Key[] : [])] }),
  squat: (d: Squat) => {
    const { deepest, holding } = d as unknown as { deepest: number; holding: number };
    const keys: Key[] = deepest >= 1 ? ['up', 'space'] : d.depth > 0 || (d.brace > 0.8 && holding < 2) ? ['down', 'space'] : holding > 2 ? [] : ['space'];
    return { hold: [...steady(d.balance), ...keys] };
  },
  deadlift: (d: Deadlift, frame) => d.phase === 'set'
    ? { tap: d.tension < d.need + 0.02 && every(9, frame) ? ['space'] : [], hold: d.tension >= d.need ? ['up'] : [] }
    : d.phase === 'pull' ? { hold: d.drift > 0.15 ? ['up', 'left'] : ['up'] } : { hold: frame % 30 < 12 ? ['down'] : [] },
  cable: (d: Cable, frame) => ({ hold: d.phase === 'down' || frame % 16 < 6 ? ['down'] : [] }),
  row: (d: Row) => {
    const { since } = d as unknown as { since: number };
    const key = ({ catch: 'right', legs: 'up', back: 'left' } as const)[d.phase as 'catch'];
    return { tap: key && since >= (d.phase === 'catch' ? 0.1 : 0.42) ? [key] : [] };
  },
  treadmill: (d: Treadmill) => {
    const { since } = d as unknown as { since: number };
    return { tap: since >= d.beatLength * (d.at < -0.2 ? 0.9 : 1.02) ? [d.foot === 'left' ? 'right' : 'left'] : [] };
  },
  cycle: (d: Cycle, frame) => ({ hold: d.slope > -0.1 && d.burn < 0.85 ? ['up'] : [], tap: every(12, frame) ? d.cadence < 72 ? ['left'] : d.cadence > 96 ? ['right'] : [] : [] }),
  rope: (d: Rope) => ({ tap: (1 - d.angle % 1) * d.period < 0.2 ? ['space'] : [] }),
  battle: (d: Battle) => {
    const { since } = d as unknown as { since: number };
    return { tap: since >= d.beatLength ? [d.last === 'up' ? 'down' : 'up'] : [] };
  },
  plank: (d: Plank) => ({ hold: d.hips < -0.08 ? ['up'] : d.hips > 0.15 ? ['down'] : [] }),
  spot: (d: Spot) => ({ hold: (d as unknown as { stuck: number }).stuck > 0.2 ? ['up'] : [] }),
};

function seeded(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function play(move: MoveId, player: Player, { strain = 0.65, seed = 7, coach = false, load = 0 } = {}): Drill {
  const state = createInitialState();
  const real = move === 'spot' ? 60 : load || firstLoad(state, move);
  const drill = new DRILLS[move]({ load: real, strain, goal: goalOf(move, real, repsFor(strain)), coach, wonky: 0.3, roll: seeded(seed) });
  let before: Key[] = [];
  for (let frame = 0; !drill.over && frame < 60 * 60; frame++) {
    const { hold = [], tap = [] } = player(drill as never, frame);
    const hands: Hands = { held: new Set([...hold, ...tap]), pressed: [...tap, ...hold.filter(key => !before.includes(key))] };
    before = hold;
    drill.step(DT, hands);
  }
  return drill;
}

const ALL = [...STATION_IDS, 'spot'] as const;

test('somebody who pays attention does a clean set at every station, in well under a minute', () => {
  for (const move of ALL) for (const seed of [7, 99, 1234]) {
    const drill = play(move, GOOD[move], { seed });
    assert.ok(drill.form > 0.74, `${move} form ${drill.form.toFixed(2)}`);
    assert.ok(drill.share >= 1, `${move} did ${drill.reps} of ${drill.setup.goal}`);
    assert.ok(drill.time > 11 && drill.time < 46, `${move} took ${drill.time.toFixed(0)} s`);
  }
});

test('doing nothing gets nothing, and still ends', () => {
  for (const move of ALL) {
    const drill = play(move, () => ({}));
    assert.ok(drill.over, move);
    assert.ok(drill.form * drill.share < 0.45, `${move} ${drill.form} ${drill.share}`);
  }
});

test('leaning on every key is worse than paying attention', () => {
  const keys: Key[] = ['left', 'right', 'up', 'down', 'space'];
  const masher: Player = (_, frame) => ({ tap: [keys[frame % keys.length]], hold: frame % 20 < 10 ? ['up'] : ['down'] });
  // Holding the cable back half of the time is not mashing. It is the exercise.
  for (const move of ALL.filter(id => id !== 'cable')) {
    const drill = play(move, masher);
    assert.ok(drill.form * drill.share < 0.6, `${move} ${drill.form.toFixed(2)} x ${drill.share.toFixed(2)}`);
  }
});

test('far too much weight cannot be lifted alone', () => {
  for (const move of ['bench', 'squat'] as const) {
    const drill = play(move, GOOD[move], { strain: 1.5 });
    assert.ok(drill.spotted, move);
    assert.ok(drill.form <= 0.56, move);
  }
  assert.ok(play('deadlift', GOOD.deadlift, { strain: 1.6 }).reps === 0);
  assert.ok(play('cable', GOOD.cable, { strain: 1.6 }).reps === 0);
});

test('getting out of breath cannot be bought with quick fingers', () => {
  for (const move of ['row', 'treadmill', 'cycle', 'rope', 'plank'] as const) {
    const easy = play(move, GOOD[move], { strain: 0.7 });
    const mad = play(move, GOOD[move], { strain: 2 });
    assert.ok(mad.form * mad.share < 0.72 * easy.form * easy.share, `${move} ${(mad.form * mad.share).toFixed(2)}`);
  }
});

test('the arrow in the hint is the arrow that helps', () => {
  for (const move of ['bench', 'squat'] as const) for (const at of [-0.6, 0.6]) {
    const drill = new DRILLS[move]({ load: 40, strain: 0.6, goal: 7, coach: false, wonky: 0, roll: () => 0.5 }) as Bench | Squat;
    Object.assign(drill, { breath: 1, balance: Object.assign(drill.balance, { at }) });
    const key: Key = drill.hint().includes('←') ? 'left' : 'right';
    for (let i = 0; i < 20; i++) drill.step(DT, { held: new Set([key]), pressed: [] });
    assert.ok(Math.abs(drill.balance.at) < 0.6, `${move} at ${at}: ${drill.balance.at.toFixed(2)}`);
  }
});

test('nearly his best is hard and possible', () => {
  for (const move of ['bench', 'squat', 'deadlift', 'cable'] as const) {
    const drill = play(move, GOOD[move], { strain: 0.98 });
    assert.ok(drill.share >= 1, `${move} did ${drill.reps} of ${drill.setup.goal}`);
  }
});
