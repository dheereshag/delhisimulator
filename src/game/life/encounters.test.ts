import assert from 'node:assert/strict';
import test from 'node:test';
import { hidingPlace } from '../systems/encounters/play.ts';
import { SCENES } from '../systems/encounters/scenes.ts';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { surfaceAt } from '../surface.ts';
import {
  canChoose, choose, dayOf, deliverLetters, end, ENCOUNTER_IDS, labelOf, LETTERS, marked, MARKS, meet, metToday, PLANS, possible, quota, ready, SITES,
  type EncounterId,
} from './encounters.ts';
import { outingsSchema } from './outings.ts';
import { patchLife } from './index.ts';
import { stat } from './stats.ts';

const at = (day: number, hour: number, change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), day, minuteOfDay: hour * 60, phase: 'exploring', ...change });
const with_ = (state: SimState, encounters: Record<string, number>): SimState => patchLife(state, 'outings', { encounters });

/** Walks through a day with every place in reach, and takes whatever comes. */
function live(start: SimState): Array<{ id: EncounterId; minute: number }> {
  const seen = [];
  let state = start;
  for (let minute = 6 * 60; minute < 1440; minute += 10) {
    state = { ...state, minuteOfDay: minute };
    const pick = choose(state, SITES);
    if (!pick) continue;
    seen.push({ id: pick.id, minute });
    state = meet(state, pick.id);
  }
  return seen;
}

test('the first thing that ever happens is a balloon', () => {
  assert.equal(choose(at(1, 8), SITES)?.id, 'balloon');
  assert.equal(choose(at(1, 8), SITES.filter(({ ground }) => ground.includes('garden'))), null, 'and nothing else gets in first');
});

test('an ordinary day has two to four, with time to breathe in between', () => {
  for (let day = 1; day <= 60; day++) {
    const seen = live(at(day, 6));
    assert.ok(seen.length <= quota(day) && quota(day) >= 2 && quota(day) <= 4, `day ${day}`);
    seen.slice(1).forEach(({ minute }, i) => assert.ok(minute - seen[i].minute >= 95));
    assert.equal(new Set(seen.map(({ id }) => id)).size, seen.length);
  }
  const busy = Array.from({ length: 60 }, (_, i) => live(at(i + 1, 6)).length).filter(count => count >= 2).length;
  assert.ok(busy > 50, `only ${busy} of 60 days had two`);
});

test('the same moment always brings the same thing', () => {
  const state = at(9, 15);
  assert.deepEqual(choose(state, SITES), choose(state, SITES));
});

test('festivals keep the ground they are built on', () => {
  const pitch = SITES.filter(({ ground }) => ground.includes('pitch'));
  const met = (day: number): string | undefined => choose(at(day, 16), pitch)?.id;
  assert.ok(met(20 + 3), 'an ordinary afternoon');
  for (const day of [20, 21, 27, 28, 34, 35]) assert.equal(met(day), undefined, `day ${day}`);
});

test('nothing interrupts a delivery that is nearly late', () => {
  const state = at(5, 12);
  const job = { due: 5 * 1440, stage: 'carry' } as SimState['life']['gig']['bag'][number];
  const carrying = (due: number): SimState => patchLife(state, 'gig', { bag: [{ ...job, due }] });
  assert.equal(ready(carrying(4 * 1440 + 12 * 60 + 20)), false);
  for (const id of ENCOUNTER_IDS) if (!PLANS[id].passing) assert.equal(possible(carrying(9e6), id), false, id);
});

test('a second act waits for its first, and happens once', () => {
  const state = at(10, 12);
  assert.equal(possible(state, 'owner'), false);
  assert.equal(possible(with_(state, { 'wallet:returned': 9 }), 'owner'), false, 'too soon');
  assert.equal(possible(with_(state, { 'wallet:returned': 8 }), 'owner'), true);
  assert.equal(possible(with_(state, { 'wallet:kept': 8 }), 'owner'), false, 'he kept it');
  assert.equal(possible(with_(state, { 'wallet:returned': 7, owner: 9 }), 'owner'), false, 'already met');
  assert.equal(choose(with_(state, { 'wallet:returned': 8 }), SITES)?.id, 'owner', 'and comes before anything new');
});

test('the story can bring something forward', () => {
  const early = at(2, 12);
  assert.equal(possible(early, 'film'), false);
  assert.equal(possible(patchLife(early, 'quests', { chapter: 1 }), 'film'), true);
});

test('about half of them come back', () => {
  const second = ENCOUNTER_IDS.filter(id => PLANS[id].after);
  const first = ENCOUNTER_IDS.filter(id => !PLANS[id].after);
  assert.ok(first.length >= 35);
  assert.ok(second.length >= first.length * 0.5);
});

