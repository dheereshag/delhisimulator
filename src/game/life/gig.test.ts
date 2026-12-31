import assert from 'node:assert/strict';
import test from 'node:test';
import { absoluteMinute, advanceMinutes, createInitialState } from '../simulation.ts';
import { surfaceAt } from '../surface.ts';
import type { SimState } from '../types.ts';
import { gigSchema, type Job } from './gig.ts';
import { answerTrouble, tripOf, troubleMenu } from './gig/door.ts';
import { DISHES, DROPS, KITCHENS, openAt, type DishId, type Drop, type DropId } from './gig/goods.ts';
import { GUESTS } from './gig/guests.ts';
import {
  bagSize, clearBoard, condition, FARE, givenUp, goOnline, JOINING_BONUS, knock, makeOffer, minutesFor, minutesLeft, PATIENCE, pickUp, refreshBoard,
  RIDES_AFTER, skipOffer, spoilRate, surge, takeOffer, TIERS,
} from './gig/orders.ts';
import { isPassenger, PASSENGERS } from './gig/passengers.ts';
import { REGULARS, type Regular } from './gig/regulars.ts';
import { laneAlong, lengthOf, PACE, pointAlong, roadDistance, route } from './gig/roads.ts';
import { abandon, BONUS, closeHalf, finish, RUINED, sceneFor, tierAfter } from './gig/settle.ts';
import { answersFor, possibleTroubles, settleTrouble, TROUBLES } from './gig/trouble.ts';
import { initialLife, lifeSchema, patchLife } from './index.ts';

const HOME = { x: 190, y: 330 };

function on(day = 2, minute = 13 * 60, deliveries = 20): SimState {
  const state: SimState = { ...createInitialState(), phase: 'exploring', alarmRinging: false, zone: 'street', day, minuteOfDay: minute, balanceInr: 500 };
  const { life } = state;
  return goOnline({ ...state, life: { ...life, stats: { deliveries }, needs: { energy: 80, fun: 50 } } }, true);
}

/** Lets the app think until it has offered something. */
function offered(state: SimState): SimState {
  for (let i = 0; i < 40 && !state.life.gig.board.length; i++) state = refreshBoard(advanceMinutes(state, 1), HOME);
  assert.ok(state.life.gig.board.length, 'no offer in forty minutes');
  return state;
}

/** An order in his hands, with anything about it changed. */
function carrying(state: SimState, change: Partial<Job> = {}): SimState {
  const ready = offered(state);
  const taken = takeOffer(ready, ready.life.gig.board[0].id, HOME);
  const [job] = taken.life.gig.bag;
  return pickUp(patchLife(taken, 'gig', { bag: [{ ...job, trouble: null, ...change }] }), job.id);
}

const food = { kind: 'food', dish: 'rolls', from: 'rolls', to: 'garden', who: 'guest-0' } as const;

test('distances follow the road, not the crow', () => {
  const sweets = KITCHENS.sweets.at;
  const library = DROPS.library.at;
  assert.ok(roadDistance(sweets, library) > 700, 'the library is behind the shops');
  const way = route(DROPS.maidan.at, DROPS.colony.at);
  assert.deepEqual(way[0], DROPS.maidan.at);
  assert.deepEqual(way.at(-1), DROPS.colony.at);
  assert.equal(Math.round(lengthOf(way)), roadDistance(DROPS.maidan.at, DROPS.colony.at));
  assert.deepEqual(pointAlong(way, 0), way[0]);
  assert.equal(pointAlong(way, lengthOf(way) + 5), null);
  const main = route({ x: 1500, y: 375 }, { x: 1900, y: 375 });
  assert.ok(laneAlong(main, 200)!.y < 375, 'keeps to the left going east');
  assert.ok(laneAlong(main.toReversed(), 200)!.y > 375, 'and going back');
  assert.equal(laneAlong(main, 500), null);
  assert.ok(roadDistance({ x: 700, y: 375 }, { x: 760, y: 375 }) === 60, 'two spots on one road');
});

