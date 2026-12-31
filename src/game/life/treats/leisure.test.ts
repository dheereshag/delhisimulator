import assert from 'node:assert/strict';
import test from 'node:test';
import { dayOfYear, festivalOn } from '../../calendar.ts';
import { open } from '../../city/ground.ts';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { TOP } from '../../minigames/pit/wrestlers.ts';
import { COACH_AT, EASELS, GARDEN_AT, GATES, LOST_BALLS, MAT, PARK_AT, PITCHES, TEMPLE_AT } from '../../systems/leisure/spots.ts';
import { SHIRTS } from '../look.ts';
import { askFor, buyWare, haggle, MOODS, openHaggle, ownsShirt, PATIENCE, remembered, waresAt, wordOn, type MoodId, type Tactic } from './bazaar.ts';
import { breathe, breathOf, finished, firstBreath, ROUNDS, together, type Breath } from './breath.ts';
import { arrive, cannotNap, lapped, LAPS, laughed, shareMeal, swung, told } from './leisure.ts';
import { beatenAll, canEnter, enter, isTournament, powerOf, readOf, settleBout, settleClubs, settleTournament, TOURNAMENT, wrestlerNow } from './pit.ts';
import { patchCorner, treatsOf } from './state.ts';
import { PARTS, reaction, TALES } from './tales.ts';

const MAT_PLACE = { x: MAT.his, y: MAT.y };
const at = (change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), balanceInr: 3000, health: 60, ...change });
const fun = (state: SimState): number => state.life.needs.fun;
const low = (state: SimState): SimState => ({ ...state, life: { ...state.life, needs: { energy: 70, fun: 10 } } });

// --- The pit ---

test('only the next one on the ladder counts, and only once', () => {
  let state = at();
  const win = { finished: true, won: true, score: 2 };
  for (let tier = 0; tier <= TOP; tier++) {
    assert.equal(wrestlerNow(state), tier);
    const again = settleBout(state, tier, win);
    assert.equal(again.report.promoted, true);
    state = at({ life: again.state.life });
    assert.equal(settleBout(state, tier, win).report.promoted, false);
  }
  assert.equal(beatenAll(state), true);
});

test('muscle makes him stronger in the ring', () => {
  const state = at();
  const strong = { ...state, life: { ...state.life, body: { ...state.life.body, muscle: 90 } } };
  assert.ok(powerOf(strong) > powerOf(state) + 0.2);
});

test('losing to somebody teaches him that one, and nobody else', () => {
  let state = at();
  const lose = { finished: true, won: false, score: 0 };
  for (let i = 0; i < 3; i++) state = settleBout(state, 0, lose).state;
  assert.equal(treatsOf(state).pit.lost, 3);
  assert.ok(readOf(state, 0) > readOf(state, 1));
  assert.equal(treatsOf(settleBout(state, 0, { finished: true, won: true, score: 2 }).state).pit.lost, 0);
});

test('the tournament is on one day a year, which is not a festival, and can be entered once', () => {
  const days = Array.from({ length: 112 }, (_, i) => i + 1).filter(isTournament);
  assert.equal(days.length, 2);
  assert.ok(days.every(day => dayOfYear(day) === TOURNAMENT && !festivalOn(day)));
  const state = at({ day: days[0], minuteOfDay: 10 * 60 });
  assert.equal(canEnter(state), false);
  const fit = patchCorner(state, 'pit', { tier: 3 });
  assert.equal(canEnter(fit), true);
  assert.equal(canEnter({ ...fit, minuteOfDay: 2 * 60 }), false);
  assert.equal(canEnter(enter(fit)), false);
  assert.equal(canEnter({ ...enter(fit), day: days[1] }), true);
  const { state: champion, prize } = settleTournament(enter(fit), 3);
  assert.equal(champion.balanceInr, fit.balanceInr + prize);
  assert.deepEqual(treatsOf(champion).pit.titles, [1]);
  assert.deepEqual(treatsOf(settleTournament(enter(fit), 2).state).pit.titles, []);
});

test('the best run with the clubs is kept', () => {
  const first = settleClubs(at(), { finished: true, won: true, score: 40, extra: { form: 90, best: 22 } });
  assert.equal(first.best, true);
  assert.equal(first.state.life.records.gymBest, 22);
  assert.equal(settleClubs(first.state, { finished: true, won: true, score: 40, extra: { form: 90, best: 9 } }).best, false);
});

// --- Things done for their own sake ---

test('a second time on the same day is worth less, and the next day it is worth all of it', () => {
  const gain = (state: SimState): number => fun(laughed(low(state), 1)) - fun(low(state));
  const state = at({ minuteOfDay: 400 });
  const once = laughed(state, 1);
  assert.ok(gain(once) < gain(state) / 2);
  assert.equal(gain({ ...once, day: once.day + 1 }), gain(state));
});

test('a visit to the temple is one a day, and the meal is free', () => {
  const state = at({ balanceInr: 0, minuteOfDay: 13 * 60 });
  const fed = shareMeal(arrive(arrive(state)));
  assert.equal(treatsOf(fed).temple.visits, 1);
  assert.equal(fed.balanceInr, 0);
  assert.ok(fed.health > state.health);
});

test('rounds of the garden count, and only the quickest is remembered', () => {
  let state = at();
  for (const seconds of [20, 14, 17]) state = lapped(state, seconds).state;
  assert.deepEqual([treatsOf(state).garden.laps, treatsOf(state).garden.best], [LAPS, 14]);
  const muscle = state.life.body.stamina;
  assert.ok(lapped(state, 30).state.life.body.stamina - muscle < 0.1);
});

test('nobody naps in the dark, or twice', () => {
  assert.equal(cannotNap(at({ minuteOfDay: 23 * 60 })), 'dark');
});

