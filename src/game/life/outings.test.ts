import assert from 'node:assert/strict';
import test from 'node:test';
import { FESTIVALS } from '../calendar.ts';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { composition, judge, keep, lightFor, SUBJECTS, subjectOf, type Framing } from './outings/album.ts';
import { haggle, offerOf, open, skill, type Deal, type Tactic } from './outings/bargain.ts';
import { doneToday, enjoy, record } from './outings/days.ts';
import { CHAPTERS, chapterFor, errand, hear, letterStep, LOCAL_IDS, reunion, reunite, type LocalId } from './outings/letter.ts';
import { arrive, bestTicket, canPay, cardFare, crush, fare, goHome, pay, prices, topUp, trainsOut, untilLast } from './outings/metro.ts';
import { NIGHT_WAYS, nightHome, nightWays } from './outings/night.ts';
import { TRIP_IDS } from './outings/places.ts';
import { bringHome, buyFood, buyPostcard, canHang, deliverPost, FOODS, hang, postToMaa, sellable, SELLERS, settlePrints } from './outings/wares.ts';
import { stat } from './stats.ts';

const at = (day: number, hour: number, change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), day, minuteOfDay: hour * 60, balanceInr: 3000, ...change });

test('fares follow the kilometres, and Sundays and festivals are one slab cheaper', () => {
  assert.deepEqual([1, 4, 10, 19, 24, 40].map(km => fare(km, 1)), [11, 21, 32, 43, 54, 64]);
  assert.deepEqual([1, 4, 10, 24].map(km => fare(km, 7)), [11, 21, 21, 43]);
  assert.equal(fare(24, Number(Object.keys(FESTIVALS)[0])), 43);
  assert.equal(cardFare(19, at(1, 9)), 38.7);
  assert.equal(cardFare(19, at(1, 14)), 34.8);
});

test('the smart card has a deposit once, and pays before cash does', () => {
  const poor = at(1, 9, { balanceInr: 120 });
  assert.equal(topUp(poor, 100), poor);
  let state = topUp(at(1, 9), 100);
  assert.equal(state.balanceInr, 2850);
  state = topUp(state, 100);
  assert.equal(state.balanceInr, 2750);
  assert.equal(state.life.outings.metroCard, 200);
  assert.equal(bestTicket(state, 'cp'), 'card');
  const after = pay(state, 'cp', 'card');
  assert.equal(after.balanceInr, 2750);
  assert.equal(after.life.outings.metroCard, 200 - prices(state, 'cp').card);
  assert.equal(bestTicket(at(1, 9), 'cp'), 'token');
  assert.equal(canPay(at(1, 9, { balanceInr: 10 }), 'cp', 'token'), false);
});

test('trains run from half past five, and the last hour is announced', () => {
  assert.equal(trainsOut(300), false);
  assert.equal(trainsOut(12 * 60), true);
  assert.equal(trainsOut(22 * 60), false);
  assert.equal(untilLast(21 * 60), null);
  assert.equal(untilLast(22.5 * 60), 30);
  assert.ok(crush(at(1, 9)) > crush(at(1, 14)) && crush(at(7, 9)) < crush(at(1, 9)));
});

test('arriving counts the trip and remembers the place', () => {
  const state = arrive(arrive(at(1, 10), 'cp', 'priya'), 'cp', null);
  assert.deepEqual(state.life.outings.visited, ['cp']);
  assert.equal(stat(state, 'trips'), 2);
  assert.equal(goHome(state).life.outings.trip, null);
});

test('a pleasure pays in full once a day', () => {
  const once = enjoy(at(1, 10), 'row', { fun: 20, xp: { charm: 10 } });
  const twice = enjoy(once, 'row', { fun: 20, xp: { charm: 10 } });
  assert.ok(doneToday(once, 'row'));
  assert.equal(twice.life.skills.charm, once.life.skills.charm);
  assert.equal(record(record(once, 'row', 40).state, 'row', 30).isBest, false);
});

