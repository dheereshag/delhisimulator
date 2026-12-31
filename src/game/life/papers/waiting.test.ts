import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { holds, papersOf, patchPapers } from '../papers.ts';
import { payRate } from '../rate.ts';
import { answersTo, askInWriting, complain, complaintFor, meetingAt, nextMorning, reopen, settle } from './complaints.ts';
import { PRICES } from './folder.ts';
import { lineMinutes, SKIPS, skipped, soldPlaces, stood, type Stood } from './line.ts';
import { hear } from './offices.ts';
import { hunting, keyFound, startHunt, teaPlace } from './teaMan.ts';
import { showing, tokenOf, tomorrow } from './token.ts';
import { enter } from './visit.ts';

const QUIET: Stood = { lost: 0, damp: 0, manners: 0, sneha: false, kamla: false, gaveUp: false };
const at = (day: number, minuteOfDay = 600): SimState => ({ ...createInitialState(), day, minuteOfDay, balanceInr: 5000 });
const booked = (day = 4): SimState => patchPapers(at(day), { stage: 'booked', slot: { day, minute: 600 } });

test('places that Sunny sells exist every other day, and only on that day', () => {
  const days = [4, 5, 6, 7].map(day => skipped(soldPlaces(at(day))));
  assert.deepEqual([...days].sort(), [0, 0, SKIPS, SKIPS]);
  const sold = [4, 5].map(day => soldPlaces(at(day))).find(skipped)!;
  assert.ok(lineMinutes(sold, QUIET) < lineMinutes(at(sold.day), QUIET));
  assert.equal(skipped({ ...sold, day: sold.day + 1 }), 0);
});

test('whoever loses places or walks off waits longer, and manners are noticed inside', () => {
  const state = booked();
  assert.ok(lineMinutes(state, { ...QUIET, lost: 2 }) > lineMinutes(state, QUIET));
  assert.ok(lineMinutes(state, { ...QUIET, gaveUp: true }) > lineMinutes(state, QUIET));
  const next = stood(state, { ...QUIET, manners: 1, kamla: true });
  assert.equal(next.life.rate.spine, 1);
  assert.deepEqual(papersOf(next).met, ['kamla']);
  assert.equal(papersOf(next).visit?.step, 'A');
});

test('a board counts up to his number and never past it', () => {
  const inside = enter(booked(), 30);
  const { callAt } = papersOf(inside).visit!;
  const mine = Number(tokenOf(inside, 'A').slice(2));
  let last = 0;
  for (let minuteOfDay = inside.minuteOfDay; minuteOfDay < callAt; minuteOfDay++) {
    const { number, mine: gold } = showing({ ...inside, minuteOfDay }, 'A');
    assert.ok(!gold && number < mine && number >= last);
    last = number;
  }
  assert.deepEqual(showing({ ...inside, minuteOfDay: callAt }, 'A'), { number: mine, mine: true });
});

test('five o’clock on a Saturday means Monday', () => {
  assert.equal(papersOf(tomorrow(enter(booked(6), 30))).slot?.day, 8);
  assert.equal(papersOf(tomorrow(enter(booked(4), 30))).slot?.day, 5);
});

test('the man with the key is somewhere for one day, and still wants twenty rupees', () => {
  const state = startHunt(at(4));
  assert.ok(teaPlace(state)?.clue);
  assert.equal(hunting({ ...state, day: 5 }), false);
  assert.equal(keyFound({ ...state, balanceInr: PRICES.birth - 1 }).balanceInr, PRICES.birth - 1);
  const found = keyFound(state);
  assert.ok(holds(found, 'birth'));
  assert.equal(found.balanceInr, 5000 - PRICES.birth);
});

test('what was paid comes back at the end, even after more than a week', () => {
  const paid = payRate(hear(at(4), 'police:visit'), 'police:visit', 500);
  let state = complain(paid, 'police:visit', answersTo(paid, 'police:visit'));
  state = reopen(nextMorning({ ...state, day: 5 }).state, 'police:visit');
  state = nextMorning({ ...askInWriting({ ...state, day: 14 }, 'police:visit', 'short'), day: 16 }).state;
  assert.equal(complaintFor(state, 'police:visit')?.step, 'moved');
  assert.equal(meetingAt('police:visit'), 'Verification cell');
  assert.equal(settle(state, 'police:visit').balanceInr - state.balanceInr, 5000 - paid.balanceInr);
});