test('every plan has a scene, and every memory points at an ending that exists', () => {
  const endings = new Set(ENCOUNTER_IDS.flatMap(id => Object.keys(SCENES[id].endings).map(ending => `${id}:${ending}`)));
  const remembered = [...ENCOUNTER_IDS.flatMap(id => PLANS[id].after?.[0] ?? []), ...Object.values(MARKS).flatMap(({ after }) => after), ...Object.values(LETTERS).flatMap(({ after }) => after)];
  for (const event of remembered) assert.ok(endings.has(event), event);
});

test('every scene can be played by the people who are in it', () => {
  for (const id of ENCOUNTER_IDS) {
    const { people, things = {}, hail, talk: [who], asks, use, endings } = SCENES[id];
    assert.ok(who in people || who in things, `${id} talks to ${who}`);
    assert.ok(asks || use, `${id} does nothing`);
    const options = Object.values(endings).filter(({ label }) => label);
    assert.ok(use || (options.length >= 2 && options.length <= 4), `${id} has ${options.length} answers`);
    const speakers = [hail, ...Object.values(endings).flatMap(({ says = [] }) => says)].map(([name]) => name);
    for (const name of speakers) assert.ok(name === '' || name in people || name === 'mother', `${id} hears ${name}`);
    for (const [key, { label, says, play }] of Object.entries(endings)) assert.ok(play ? label : says?.length, `${id}:${key}`);
  }
});

test('nothing out here pays better than work, and nothing costs more than a bad afternoon', () => {
  for (const id of ENCOUNTER_IDS) for (const [key, { cost = {}, brings = {}, minutes = 0 }] of Object.entries(SCENES[id].endings)) {
    const cash = (cost.cash ?? 0) + (brings.cash ?? 0);
    assert.ok(cash <= 180 && cash >= -300, `${id}:${key} moves ${cash}`);
    assert.ok((brings.hp ?? 0) >= -10 && minutes <= 30, `${id}:${key}`);
  }
});

test('the price stands on the button', () => {
  assert.equal(labelOf({ label: 'Pay for the vet', minutes: 12, cost: { cash: -90 } }), 'Pay for the vet · ₹90 · 12 min');
  assert.equal(labelOf({ label: 'Take it', cost: { cash: 120, hp: 4, energy: -3 }, brings: { fun: -9 } }), 'Take it · +₹120 · +4 HP · −3 energy');
});

test('he cannot spend what he does not have, and surprises never put him in debt', () => {
  const poor = at(4, 12, { balanceInr: 40, groceries: 0 });
  assert.equal(canChoose(poor, { cost: { cash: -60 } }), false);
  assert.equal(canChoose(poor, { cost: { groceries: -1 } }), false);
  assert.equal(end(poor, 'portrait', 'still', { cost: { cash: -60 } }).balanceInr, 0, 'he spent it while posing');
  assert.equal(end(poor, 'monkey', 'grabbed', { brings: { cash: -500, groceries: -1 } }).balanceInr, 0);
});

test('an ending is remembered, counted, and takes its time', () => {
  const before = at(3, 12);
  const after = end(meet(before, 'cow'), 'cow', 'waited', { minutes: 10 });
  assert.equal(after.minuteOfDay, 12 * 60 + 10);
  assert.equal(dayOf(after, 'cow:waited'), 3);
  assert.equal(metToday(after), 1);
  assert.equal(stat(after, 'encounters'), 1);
});

test('the street keeps some of it for a while', () => {
  const mended = with_(at(6, 9), { 'pothole:mended': 6 });
  assert.equal(marked(mended, 'mended'), true);
  assert.equal(marked({ ...mended, day: 40 }, 'mended'), false);
  const thanked = with_(at(6, 9), { 'lost:found': 5 });
  assert.equal(marked(thanked, 'thanks'), true);
  assert.equal(marked(with_(thanked, { 'lost:found': 5, thanks: 6 }), 'thanks'), false, 'the box is empty');
});

test('a letter arrives once', () => {
  const due = with_(at(8, 9), { 'blood:gave': 7 });
  const sent = deliverLetters(due);
  assert.equal(sent.life.social.messages[0].from, LETTERS.blood.from);
  assert.equal(deliverLetters(sent), sent);
});

test('scenes stand beside the road and older saves still load', () => {
  for (const { x, y } of SITES) assert.notEqual(surfaceAt(x, y), 'road', `${x},${y}`);
  assert.deepEqual(outingsSchema.parse({ visited: [] }).encounters, {});
});

test('nobody leads a lost child into the traffic', () => {
  for (const place of SITES.filter(({ ground }) => ground.some(one => PLANS.lost.at.includes(one)))) {
    for (const side of [1, -1]) assert.ok(Math.abs(hidingPlace(place, side)) >= 100, `${place.x},${place.y}`);
  }
});