// --- Bargaining ---

const play = (deal: Deal, moves: readonly Tactic[], roll = 0.9): Deal => moves.reduce((now, move) => haggle(now, move, roll), deal);

test('no seller ever goes below the floor, whatever is said to them', () => {
  const moves: Tactic[] = ['low', 'fair', 'praise', 'flaw', 'friend', 'silence', 'walk'];
  for (const seller of Object.values(SELLERS)) for (let seed = 0; seed < 400; seed++) {
    let deal = open(seller);
    for (let i = 0; i < 12 && !deal.end; i++) deal = haggle(deal, moves[(seed * 7 + i * (1 + seed % 5) + (seed >> 3)) % moves.length], (seed * 0.37 + i * 0.21) % 1);
    assert.ok(deal.price >= seller.floor && deal.price <= seller.asks, `${seller.id} went to ${deal.price}`);
    assert.ok(skill(deal) >= 0 && skill(deal) <= 1);
  }
});

test('reading the person beats shouting numbers', () => {
  const rude = play(open(SELLERS.shawl), ['low', 'low', 'low', 'low', 'low', 'low']);
  const kind = play(open(SELLERS.shawl), ['friend', 'praise', 'flaw', 'walk', 'pay']);
  assert.equal(kind.end, 'bought');
  assert.ok(rude.end !== 'bought' || rude.price >= kind.price);
  const silent = play(open(SELLERS.brass), ['silence', 'flaw']);
  const flattering = play(open(SELLERS.brass), ['praise', 'praise']);
  assert.ok(silent.price < flattering.price);
});

test('they call him back once, and then let him go', () => {
  const back = play(open(SELLERS.brass), ['walk']);
  assert.equal(back.mood, 'back');
  assert.equal(back.end, null);
  assert.equal(play(back, ['walk']).end, 'left');
  assert.equal(haggle(open(SELLERS.brass), 'friend', 0.1).mood, 'caught');
  assert.equal(offerOf(open(SELLERS.brass), 'fair') % 10, 0);
});

// --- Food, post and prints ---

test('nothing is sold to somebody who cannot pay', () => {
  const broke = at(1, 12, { balanceInr: 5 });
  for (const menu of Object.values(FOODS)) for (const dish of menu) assert.equal(buyFood(broke, dish), broke);
  assert.equal(buyPostcard(broke, 'cp'), broke);
  assert.ok(buyFood(at(1, 12), FOODS.ice[0]).balanceInr < 3000);
});

test('a card to Mum is answered once, three days later', () => {
  let state = postToMaa(buyPostcard(at(1, 12), 'cp'), 'cp');
  assert.equal(postToMaa(state, 'cp'), state);
  assert.equal(deliverPost({ ...state, day: 3 }).life.social.messages.length, 0);
  state = deliverPost(deliverPost({ ...state, day: 4 }));
  assert.equal(state.life.social.messages.length, 1);
  assert.equal(state.life.social.messages[0].from, 'Mum');
});

test('Kavya hangs three good prints, pays on Monday, and sells each one once', () => {
  let state = at(3, 12);
  for (const [i, { id }] of SUBJECTS.slice(0, 5).entries()) state = keep(state, id, i ? 5 : 2).state;
  assert.equal(sellable(state).length, 4);
  for (const id of sellable(state)) state = hang(state, id);
  assert.equal(state.life.outings.hanging.length, 3);
  assert.equal(canHang(state), false);
  assert.equal(settlePrints({ ...state, day: 7 }).earned, 0);
  const paid = settlePrints({ ...state, day: 8 });
  assert.equal(paid.earned, 330);
  assert.equal(sellable(paid.state).length, 1);
});

// --- Photographs ---

const PERFECT: Framing = { dx: 1 / 6, dy: -1 / 6, inside: 1, fills: 0.5, steady: 1 };

