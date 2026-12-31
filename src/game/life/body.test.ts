import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import {
  alterClothes, beginLife, bodySchema, buildFor, buildOf, eat, exercise, faceOf, figureOf, firstDraft, gettingGoing, keepLooks, letGrow, LONG_WALK, load, pace,
  rest, restyle, settleBody, STARTS, tight, tiring, walk, type StartId,
} from './body.ts';
import { BLACK, colorOfHair, initialLook, tidyName } from './look.ts';
import { track } from './stats.ts';

type Habit = (state: SimState) => SimState;

const born = (build: StartId): SimState => beginLife(createInitialState(), { ...firstDraft(), build, past: 'cook' });
const homeCooked: Habit = state => eat(eat(state, 'dal_rice'), 'dal_rice');
const lifting: Habit = state => exercise(homeCooked(state), 'lift');
const running: Habit = state => exercise(homeCooked(state), 'cardio');
const feasting: Habit = state => eat(eat(state, 'fried_bread'), 'samosa');

/** Repeats a week of habits, sleeping eight hours every night. */
function live(state: SimState, days: number, ...week: Habit[]): SimState {
  for (let i = 0; i < days; i++) state = settleBody({ ...rest(week[i % week.length](state), 480), day: state.day + 1 });
  return state;
}

/** The first day on which anybody could see a difference. */
function daysUntilChange(state: SimState, ...week: Habit[]): number {
  for (let day = 1; day < 60; day++) if (buildOf(live(state, day, ...week)) !== buildOf(state)) return day;
  return Infinity;
}

test('a week of training or of feasting shows, and an ordinary life changes nothing', () => {
  const start = born('regular');
  const training = daysUntilChange(start, lifting, lifting, lifting, homeCooked, lifting, lifting, homeCooked);
  assert.ok(training >= 5 && training <= 7, `${training} days`);
  assert.equal(buildOf(live(start, training, lifting, lifting, lifting, homeCooked, lifting, lifting, homeCooked)), 'fit');
  const eating = daysUntilChange(start, feasting);
  assert.ok(eating >= 5 && eating <= 7, `${eating} days`);
  assert.equal(buildOf(live(start, eating, feasting)), 'soft');
  assert.equal(buildOf(live(start, 40, state => eat(eat(state, 'dal_rice'), 'samosa'))), 'regular');
});

test('what was gained can be lost again, and strength comes back faster than it came', () => {
  const heavy = live(born('regular'), 21, feasting);
  assert.equal(buildOf(heavy), 'big');
  assert.ok(daysUntilChange(heavy, running, running, homeCooked) < 20);

  const strong = live(born('regular'), 40, lifting, homeCooked);
  const idle = live(strong, 28, homeCooked);
  const peak = strong.life.body.muscle;
  assert.ok(idle.life.body.muscle < peak - 6);
  assert.ok(live(idle, 14, lifting, homeCooked).life.body.muscle > peak - 4);
});

test('nobody ends up outside the limits, or below what he came with', () => {
  const lazy = live(born('sturdy'), 90, state => state).life.body;
  assert.equal(lazy.muscle, STARTS.sturdy[0]);
  assert.ok(lazy.stamina >= 25);
  const feast = live(born('big'), 90, state => eat(feasting(state), 'butter_chicken')).life.body;
  assert.ok(feast.fat <= 88);
});

test('rest makes training work, and skipping meals does not make anybody thin', () => {
  const gained = (...week: Habit[]): number => live(born('regular'), 28, ...week).life.body.muscle - STARTS.regular[0];
  assert.ok(gained(lifting, homeCooked, lifting) > gained(lifting) * 0.9, 'five days a week are worth seven');
  const hungry = live(born('soft'), 14, state => exercise(state, 'cardio')).life.body.fat;
  const fed = live(born('soft'), 14, running).life.body.fat;
  assert.ok(fed < hungry - 5);
  const twice = exercise(exercise(born('regular'), 'lift'), 'lift').life.body.today.lift;
  assert.ok(twice < 1.3);
});

