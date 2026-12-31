import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { message, patchSocial, readFrom, setFriend, socialSchema, unread } from './social.ts';
import { stat } from './stats.ts';
import { dogOf, droneDue, droneSeen, feed, findOf, FINDS, nameDog, setStaying, takeFind, tidyDogName, TRUST, wantsName } from './stories/dog.ts';
import { acquainted, calledToday, hangUp, morningPost, NEWS, sendHome } from './stories/family.ts';
import { buyBiscuits, buyGift, give, has, mayGive } from './stories/giving.ts';
import { PEOPLE } from './stories/index.ts';
import { ask, favours, perkOf } from './stories/perks.ts';

const on = (day: number, state = createInitialState()): SimState => ({ ...state, day, minuteOfDay: 12 * 60 });
const friend = (points: number): SimState => setFriend(on(2), 'aunty', { met: true, points });

test('friendships from before there were stories still load', () => {
  const old = { friends: { rohit: { points: 320, talkedOn: 4, giftedOn: 0, scenes: 0 } }, partner: null, petName: null, gifts: {}, messages: [{ from: 'Raghu', text: 'Tea?', day: 3, read: false }] };
  const social = socialSchema.parse(old);
  assert.equal(social.friends.rohit.points, 320);
  assert.deepEqual(social.friends.rohit.heard, []);
  assert.equal(social.dog.trust, 0);
  assert.equal(social.messages.length, 1);
});

test('reading one sender leaves the others unread', () => {
  const state = message(message(on(2), 'Mum', 'Eat.'), 'Raghu', 'Tea?');
  assert.equal(unread(state), 2);
  assert.equal(unread(readFrom(state, 'Mum')), 1);
});

test('a loved present is worth more than a polite one, and nobody wants one every day', () => {
  const rich = { ...friend(300), balanceInr: 5000 };
  const [loved] = PEOPLE.aunty.loves;
  const after = (gift: 'ball' | typeof loved): number => give(buyGift(rich, 'store', gift), 'aunty', gift).state.life.social.friends.aunty.points;
  assert.ok(after(loved) > after('ball') && after('ball') > 300);
  const { state } = give(buyGift(rich, 'store', loved), 'aunty', loved);
  assert.equal(has(state, loved), 0);
  assert.equal(mayGive(on(3, state), 'aunty'), false);
  assert.equal(mayGive(on(5, state), 'aunty'), true);
});

test('favours come with hearts and rest between times', () => {
  assert.equal(perkOf(friend(200), 'aunty'), null);
  assert.equal(perkOf(friend(650), 'aunty')?.hearts, 6);
  const [grace] = favours(friend(300), 'aunty');
  const asked = ask(friend(300), 'aunty', grace);
  assert.equal(asked.rentDueDay, friend(300).rentDueDay + 3);
  assert.deepEqual(favours(asked, 'aunty'), []);
  assert.equal(favours(on(2 + grace.every, asked), 'aunty').length, 1);
});

test('a call home counts once a day and tells the serial in order', () => {
  const once = hangUp(on(2));
  assert.ok(calledToday(once));
  assert.equal(hangUp(once), once);
  assert.equal(hangUp(on(3, once)).life.social.episode, 2);
});

test('money sent home is heard of the next day, and never sent twice from an empty pocket', () => {
  assert.equal(sendHome({ ...on(2), balanceInr: 100 }, 500).life.social.sentOn, 0);
  const sent = sendHome({ ...on(2), balanceInr: 900 }, 500);
  assert.equal(stat(sent, 'sentHome'), 500);
  assert.equal(morningPost(sent).life.social.news, 0);
  const heard = morningPost(on(3, sent));
  assert.equal(heard.life.social.news, 1);
  assert.ok(heard.life.social.messages.some(({ text }) => text === NEWS[0].text));
  assert.equal(morningPost(heard), heard);
});

test('a quiet week brings one gentle message', () => {
  const quiet = (day: number, state?: SimState): SimState => morningPost(on(day, state));
  assert.ok(!quiet(5).life.social.messages.some(({ from }) => from === 'Mum'));
  const missed = quiet(9);
  assert.equal(missed.life.social.messages.filter(({ from }) => from === 'Mum').length, 1);
  assert.ok(!quiet(10, patchSocial(missed, { messages: [] })).life.social.messages.some(({ from }) => from === 'Mum'));
});

test('family have always known him', () => {
  const state = acquainted(on(1));
  assert.ok(state.life.social.friends.mom.met);
  assert.equal(acquainted(state), state);
});

/** Biscuits on as many days as it takes. */
function befriended(): SimState {
  let state = on(1);
  for (let day = 1; day <= TRUST; day++) state = feed(buyBiscuits(buyBiscuits(on(day, state))));
  return state;
}

test('the dog takes her days, one biscuit at a time', () => {
  assert.equal(feed(on(1)).life.social.dog.trust, 0);
  const twice = feed(feed(buyBiscuits(buyBiscuits(on(1)))));
  assert.equal(dogOf(twice).trust, 1);
  assert.equal(nameDog(twice, 'Fuse').life.social.petName, null);
  assert.ok(wantsName(befriended()));
  assert.equal(nameDog(befriended(), '  Old   Fuse<b> ').life.social.petName, 'Old Fuseb');
  assert.equal(tidyDogName('!!'), '');
});

test('she brings something new at most once a day, and nothing while she stays at home', () => {
  let state = nameDog(befriended(), 'Fuse');
  for (let day = 5; day < 60; day++) {
    state = on(day, state);
    assert.equal(findOf(setStaying(state, true)), null);
    const find = findOf(state);
    if (!find) continue;
    state = takeFind(state, find);
    assert.equal(findOf(state), null);
  }
  assert.equal(dogOf(state).found.length, FINDS.length);
});

test('a drone comes by day, only when she is with him, and never twice', () => {
  const his = nameDog(befriended(), 'Fuse');
  const seen = Array.from({ length: 40 }, (_, i) => on(5 + i, { ...his, minuteOfDay: 0 })).map(state => ({ ...state, minuteOfDay: 18.5 * 60 })).filter(droneDue);
  assert.ok(seen.length > 5 && seen.length < 30);
  for (const state of seen) {
    assert.ok(!droneDue({ ...state, minuteOfDay: 23 * 60 }));
    assert.ok(!droneDue(setStaying(state, true)));
    assert.ok(!droneDue(droneSeen(state)));
  }
});
