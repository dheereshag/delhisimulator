import assert from 'node:assert/strict';
import test from 'node:test';
import { festivalOn } from '../../calendar.ts';
import { clearLine, open } from '../../city/ground.ts';
import { NODES } from '../../city/paths.ts';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { befriend, friendOf, hearts, setFriend, type FriendId } from '../social.ts';
import { stat } from '../stats.ts';
import { FRIEND_IDS, isFamily, PEOPLE } from './index.ts';
import { ask, favours, gistOf } from './perks.ts';
import { finishStep, invite, looked, openNow, postOf, replied, searching, sceneOf, stepOf, storyOver } from './story.ts';
import { SPOTS } from './spots.ts';
import { answered, nextTalk } from './talk.ts';
import type { Question } from './types.ts';

const at = (day: number, hour: number, state = createInitialState()): SimState => ({ ...state, day, minuteOfDay: hour * 60 });
const close = (id: FriendId, state = at(2, 12)): SimState => setFriend(state, id, { met: true, points: 1000 });

test('everybody has enough to say, and always something kind to answer', () => {
  let total = 0;
  for (const id of FRIEND_IDS) {
    const { talks, idle, story, hello } = PEOPLE[id];
    total += talks.length;
    assert.ok(talks.length >= 8, id);
    assert.ok(idle.length >= 3 && story.length >= 4, id);
    assert.equal(new Set(talks.map(talk => talk.id)).size, talks.length, id);
    const asked = story.flatMap(({ steps }) => steps.flatMap(({ beats = [] }) => beats.filter((beat): beat is Question => typeof beat === 'object' && 'ask' in beat)));
    for (const { replies } of [hello, ...talks, ...asked]) assert.ok(replies.length >= 2 && replies.some(([, , liking]) => liking === 2), id);
  }
  assert.ok(total >= 100, String(total));
});

test('stories unlock in order, and birthdays have a day to themselves', () => {
  for (const id of FRIEND_IDS) {
    const needs = PEOPLE[id].story.map(scene => scene.hearts);
    assert.deepEqual(needs, [...needs].sort((a, b) => a - b), id);
    assert.equal(festivalOn(PEOPLE[id].birthday), null, id);
  }
  assert.equal(new Set(FRIEND_IDS.map(id => PEOPLE[id].birthday)).size, FRIEND_IDS.length);
});

test('every meeting place is on open ground that the footpaths reach', () => {
  for (const [id, spot] of Object.entries(SPOTS)) {
    if (id === 'lane') continue;
    assert.ok(open(spot, 5), id);
    if ('node' in spot) assert.ok(clearLine(NODES[spot.node], spot, 4), `${id} from ${spot.node}`);
  }
});

/** The first moment of the coming week when the next step can be done. */
function moment(state: SimState, id: FriendId): SimState | null {
  for (let day = state.day; day < state.day + 8; day++) for (let hour = 5; hour < 24; hour += 0.5) if (openNow(at(day, hour, state), id)) return at(day, hour, state);
  return null;
}

/** Plays somebody's story from beginning to end. */
function playThrough(id: FriendId): SimState {
  let state = close(id);
  for (let i = 0; i < 60 && !storyOver(state, id); i++) {
    if (!sceneOf(state, id)) state = invite(at(state.day + 1, 12, state)).state;
    const now = moment(state, id);
    assert.ok(now, `${id}: “${stepOf(state, id)?.goal}” can never be done`);
    if (stepOf(now, id)!.do === 'meet') assert.notDeepEqual(postOf(now, id), { inside: 'home' }, stepOf(now, id)!.goal);
    state = now;
    while (searching(state, id) && !searching(state, id)!.last) state = looked(state, id);
    state = finishStep(state, id);
  }
  return state;
}

test('every story can be played to its end, one scene a day', () => {
  for (const id of FRIEND_IDS) {
    const state = playThrough(id);
    assert.ok(storyOver(state, id), id);
    assert.equal(stat(state, 'storyScenes'), PEOPLE[id].story.length, id);
    assert.ok(state.day >= PEOPLE[id].story.length, id);
  }
});