test('everybody stands on the pavement, where a scooter can stop beside them', () => {
  for (const [id, { at }] of [...Object.entries(KITCHENS), ...Object.entries(DROPS).filter(([, drop]) => !(drop as Drop).about)]) {
    assert.equal(surfaceAt(at.x, at.y), 'paving', id);
    assert.ok(Math.hypot(at.x - route(at, HOME)[1].x, at.y - route(at, HOME)[1].y) < 72, id + ' is close to a road');
  }
  for (const { x, y } of DROPS.tree.about) assert.notEqual(surfaceAt(x, y), 'road');
});

test('older saves load, and a damaged order book empties itself without losing the rating', () => {
  const old = gigSchema.parse({ rating: 4.6, streak: 3, earnedToday: 90, earnedOn: 4 });
  assert.equal(old.tier, 0);
  assert.deepEqual(old.bag, []);
  const life = lifeSchema.parse({ ...initialLife(), gig: { rating: 4.6, board: [{ id: 'x' }], bag: 'soup' } });
  assert.equal(life.gig.rating, 4.6);
  assert.deepEqual([life.gig.board, life.gig.bag], [[], []]);
  const busy = carrying(on(), food);
  assert.deepEqual(gigSchema.parse(JSON.parse(JSON.stringify(busy.life.gig))), busy.life.gig);
});

test('the first order is Joseph’s breakfast, pays a bonus and cannot be late', () => {
  const state = offered({ ...on(1, 7 * 60 + 5, 0) });
  const [offer] = state.life.gig.board;
  assert.equal(offer.who, 'joseph');
  assert.ok(offer.fare >= FARE.base + JOINING_BONUS);
  const later = refreshBoard(advanceMinutes(state, 300), HOME);
  assert.equal(later.life.gig.board[0].id, offer.id, 'it waits for him');
  const taken = takeOffer(later, offer.id, HOME);
  assert.ok(minutesLeft(taken, taken.life.gig.bag[0]) >= 180);
  assert.equal(taken.life.gig.bag[0].trouble, null);
});

test('an ordinary ride is on time and a slow one is not', () => {
  const state = on();
  for (const px of [900, 1400, 2200]) {
    const minutes = minutesFor(state, 'food', px);
    assert.ok(9 + px / 190 < minutes, 'ordinary ' + px);
    assert.ok(14 + px / (PACE.ride * 0.6) > minutes, 'slow ' + px);
  }
});

test('the app is patient with a new rider and stops being so', () => {
  const [novice, old] = [on(2, 780, 0), on()].map(state => minutesFor(state, 'food', 1200));
  assert.equal(novice - old, 5);
});

test('whoever is still deep in his lane gets the time to leave it', () => {
  const state = on();
  const [near, deep] = [HOME, { ...HOME, lead: 1200 }].map(from => makeOffer(state, 12, from)!);
  assert.equal(deep.fare, near.fare);
  assert.equal(deep.away, near.away + 1200);
  assert.ok(deep.minutes - near.minutes >= 7);
});

test('offers stay sensible at every hour of a fortnight', () => {
  for (let day = 2; day < 16; day++) {
    for (let minute = 6 * 60; minute < 1440; minute += 55) {
      const state = on(day, minute);
      const offer = makeOffer(state, day * 1000 + minute, HOME);
      if (!offer) continue;
      assert.ok(offer.px > 90 && offer.px < 3200, `${offer.from} to ${offer.to} is ${offer.px}`);
      assert.ok(offer.fare >= 22 && offer.fare < 130, String(offer.fare));
      assert.ok(openAt(DROPS[offer.to].hours, minute), offer.to + ' is closed');
      assert.equal(offer.kind === 'ride', isPassenger(offer.who));
      if (offer.kind === 'food') assert.ok(offer.px > 450, 'worth starting the scooter for');
    }
  }
});

