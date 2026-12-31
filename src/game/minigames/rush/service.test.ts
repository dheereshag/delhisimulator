import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Dare, dareFor, DARES, PRIZE, type DareId } from './dare.ts';
import { Guest } from './guest.ts';
import { EXTRAS, GUESTS, type GuestId } from './orders.ts';
import { Service, starsFor, type RushEvent, type RushOptions } from './service.ts';
import { Stove } from './stove.ts';
import { MOUTH, Tray, TRAY } from './tray.ts';

const DT = 1 / 60;

function seeded(seed: number): () => number {
  let s = seed * 7919 + 17;
  return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

interface Hands {
  /** Seconds between two things he does. */
  pause: number;
  /** How far off the line he stops, at most. */
  shaky: number;
  /** Chance of reaching for the wrong tin. */
  clumsy: number;
  /** Foam at which he looks at the pan. */
  looks: number;
}

/** Plays a rush the way a person would, one thing after another. */
function play(hands: Hands, options: RushOptions, seed: number): { service: Service; events: RushEvent[] } {
  const random = seeded(seed);
  const service = new Service({ ...options, random });
  const events: RushEvent[] = [];
  let [busy, stopAt, holding] = [0, 0, false];
  const work = (): void => {
    const { guest, stove, tray } = service;
    if (tray) return;
    if (holding) {
      if (guest && guest.fill < stopAt) return;
      service.release();
      holding = false;
      busy = hands.pause;
    } else if ((busy -= DT) > 0) return;
    else if (stove.foam > hands.looks) {
      service.lift();
      busy = hands.pause;
    } else if (service.walker) service.remind();
    else if (service.coins.length > 2) service.sweep();
    else if (guest && guest.quality === null && stove.cups > 1) {
      stopAt = guest.line + (random() * 2 - 1) * hands.shaky;
      service.press();
      holding = true;
    } else if (guest) {
      const next = EXTRAS.find(extra => guest.left(extra) > 0);
      if (next) service.add(random() < hands.clumsy ? 'bun' : next);
      busy = Math.max(0.26, hands.pause * 0.7);
    }
  };
  const walkTray = (): void => {
    if (!service.tray) return;
    const over = service.tray.glass !== null;
    if (over && random() > hands.clumsy) service.press();
    else service.release();
  };
  for (let t = 0; t < 140 && !service.over; t += DT) {
    work();
    walkTray();
    events.push(...service.step(DT));
  }
  return { service, events };
}

const NEW: Hands = { pause: 0.85, shaky: 0.14, clumsy: 0.12, looks: 0.55 };
const FAIR: Hands = { pause: 0.42, shaky: 0.085, clumsy: 0.04, looks: 0.5 };
const GOOD: Hands = { pause: 0.2, shaky: 0.05, clumsy: 0, looks: 0.75 };
/** Good, and patient enough to wait for the foam and for a handful of coins. */
const DARING: Hands = { ...GOOD, looks: 0.8 };
const average = (hands: Hands, level = 1): number =>
  Array.from({ length: 30 }, (_, i) => play(hands, { level }, i + 1).service.points).reduce((sum, points) => sum + points, 0) / 30;

test('a rush lasts between sixty and a hundred seconds, tray and last orders included, and always ends', () => {
  for (const hands of [NEW, FAIR, GOOD]) {
    const { service, events } = play(hands, {}, 3);
    assert.ok(service.over);
    const seconds = service.clock + 10;
    assert.ok(seconds > 60 && seconds < 100, String(seconds));
    assert.equal(events.filter(({ type }) => type === 'end').length, 1);
  }
});

test('a rush in which he does nothing ends too, without a star', () => {
  const service = new Service({ random: seeded(5) });
  for (let t = 0; t < 140 && !service.over; t += DT) service.step(DT);
  assert.ok(service.over);
  assert.equal(starsFor(service.points), 0);
});

test('a beginner gets a star, practice gets two, and three want steady hands', () => {
  const [fresh, fair, good] = [average(NEW, 0), average(FAIR), average(GOOD)];
  assert.equal(starsFor(fresh), 1);
  assert.equal(starsFor(fair), 2);
  assert.equal(starsFor(good), 3);
});

test('one smooth pour to the line is perfect, topping up is only good, and too much is a spill', () => {
  const guest = (): Guest => new Guest('aunty', { glass: 'full', needs: {} }, 0);
  const pour = (one: Guest, to: number): void => { while (one.fill < to) one.flow(DT); };
  const smooth = guest();
  pour(smooth, 0.8);
  assert.equal(smooth.stop(), 'perfect');
  const twice = guest();
  pour(twice, 0.4);
  assert.equal(twice.stop(), 'short');
  pour(twice, 0.8);
  assert.equal(twice.stop(), 'good');
  const greedy = guest();
  pour(greedy, 0.95);
  assert.equal(greedy.stop(), 'brim');
});

test('ginger wants a steady hand: frantic blows slide off, slow ones count but do not sing', () => {
  const guest = new Guest('aunty', { glass: 'full', needs: { ginger: 1 } }, 0);
  guest.become('waiting');
  const after = (seconds: number): string => {
    guest.step(seconds);
    return guest.crush();
  };
  assert.deepEqual([after(1), after(0.05), after(0.3), after(0.9)], ['crisp', 'slip', 'crisp', 'dull']);
  assert.equal(guest.left('ginger'), 0);
});

test('the pan fills the kettle when it is caught, tastes best at the rim, and makes a mess when it is not', () => {
  const stove = new Stove();
  stove.pour(8);
  assert.equal(stove.pour(1), false);
  assert.equal(stove.lift(), 'early');
  while (stove.foam < 0.8) stove.step(DT);
  assert.equal(stove.lift(), 'rim');
  assert.ok(stove.cups > 4 && stove.fresh > 0);
  let over = false;
  for (let t = 0; t < 20 && !over; t += DT) over = stove.step(DT);
  assert.ok(over);
  assert.ok(stove.heat === 0);
});

test('twelve glasses fill to a steady hand, and holding all the way only waters the counter', () => {
  const run = (hold: (tray: Tray) => boolean): Tray => {
    const tray = new Tray();
    while (!tray.over) tray.step(DT, hold(tray));
    return tray;
  };
  const steady = run(tray => tray.glass !== null);
  assert.deepEqual([steady.filled, steady.dribbles], [TRAY, 0]);
  assert.ok(run(() => true).dribbles >= TRAY - 1);
  assert.equal(run(() => false).filled, 0);
  assert.ok(MOUTH > 0.5);
});

test('wrong tins, spills and people who give up end a combo', () => {
  const service = new Service({ random: seeded(9), tray: false });
  for (let t = 0; t < 1.6; t += DT) service.step(DT);
  service.combo = 4;
  service.add('samosa');
  assert.equal(service.combo, 0);
  service.combo = 4;
  service.press();
  for (let t = 0; t < 3; t += DT) service.step(DT);
  assert.equal(service.combo, 0);
});

test('the regular shows what he drinks once, and says only “the usual” after that', () => {
  const { events, service } = play(GOOD, { level: 1 }, 4);
  const visits = events.flatMap(event => event.type === 'arrive' && event.guest.who === service.regular.who ? [event.guest] : []);
  assert.ok(visits.length >= 2);
  assert.deepEqual(visits.map(({ usual }) => usual), visits.map((_, i) => i > 0));
  assert.ok(visits.every(({ order }) => order === service.regular.order));
});

test('a policeman who forgets to pay does so when he is shown the price, and not otherwise', () => {
  for (const reminds of [true, false]) {
    const service = new Service({ random: seeded(2), tray: false });
    const guest = new Guest('police', { glass: 'half', needs: {} }, 0, { forgets: true });
    guest.become('waiting');
    service.slots[0] = guest;
    service.press();
    while (guest.fill < guest.line) service.step(DT);
    service.release();
    assert.equal(service.walker, guest);
    if (reminds) service.remind();
    for (let t = 0; t < 3; t += DT) service.step(DT);
    service.sweep();
    assert.equal(service.tin > 0, reminds);
  }
});

test('nobody asks for something that is not on the counter', () => {
  const { events } = play(GOOD, { pantry: ['sugar', 'ginger'], level: 3 }, 6);
  const wanted = new Set(events.flatMap(event => event.type === 'arrive' ? Object.keys(event.guest.order.needs) : []));
  assert.ok([...wanted].every(extra => ['sugar', 'ginger'].includes(extra)));
  assert.ok((Object.keys(GUESTS) as GuestId[]).length >= 12);
});

test('a wedding brings three trays, each quicker than the last, and ends in time', () => {
  const { service, events } = play(GOOD, { wedding: true }, 8);
  assert.equal(events.filter(({ type }) => type === 'tray').length, 3);
  assert.ok(service.over && service.trayFilled > TRAY * 2);
  assert.ok(service.clock < 60, String(service.clock));
  const average = (hands: Hands): number => Array.from({ length: 20 }, (_, i) => play(hands, { wedding: true }, i + 1).service.points).reduce((sum, points) => sum + points, 0) / 20;
  assert.ok(starsFor(average(NEW), true) < 3 && starsFor(average(GOOD), true) === 3);
});

test('every dare can be won by somebody good, none by somebody idle, and no two in a row are the same', () => {
  for (const dare of Object.keys(DARES) as DareId[]) {
    const wins = Array.from({ length: 20 }, (_, i) => play(DARING, { level: 1, dare }, i + 1).events.filter(({ type }) => type === 'dare').length);
    assert.ok(wins.every(times => times <= 1));
    assert.ok(wins.filter(Boolean).length >= 8, `${dare} ${wins.join('')}`);
    const idle = new Service({ dare, random: seeded(1) });
    for (let t = 0; t < 140 && !idle.over; t += DT) idle.step(DT);
    assert.ok(!idle.dare!.won, dare);
  }
  for (let rushes = 1; rushes < 20; rushes++) assert.notEqual(dareFor(rushes), dareFor(rushes + 1));
});

test('a won dare pays once, in points and in tips', () => {
  const service = new Service({ random: seeded(3), dare: 'sweep', tray: false });
  service.step(DT);
  service.coins = Array.from({ length: 5 }, (_, id) => ({ id, slot: id % 4, value: 10, age: 0 }));
  service.sweep();
  const [points, tips] = [service.points, service.tips];
  assert.ok(service.step(DT).some(({ type }) => type === 'dare'));
  assert.deepEqual([service.points - points, service.tips - tips], [PRIZE.points, PRIZE.tip]);
  assert.ok(!service.step(DT).some(({ type }) => type === 'dare'));
  assert.equal(new Dare('rim').won, false);
});