test('a story waits until he is known well enough, and invites him once', () => {
  const shy = setFriend(at(2, 12), 'rohit', { met: true, points: 150 });
  assert.deepEqual(invite(shy).from, []);
  const { state, from } = invite(close('rohit'));
  assert.deepEqual(from, ['rohit']);
  assert.equal(state.life.social.messages.length, 1);
  assert.equal(state.life.social.followed, 'rohit');
  assert.deepEqual(invite(state).from, []);
});

test('a conversation counts once a day, and does not come back before the others have been had', () => {
  let state = at(2, 12);
  const said = new Set<string>();
  for (let day = 2; day < 9; day++) {
    state = at(day, 12, state);
    const talk = nextTalk(state, 'neha')!;
    assert.ok(!said.has(talk.key), talk.key);
    said.add(talk.key);
    state = answered(state, 'neha', talk, 0);
    assert.equal(nextTalk(state, 'neha'), null);
    assert.equal(answered(state, 'neha', talk, 0), state);
  }
  assert.ok(hearts(state, 'neha') >= 1);
});

test('nobody stands at a meeting place while they are drawn somewhere else', () => {
  for (const id of FRIEND_IDS.filter(friend => !isFamily(friend))) {
    for (let hour = 0; hour < 24; hour += 0.5) {
      const where = postOf(at(3, hour), id);
      if (hour >= 9 && hour < 18 && ['priya', 'rohit', 'neha', 'imran', 'kavya', 'boss'].includes(id)) assert.ok('inside' in where, `${id} at ${hour}`);
      if (hour >= 8 && hour < 21 && ['chai_tapri', 'general_store', 'mobile_shop'].includes(id)) assert.deepEqual(where, { inside: 'counter' });
    }
  }
});

test('a friend is made by degrees', () => {
  const state = befriend(at(2, 12), 'uncle', 4000);
  assert.equal(hearts(state, 'uncle'), 10);
  assert.equal(friendOf(state, 'uncle').scenes, 0);
});

test('five kind days are enough for a first scene', () => {
  let state = at(1, 12);
  for (let day = 1; day <= 5; day++) {
    state = at(day, 12, state);
    const talk = nextTalk(state, 'rohit')!;
    state = answered(state, 'rohit', talk, talk.replies.findIndex(([, , liking]) => liking === 2));
  }
  assert.ok(hearts(state, 'rohit') >= PEOPLE.rohit.story[0].hearts);
});

test('leaving in the middle of a scene and telling it again does not make a better friend', () => {
  const state = invite(setFriend(at(2, 12), 'rohit', { met: true, points: 300 })).state;
  const once = replied(state, 'rohit', 0, 0, ['Yes', 'Good', 2]);
  assert.ok(friendOf(once, 'rohit').points > 300);
  assert.equal(friendOf(replied(once, 'rohit', 0, 1, ['No', 'Oh', 2]), 'rohit').points, friendOf(once, 'rohit').points);
});

test('errands and searches wait until people are up, unless they say otherwise', () => {
  for (const id of FRIEND_IDS) PEOPLE[id].story.forEach(({ steps }, scenes) => steps.forEach((step, i) => {
    if (step.hours || (step.do !== 'errand' && step.do !== 'search')) return;
    const state = setFriend(at(2, 3), id, { met: true, points: 1000, scenes, step: i, invited: scenes + 1 });
    assert.ok(!openNow(state, id), step.goal);
    assert.ok(moment(state, id), step.goal);
  }));
});

test('a favour that is work takes its time, and no favour pays better than an evening of work', () => {
  for (const id of FRIEND_IDS) for (const perk of PEOPLE[id].perks) {
    const cash = perk.effects?.cash ?? 0;
    assert.ok(cash <= 500 && (cash <= 0 || perk.every >= 7), `${id}: ${perk.label}`);
    if (cash > 0) assert.ok(gistOf(perk).includes(String(cash)), perk.note);
  }
  const state = close('priya');
  const perk = favours(state, 'priya').find(({ minutes }) => minutes)!;
  const after = ask(state, 'priya', perk);
  assert.equal(after.minuteOfDay, state.minuteOfDay + perk.minutes!);
  assert.ok(!favours(after, 'priya').includes(perk));
});

test('the first cup at Raghu’s is a cup', () => {
  const state = at(1, 11);
  const talk = nextTalk(state, 'chai_tapri')!;
  assert.deepEqual([0, 1].map(answer => stat(answered(state, 'chai_tapri', talk, answer), 'chaiDrunk')), [1, 0]);
});