test('nobody orders bike taxis from a beginner, and without a scooter there is still work', () => {
  const kinds = (state: SimState) => new Set(Array.from({ length: 80 }, (_, i) => makeOffer(state, i, HOME)?.kind));
  assert.ok(!kinds(on(3, 780, RIDES_AFTER - 1)).has('ride'));
  assert.ok(kinds(on(3, 780, RIDES_AFTER)).has('ride'));
  for (const trouble of [{ petrolL: 0 }, { brokenLeg: true }, { day: 60 }]) {
    assert.deepEqual([...kinds({ ...on(), ...trouble })], ['walk'], JSON.stringify(trouble));
  }
});

test('accepting and giving up earns nothing and costs stars', () => {
  const state = offered(on());
  const { id } = state.life.gig.board[0];
  const taken = takeOffer(patchLife(state, 'gig', { streak: 4 }), id, HOME);
  const quit = abandon(taken, id, absoluteMinute(taken));
  assert.equal(quit.balanceInr, state.balanceInr);
  assert.ok(quit.life.gig.rating < state.life.gig.rating);
  assert.equal(quit.life.gig.streak, 0);
  assert.equal(refreshBoard(advanceMinutes(quit, 5), HOME).life.gig.board.length, state.life.gig.board.length - 1, 'and it is quiet for a while');
  assert.equal(abandon(quit, id, 0), quit);
});

test('switching the app off and on again brings neither new offers nor forgiveness', () => {
  const state = offered(on());
  const { id } = state.life.gig.board[0];
  const quit = abandon(takeOffer(state, id, HOME), id, absoluteMinute(state));
  const again = goOnline(goOnline(patchLife(quit, 'gig', { skips: 2 }), false), true);
  assert.equal(again.life.gig.nextAt, quit.life.gig.nextAt);
  assert.equal(again.life.gig.skips, 2);
});

test('an offer nobody answered is gone, also while he was indoors', () => {
  const state = offered(on());
  const later = advanceMinutes(state, 60);
  const [{ id }] = state.life.gig.board;
  assert.equal(takeOffer(later, id, HOME), later);
  assert.equal(clearBoard(later).life.gig.board.length, 0);
  assert.equal(clearBoard(state), state);
});

test('strangers do not come back the next day', () => {
  let state = on();
  const seen: string[] = [];
  for (let i = 0; i < 10; i++) {
    const ready = carrying(state, { ...food, who: makeOffer(state, 40 + i, HOME)!.who });
    const [{ id, who }] = ready.life.gig.bag;
    if (who.startsWith('guest-')) {
      assert.ok(!seen.includes(who), who);
      seen.push(who);
    }
    state = patchLife(finish(ready, id, 'warm')!.state, 'needs', { energy: 80 });
  }
  assert.ok(seen.length > 1);
});

test('turning everything down makes the app sulk', () => {
  let state = on();
  for (let i = 0; i < PATIENCE; i++) {
    state = offered(state);
    for (const { id } of state.life.gig.board.slice(1)) state = patchLife(state, 'gig', { board: state.life.gig.board.filter(one => one.id !== id) });
    state = skipOffer(state, state.life.gig.board[0].id);
  }
  assert.ok(state.life.gig.nextAt >= absoluteMinute(state) + 25);
});

test('soup suffers more than rolls, and the box and a good rider save both', () => {
  const lost = (dish: DishId, change = (state: SimState) => state) =>
    100 - condition(on(), knock(change(carrying(on(), { ...food, dish })), 'jolt', 0.8).life.gig.bag[0]);
  assert.ok(lost('soup') > lost('rolls') * 3);
  const boxed = lost('soup', state => patchLife(state, 'flat', { owned: ['box'] }));
  const skilled = lost('soup', state => patchLife(state, 'skills', { riding: 99999 }));
  assert.ok(boxed < lost('soup') && skilled < lost('soup'));
});

test('a beginner can fall over twice and still hear what Joseph has to say', () => {
  const start = carrying(on(1, 8 * 60, 0), { ...food, dish: 'jalebi', to: 'station', who: 'joseph' });
  const rough = ['crash', 'jolt', 'jolt', 'crash', 'skid', 'jolt'] as const;
  const state = rough.reduce((now, kind) => knock(now, kind, 0.8), start);
  assert.ok(condition(state, state.life.gig.bag[0]) >= RUINED);
});

