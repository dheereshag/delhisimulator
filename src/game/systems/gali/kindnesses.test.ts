import assert from 'node:assert/strict';
import test from 'node:test';
import { keeps, kindness, respectBy } from '../../life/lane.ts';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { giveTo, KINDNESSES, offerFrom } from './kindnesses.ts';
import { NEIGHBOURS } from './talk.ts';

const at = (minuteOfDay: number, change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), minuteOfDay, ...change });

test('every kindness is for somebody with a name, and worth doing', () => {
  assert.equal(new Set(KINDNESSES.map(({ id }) => id)).size, KINDNESSES.length);
  for (const { who, id, points, change } of KINDNESSES) {
    assert.ok(NEIGHBOURS[who], id);
    assert.ok(points > 0 || change, id);
  }
});

test('water is only carried while there is water, and only once a day', () => {
  assert.equal(offerFrom('kanta', at(700)), null);
  const offer = offerFrom('kanta', at(420))!;
  const after = giveTo(at(420), offer, true);
  assert.equal(after.life.gali.respect, at(420).life.gali.respect + offer.points);
  assert.equal(offerFrom('kanta', after), null);
});

test('money lent for a shutter leaves his pocket once', () => {
  const stranger = respectBy(at(700, { balanceInr: 5000 }), 20);
  assert.equal(offerFrom('shabnam', stranger), null, 'not before a good morning');
  const rich = kindness(stranger, 'talk-shabnam', 1);
  assert.ok(offerFrom('shabnam', rich)!.ask);
  const after = giveTo(rich, offerFrom('shabnam', rich)!, true);
  assert.equal(after.balanceInr, 3000);
  assert.ok(after.life.gali.respect > rich.life.gali.respect);
  assert.equal(offerFrom('shabnam', { ...after, day: after.day + 1 }), null);
  const back = { ...after, day: after.day + 21 };
  assert.equal(giveTo(back, offerFrom('shabnam', back)!, true).balanceInr, 5000);
});

test('nobody is offered what he cannot pay for', () => {
  const greeted = (balanceInr: number) => kindness(at(700, { balanceInr }), 'talk-harbans', 1);
  assert.equal(offerFrom('harbans', greeted(0)), null);
  assert.equal(offerFrom('harbans', greeted(1))?.id, 'ticket');
});

test('what happens only once is worth its points however busy the day was', () => {
  const busy = ['a', 'b', 'c', 'd'].reduce((state, id) => kindness(state, id, 9), respectBy(at(1300), 40));
  const after = giveTo(busy, offerFrom('omprakash', busy)!, true);
  assert.equal(after.life.gali.respect, busy.life.gali.respect + 7);
});

test('the lamp stays mended', () => {
  const trusted = respectBy(at(1300), 50);
  const offer = offerFrom('omprakash', trusted)!;
  assert.equal(offer.id, 'lamp');
  const after = giveTo(trusted, offer, true);
  assert.ok(keeps(after, 'bulb'));
  assert.notEqual(offerFrom('omprakash', { ...after, day: 2 })?.id, 'lamp');
});