test('there are enough things to photograph, on every page', () => {
  assert.ok(SUBJECTS.length >= 30);
  for (const page of ['home', ...TRIP_IDS]) assert.ok(SUBJECTS.some(subject => subject.page === page));
  assert.equal(new Set(SUBJECTS.map(({ id }) => id)).size, SUBJECTS.length);
  for (const { box, look } of SUBJECTS) assert.ok(box || look);
});

test('a picture is judged by its frame, its light and its moment', () => {
  assert.ok(composition(PERFECT) > composition({ ...PERFECT, dx: 0.42 }));
  assert.ok(composition(PERFECT) > composition({ ...PERFECT, inside: 0.5 }));
  assert.ok(composition(PERFECT) > composition({ ...PERFECT, fills: 0.03 }));
  const fort = subjectOf('fortlake')!;
  assert.ok(lightFor(fort, at(38, 17.5)) > lightFor(fort, at(38, 12)));
  const day = Array.from({ length: 20 }, (_, i) => 23 + i).find(each => lightFor(fort, at(each, 17.5)) > 0.95)!;
  assert.equal(judge(fort, PERFECT, at(day, 17.5)).stars, 5);
  assert.ok(judge(fort, { ...PERFECT, dx: 0.5, inside: 0.4, steady: 0 }, at(day, 12)).stars <= 2);
});

test('only a better picture replaces the one in the album', () => {
  const first = keep(at(1, 17), 'bull', 3);
  assert.ok(first.first && first.better);
  assert.equal(keep(first.state, 'bull', 2).state.life.outings.album.bull.stars, 3);
  assert.equal(keep(first.state, 'bull', 4).state.life.outings.album.bull.stars, 4);
  assert.equal(stat(keep(first.state, 'bull', 2).state, 'photos'), 2);
});

// --- The letter ---

const listen = (state: SimState, id: LocalId): SimState => chapterFor(state, id) ? hear(state, id) : state;

test('the letter gets from its box to the bench, and everybody has something to say afterwards', () => {
  let state = at(1, 12);
  assert.equal(errand(state), null);
  for (let round = 0; round < 12 && letterStep(state) < 5; round++) {
    for (const id of LOCAL_IDS) state = listen(state, id);
    state = { ...state, day: state.day + 1 };
  }
  assert.equal(letterStep(state), 5);
  assert.equal(errand(state)!.place, 'indiagate');
  assert.equal(reunion({ ...state, minuteOfDay: 10 * 60 }), 'waiting');
  assert.equal(reunion({ ...state, minuteOfDay: 18 * 60 }), 'now');
  state = reunite(state);
  assert.equal(reunion(state), 'done');
  for (let round = 0; round < 8; round++) {
    for (const id of LOCAL_IDS) state = listen(state, id);
    state = { ...state, day: state.day + 1 };
  }
  for (const id of LOCAL_IDS) assert.equal(state.life.outings.heard[id], CHAPTERS[id].length, id);
});

test('one chapter a day, except for whoever holds the next piece of the letter', () => {
  const met = hear(at(1, 12), 'naseem');
  assert.equal(chapterFor(met, 'naseem'), null);
  const begun = hear({ ...met, day: 2 }, 'naseem');
  const captain = hear(begun, 'harpal');
  assert.equal(chapterFor(captain, 'harpal')?.step, 2);
});

test('there is always a way home at night, and each is a story once', () => {
  assert.ok(nightWays(at(1, 23.5, { balanceInr: 0 })).length > 0);
  const flowers = NIGHT_WAYS.find(({ id }) => id === 'flowers')!;
  const once = nightHome(arrive(at(1, 23.5), 'cp', null), flowers);
  assert.equal(once.life.outings.trip, null);
  assert.ok(nightHome(once, flowers).life.skills.charm === once.life.skills.charm);
  assert.equal(bringHome(bringHome(once, 'cp'), 'cp').life.outings.souvenirs.length, 1);
});