test('snacks and matches count even when nobody mentions them to his body', () => {
  const quiet = live(born('regular'), 10, state => track(homeCooked(state), 'streetFood', 4));
  assert.ok(quiet.life.body.fat > STARTS.regular[1] + 5);
  const told = eat(track(born('regular'), 'streetFood'), 'samosa');
  assert.equal(settleBody(live(told, 1, state => state)).life.body.week[0].rich, 1);
  assert.ok(live(born('regular'), 3, state => track(homeCooked(state), 'cricketMatches')).life.body.stamina > STARTS.regular[2]);
});

test('a build only changes back once he is well past the line', () => {
  assert.equal(buildFor(25, 50, 'regular'), 'soft');
  assert.equal(buildFor(25, 48, 'soft'), 'soft');
  assert.equal(buildFor(25, 46, 'soft'), 'regular');
  assert.equal(buildFor(33, 40, 'fit'), 'fit');
  assert.equal(buildFor(31, 40, 'fit'), 'regular');
  for (const [start, [muscle, fat]] of Object.entries(STARTS)) assert.equal(buildFor(muscle, fat), start);
});

test('every build walks, and a fit heavy man leaves an idle thin one behind', () => {
  const lean = born('lean');
  const big = live(born('big'), 40, state => walk(running(feasting(state)), LONG_WALK));
  assert.ok(['big', 'powerful', 'sturdy'].includes(buildOf(big)));
  assert.ok(pace(big) > pace(lean));
  assert.ok(tiring(big) < tiring(lean));
  assert.ok(gettingGoing(big, 0.05) < gettingGoing(lean, 0.05));
  assert.equal(gettingGoing(big, 1), 1);
  assert.ok(load(big) < load(lean) && load(big) > 0.85);
});

test('clothes stop closing when he grows, until the tailor has seen him', () => {
  const grown = live(born('regular'), 21, feasting);
  assert.ok(tight(grown) && !tight(born('big')));
  assert.equal(tight(alterClothes(grown)), false);
});

test('a beard grows only when he lets it, and shaving ends it', () => {
  const growing = letGrow({ ...born('regular'), day: 10 });
  assert.equal(faceOf({ ...growing, day: 11 }), 'clean');
  assert.equal(faceOf({ ...growing, day: 12 }), 'stubble');
  assert.equal(faceOf({ ...growing, day: 23 }), 'full');
  assert.equal(faceOf(restyle({ ...growing, day: 23 }, { face: 'moustache' })), 'moustache');
});

test('he can be drawn the way he was made for ever', () => {
  const kept = live(keepLooks(born('lean'), true), 21, feasting);
  assert.equal(figureOf(kept).build, 'lean');
  assert.notEqual(buildOf(kept), 'lean');
  assert.notEqual(figureOf(keepLooks(kept, false)).build, 'lean');
});

test('a damaged body or an old save starts from how he always looked', () => {
  const { look, name, build } = bodySchema.parse({});
  assert.deepEqual([look.skin, look.height, look.hair, name, build], [5, 1, 'side', 'Aman', 'regular']);
});

test('whoever dyed his hair in an old save has black hair again', () => {
  const { look } = bodySchema.parse({ look: { ...initialLook(), hair: 'quiff', hairColor: 5 } });
  assert.deepEqual([look.hair, colorOfHair(look), 'hairColor' in look], ['quiff', BLACK, false]);
});

test('names keep their letters, whatever the alphabet, and lose the rest', () => {
  assert.equal(tidyName('  José-Luis!! 9'), 'José-Luis ');
  assert.equal(tidyName('अमन'), 'अमन');
  assert.equal(tidyName('Bartholomew the Third').length, 12);
  assert.equal(beginLife(createInitialState(), { ...firstDraft(), name: ' <b> ' }).life.body.name, 'b');
  assert.equal(beginLife(createInitialState(), { ...firstDraft(), name: ' 7 ' }).life.body.name, 'Aman');
});