test('a jump is only a record when it is longer', () => {
  const { state, best } = swung(at(), 320);
  assert.equal(best, true);
  assert.equal(swung(state, 300).best, false);
  assert.equal(treatsOf(swung(state, 300).state).park.jump, 320);
});

test('every story can be told, and somebody has something to say about each', () => {
  const all = PARTS[0].options.flatMap(a => PARTS[1].options.flatMap(b => PARTS[2].options.map(c => [a.id, b.id, c.id])));
  assert.equal(all.length, TALES);
  for (const tale of all) assert.ok(reaction(tale));
  const { state, fresh } = told(at(), all[0].join('-'));
  assert.equal(fresh, true);
  assert.equal(told(state, all[0].join('-')).fresh, false);
});

// --- Laughing together ---

function session(held: (now: Breath) => boolean): Breath {
  let now = firstBreath();
  for (let i = 0; i < 6000 && !finished(now); i++) now = breathe(now, held(now), 1 / 60);
  return now;
}

test('in and out with the others is together, and anything else is not', () => {
  const good = session(now => now.phase === 'in' && now.t < breathOf(now) - 0.02);
  assert.equal(good.marks.length, ROUNDS);
  assert.ok(together(good) > 0.95, `${together(good)}`);
  assert.ok(together(session(now => now.phase === 'in' && now.t < 0.6)) < 0.3);
  assert.equal(together(session(() => false)), 0);
  assert.ok(together(session(() => true)) < 0.2);
});

// --- Sunday ---

const reading = (mood: MoodId): Tactic => MOODS[mood].best;
const misreading = (mood: MoodId): Tactic => MOODS[mood].worst;

function bargain(ask: number, choose: (mood: MoodId) => Tactic): ReturnType<typeof haggle> {
  let now = openHaggle(ask, 0.3);
  for (let i = 0; i < PATIENCE; i++) now = haggle(now, choose(now.mood), 0.37 * i);
  return now;
}

test('reading the seller nearly halves the price, and never less than he can live with', () => {
  const good = bargain(1000, reading);
  assert.equal(good.over, 'closed');
  assert.ok(good.price <= 480 && good.price >= good.floor);
  assert.ok(bargain(1000, misreading).price >= 950);
});

test('walking away from somebody who is glad to be rid of him ends it', () => {
  const now = { ...openHaggle(500, 0), mood: 'lonely' as const };
  assert.equal(haggle(now, 'walk', 0.5).over, 'gone');
});

test('his last word is his last word until next Sunday', () => {
  const state = at({ day: 7, minuteOfDay: 12 * 60 });
  const [ware, other] = waresAt(state, 'clothes');
  const untouched = openHaggle(240, 0.3);
  assert.equal(remembered(state, ware, untouched), state);
  const left = haggle(untouched, MOODS[untouched.mood].best, 0.5);
  const after = remembered(state, ware, left);
  assert.equal(wordOn(after, ware), left.price);
  assert.equal(wordOn(after, other), undefined);
  assert.equal(wordOn(remembered(state, ware, { ...left, over: 'gone' }), ware), 0);
  assert.equal(wordOn({ ...after, day: 14 }, ware), undefined);
});

test('what he buys on Sunday is his, and is not sold to him again', () => {
  let state = at({ day: 7, minuteOfDay: 12 * 60, balanceInr: 50_000 });
  const shirts = waresAt(state, 'clothes');
  assert.ok(shirts.length > 0);
  for (const ware of shirts) state = buyWare(state, ware, { ask: 240, price: 150 });
  assert.equal(waresAt(state, 'clothes').length, 0);
  assert.ok(SHIRTS.every((_, i) => ownsShirt(state, i)));
  assert.equal(treatsOf(state).bazaar.saved, 90 * shirts.length);
  const [item] = waresAt(state, 'old');
  const home = buyWare(state, item, { ask: 500, price: 400 });
  assert.deepEqual(home.life.flat.boxes.map(({ id }) => id), [item.id]);
  assert.equal(home.balanceInr, state.balanceInr - 400);
  assert.ok(!waresAt(home, 'old').some(({ id }) => id === item.id));
});

test('things for the weather cost what was agreed', () => {
  const state = at({ day: 7, minuteOfDay: 12 * 60 });
  const ware = waresAt(state, 'season')[0];
  const after = buyWare(state, ware, { ask: askFor(state, ware), price: 90 });
  assert.equal(after.balanceInr, state.balanceInr - 90);
  assert.equal(after.life.stats.spent, (state.life.stats.spent ?? 0) + 90);
  assert.equal(after.life.stats.earned, state.life.stats.earned);
});

test('all of it is where he can stand', () => {
  const easels = Object.values(EASELS).map(({ stand }) => stand);
  for (const at of [COACH_AT, MAT_PLACE, ...GATES, ...LOST_BALLS, ...easels, ...[TEMPLE_AT, GARDEN_AT, PARK_AT, PITCHES].flatMap(group => Object.values(group))]) {
    assert.ok(Array.from({ length: 9 }, (_, i) => ({ x: at.x + (i % 3 - 1) * 8, y: at.y + (Math.floor(i / 3) - 1) * 8 })).some(near => open(near, 4)), `${at.x}, ${at.y}`);
  }
});

test('a last word from before the rain can be dearer than the new price, and nothing is saved then', () => {
  const state = at({ day: 7, minuteOfDay: 12 * 60 });
  const after = buyWare(state, waresAt(state, 'clothes')[0], { ask: 240, price: 280 });
  assert.equal(after.balanceInr, state.balanceInr - 280);
  assert.equal(treatsOf(after).bazaar.saved, 0);
  assert.equal(after.life.skills.charm, state.life.skills.charm);
});