test('soup goes cold in winter and kulfi melts in summer', () => {
  const winter = on(13, 7 * 60);
  const summer = on(38, 15 * 60);
  assert.ok(spoilRate(winter, 'soup') > spoilRate(summer, 'soup') * 2);
  assert.ok(spoilRate(summer, 'kulfi') > spoilRate(winter, 'kulfi') * 2);
  assert.equal(spoilRate(summer, 'goldfish'), 0);
});

test('only what he carries is shaken, and food still at the counter is not', () => {
  const ready = offered(on());
  const waiting = takeOffer(ready, ready.life.gig.board[0].id, HOME);
  assert.equal(knock(waiting, 'crash', 1), waiting);
});

test('rain, darkness and rush hour pay extra, up to a limit', () => {
  assert.equal(surge(on(3, 13 * 60)).share, 0);
  assert.ok(surge(on(3, 8 * 60 + 30)).share > 0);
  assert.match(surge(on(3, 23 * 60)).why, /night/);
  for (let day = 1; day < 57; day++) for (let hour = 0; hour < 24; hour++) assert.ok(surge(on(day, hour * 60)).share <= 0.6);
});

test('a good delivery pays by distance, and every fourth one of the day a bonus', () => {
  let state = on();
  for (let i = 1; i <= 4; i++) {
    const before = carrying(state, { ...food, px: 1500, fare: 140, id: 500 + i });
    const { state: after, result } = finish(before, before.life.gig.bag[0].id, 'warm')!;
    assert.equal(after.balanceInr, before.balanceInr + result.fare + result.tip + result.bonus);
    assert.equal(result.fare, 140);
    assert.ok(result.tip >= 0 && result.tip <= 45);
    assert.equal(result.bonus, i === 4 ? BONUS.rupees : 0);
    assert.ok(after.life.needs.energy < before.life.needs.energy);
    state = after;
  }
  assert.equal(state.life.gig.doneToday, 4);
  assert.equal(state.life.stats.deliveries, 24);
  const next = carrying({ ...state, day: 3 }, food);
  assert.equal(finish(next, next.life.gig.bag[0].id, 'warm')!.state.life.gig.doneToday, 1, 'yesterday does not count');
});

test('a record is news once, and not again with every order after it', () => {
  let state = patchLife(on(), 'gig', { best: { ...on().life.gig.best, day: 200, week: 200 } });
  const news = [1, 2, 3, 4].map(i => {
    const before = carrying(state, { ...food, px: 1500, fare: 140, id: 500 + i });
    const { state: after, result } = finish(before, before.life.gig.bag[0].id, 'left')!;
    state = after;
    return result.records;
  });
  assert.deepEqual(news, [[], ['day', 'week'], [], []]);
});

test('the phone stays quiet a little longer after every order of a day', () => {
  const pause = (doneToday: number): number => {
    const state = patchLife(carrying(on(), food), 'gig', { doneToday, earnedOn: 2, nextAt: 0 });
    return finish(state, state.life.gig.bag[0].id, 'warm')!.state.life.gig.nextAt - absoluteMinute(state);
  };
  assert.ok(pause(0) < 6);
  assert.ok(pause(6) > pause(3) && pause(3) > pause(0));
  assert.ok(pause(50) < 50);
});

test('dinner left with a neighbour is never perfect', () => {
  const state = carrying(on(), food);
  const { id } = state.life.gig.bag[0];
  assert.ok(finish(state, id, 'warm')!.result.perfect);
  const { state: after, result } = finish(state, id, 'left')!;
  assert.ok(!result.perfect && result.tip === 0);
  assert.equal(after.life.stats.perfectDeliveries ?? 0, state.life.stats.perfectDeliveries ?? 0);
});

test('late or broken pays less, but always something', () => {
  const state = carrying(on(), { ...food, fare: 140 });
  const { id } = state.life.gig.bag[0];
  const good = finish(state, id, 'warm')!.result;
  const late = finish(advanceMinutes(state, 90), id, 'warm')!.result;
  const broken = finish(knock(patchLife(state, 'gig', { bag: [{ ...state.life.gig.bag[0], damage: 90 }] }), 'jolt', 1), id, 'refund')!.result;
  assert.ok(good.perfect && good.stars === 5);
  assert.ok(late.stars < 4 && late.fare < good.fare && late.fare > 60);
  assert.ok(broken.fare >= 30 && broken.stars < 5 && !broken.perfect);
  assert.ok(givenUp(advanceMinutes(state, 200), state.life.gig.bag[0]));
});

test('every regular has a story that moves on once a meeting and ends with a present', () => {
  for (const [who, { beats, gift, home }] of Object.entries(REGULARS) as [string, Regular][]) {
    let state = on();
    beats.forEach((beat, i) => {
      const ready = carrying(state, { ...food, to: home, who });
      const [job] = ready.life.gig.bag;
      assert.equal(sceneFor(ready, job).beat, beat, who);
      state = finish(ready, job.id, 'warm')!.state;
      assert.equal(state.life.gig.keepsakes.includes(gift.id), i === beats.length - 1, who);
      state = patchLife({ ...state, day: state.day + 1 }, 'needs', { energy: 80 });
    });
    const again = carrying(state, { ...food, to: home, who });
    assert.ok(!beats.includes(sceneFor(again, again.life.gig.bag[0]).beat), who + ' has more to say afterwards');
  }
});

test('nobody tells a story over a ruined dinner', () => {
  const state = carrying(on(), { ...food, to: 'station', who: 'joseph', damage: 95 });
  const { state: after } = finish(state, state.life.gig.bag[0].id, 'warm')!;
  assert.equal(after.life.gig.met.joseph.times, 0);
});

test('promotion takes work and stars, and only a clear fall costs a tier', () => {
  const { deliveries, rating } = TIERS[1];
  assert.equal(tierAfter(0, deliveries, rating), 1);
  assert.equal(tierAfter(0, deliveries - 1, 5), 0);
  assert.equal(tierAfter(0, 500, rating - 0.1), 0);
  assert.equal(tierAfter(1, 500, rating - 0.2), 1);
  assert.equal(tierAfter(1, 500, rating - 0.5), 0);
  assert.equal(tierAfter(4, 500, 5), 4);
});

test('the box and a high tier make room for more', () => {
  const state = on();
  assert.equal(bagSize(state), 1);
  assert.equal(bagSize(patchLife(state, 'flat', { owned: ['box'] })), 2);
  assert.equal(bagSize(patchLife(patchLife(state, 'flat', { owned: ['box'] }), 'gig', { tier: 3 })), 3);
});

test('an exhausted rider gets no new orders', () => {
  const state = patchLife(on(), 'needs', { energy: 2 });
  assert.equal(refreshBoard(advanceMinutes(state, 30), HOME).life.gig.board.length, 0);
});

test('every answer to every trouble settles it, whatever the dice say', () => {
  for (const [id, { stage }] of Object.entries(TROUBLES)) {
    const base = carrying(on(), { ...food, to: 'colony', trouble: id, stage });
    const state = patchLife({ ...base, balanceInr: 0 }, 'gig', { toffees: 5 });
    const [job] = state.life.gig.bag;
    const answers = answersFor(state, id);
    assert.ok(answers.length >= 2, id);
    for (const answer of answers) for (const roll of [0, 0.999]) {
      const { state: after, says } = settleTrouble(state, job.id, answer.id, roll);
      assert.ok(says, id + ' ' + answer.id);
      assert.ok(after.balanceInr >= 0, id + ' costs money he may not have');
      assert.equal(after.life.gig.bag[0].trouble, null);
      assert.ok(after.life.gig.bag[0].fare > 0);
    }
  }
});

test('an answer comes out the same after loading an older save, and calls people by their names', () => {
  for (const id of Object.keys(TROUBLES)) {
    const state = carrying(on(), { ...food, to: 'colony', trouble: id, stage: TROUBLES[id as keyof typeof TROUBLES].stage });
    const [job] = state.life.gig.bag;
    assert.ok(troubleMenu(state, job)!.title);
    for (const answer of answersFor(state, id)) {
      const first = answerTrouble(state, job, answer.id);
      assert.deepEqual(answerTrouble(state, job, answer.id), first);
      assert.ok(!first.says.includes('{'), first.says);
    }
  }
});

test('favours last: a dog once met never asks again', () => {
  const state = carrying(on(), { ...food, to: 'colony', trouble: 'dog' });
  const [job] = state.life.gig.bag;
  assert.ok(possibleTroubles(state, job).includes('dog'));
  const { state: after } = settleTrouble(state, job.id, 'sit', 0);
  assert.ok(!possibleTroubles(after, job).includes('dog'));
});

test('a wrong pin is never far away, and the extra road adds time', () => {
  for (const to of ['station', 'colony', 'skyline', 'library', 'garden'] as const) {
    const state = carrying(on(), { ...food, to, at: DROPS[to].at, trouble: 'pin' });
    const [job] = state.life.gig.bag;
    const [moved] = settleTrouble(state, job.id, 'go', 0).state.life.gig.bag;
    assert.notEqual(moved.to, to);
    assert.deepEqual(moved.at, DROPS[moved.to as DropId].at);
    const px = roadDistance(job.at, moved.at);
    assert.ok(px < 1300, `${to} to ${moved.to} is ${px}`);
    assert.ok(moved.due - job.due >= Math.floor(px / PACE.ride), 'no time for the detour');
  }
});

test('support closes a wrong address for half the fare', () => {
  const state = carrying(on(), { ...food, fare: 140 });
  const { state: after, paid } = closeHalf(state, state.life.gig.bag[0].id);
  assert.equal(paid, 70);
  assert.equal(after.balanceInr, state.balanceInr + 70);
  assert.equal(after.life.gig.bag.length, 0);
});

test('passengers have something else to say on every ride for a while', () => {
  for (const [who, { trips }] of Object.entries(PASSENGERS)) {
    const after = (times: number) => tripOf(patchLife(on(), 'gig', { met: { [who]: { times, day: 1 } } }), who);
    const heard = Array.from({ length: trips.length + 2 }, (_, times) => after(times).talk);
    heard.forEach((talk, i) => assert.ok(talk.length >= 3, `${who} ${i}`));
    assert.equal(new Set(heard.map(talk => talk[0])).size, heard.length, who);
  }
});

test('everyone can be served, and every line fits its bubble', () => {
  for (const [who, { home, likes, hours, beats, after }] of Object.entries(REGULARS) as [string, Regular][]) {
    assert.ok(beats.length >= 4, who);
    const drop: Drop = DROPS[home];
    assert.ok(openAt(drop.hours, (hours ?? drop.hours)[0] % 1440), who + ' is behind a locked gate');
    for (const dish of likes) assert.ok(Object.values(KITCHENS).some(({ dishes }) => (dishes as readonly DishId[]).includes(dish)), dish);
    for (const { say, options } of [...beats, ...after]) for (const line of [say, ...options.flatMap(({ label, reply }) => [label, reply])]) {
      assert.ok(line.length <= 175 && !line.includes('"'), line);
    }
  }
  for (const { say, options } of GUESTS) assert.ok(say.length <= 175 && options.length === 2, say);
  for (const { trips, usual, from, to } of Object.values(PASSENGERS)) {
    assert.ok(trips.length && from.some(start => to.some(end => start !== end)));
    for (const { talk } of [...trips, usual]) for (const line of talk) assert.ok(line.length <= 120, line);
  }
  for (const { ouch } of Object.values(DISHES)) assert.ok(ouch.length);
});

test('the first order waits once, and not again beside itself or in the bag', () => {
  const state = offered(on(2, 13 * 60, 0));
  let waiting = state;
  for (let i = 0; i < 40; i++) waiting = refreshBoard(advanceMinutes(waiting, 1), HOME);
  assert.equal(waiting.life.gig.board.length, 1);
  const [{ id }] = state.life.gig.board;
  assert.equal(makeOffer(takeOffer(state, id, HOME), 9, HOME), null);
  assert.equal(makeOffer(skipOffer(state, id), 9, HOME)?.who, 'joseph');
});
