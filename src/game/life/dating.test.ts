import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { lifeSchema } from './index.ts';
import { look, nextProfile, PROFILES } from './dating/app.ts';
import { meet, pass } from './dating/days.ts';
import { askOut, callOff, mayNotAsk, minutesLate, writeTo } from './dating/diary.ts';
import { alone, confession, evening, HONEST, meeting, remembering } from './dating/evening.ts';
import { feel, gapOf, talksDone, WEEKLY, would } from './dating/feelings.ts';
import { cannot, KIND_IDS, kindOf, slots, type KindId } from './dating/kinds.ts';
import { MISHAPS } from './dating/mishaps.ts';
import { scriptFor } from './dating/occasions.ts';
import { WOMEN, womanOf } from './dating/people.ts';
import { isAsk, type Ask, type Script } from './dating/script.ts';
import { hear, lateness, settle, settleAlone, type Outcome } from './dating/settle.ts';
import { openSpecials, saysYes } from './dating/specials.ts';
import { bondOf, datingOf, isMarried, livesWith, partnerOf, setBond, stageOf, WOMAN_IDS, type Plan, type WomanId } from './dating/state.ts';
import { appoint, cannotInvite, ceremony, engage, invite, JOBS, jobsFor, plan as arrange, SIZES, trouble, wed } from './dating/wedding.ts';

const start = (change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), balanceInr: 100_000, phase: 'exploring', ...change });
const asks = ({ parts }: Script): Ask[] => parts.flatMap(part => 'talk' in part ? part.talk.filter(isAsk) : []);

/** Answers everything with whichever reply is best for the three feelings, or the first that sets a flag. */
function answers(script: Script, flag?: string): Outcome {
  const sum = (ask: Ask, i: number): number => Object.values(ask.replies[i].feel).reduce((all, one) => all + one, 0) + (ask.replies[i].flag === flag ? 100 : 0) + (ask.replies[i].flag === 'mended' ? 50 : 0);
  return Object.fromEntries(asks(script).map(ask => ['ask:' + ask.id, ask.replies.map((_, i) => i).sort((a, b) => sum(ask, b) - sum(ask, a))[0]]));
}
const go = (state: SimState, who: WomanId, kind: string, flag?: string, late = 0): SimState => {
  const plan: Plan = { who, kind, day: state.day, minute: state.minuteOfDay, late: false };
  const script = scriptFor(state, plan, late);
  return settle(state, plan, script, { ...answers(script, flag), act: 0.8, quiet: 1 }, late);
};
/** Another day in which nobody forgets the washing up. */
const sleep = (state: SimState): SimState => {
  const next = { ...state, day: state.day + 1, minuteOfDay: 600, balanceInr: 100_000 };
  const { sinks } = datingOf(next);
  return pass({ ...next, life: { ...next.life, dating: { ...datingOf(next), sinks: { ...sinks, his: sinks.hers } } } }, state);
};

test('six grown women, each written out in full', () => {
  for (const id of WOMAN_IDS) {
    const { age, facts, questions, goal, says, talks } = womanOf(id);
    assert.ok(age >= 25 && age <= 32);
    assert.ok(facts.length >= 5 && questions.length >= 4 && goal.steps.length === 8 && says.good.length === 3);
    assert.equal(Object.keys(talks).length, 4);
    assert.equal(new Set(facts.map(fact => fact.id)).size, facts.length);
  }
});

test('nobody has a price: no reply that costs money or skill wins interest by itself', () => {
  const ring = asks(scriptFor(setBond(meet(start(), 'noor'), 'noor', { stage: 'together' }), { who: 'noor', kind: 'propose' }, 0))[0];
  assert.ok(ring.replies.every(({ feel: change }) => Object.keys(change).length === 0));
});

test('feelings grow by so much a week, and fall as fast as they like', () => {
  const state = feel(feel(meet(start(), 'anjali'), 'anjali', { comfort: 30 }), 'anjali', { comfort: 30 });
  assert.ok(bondOf(state, 'anjali').comfort <= 16 + WEEKLY);
  assert.equal(bondOf(feel(state, 'anjali', { comfort: -90 }), 'anjali').comfort, 0);
  const later = feel({ ...state, day: 8 }, 'anjali', { comfort: 10 });
  assert.equal(bondOf(later, 'anjali').comfort, bondOf(state, 'anjali').comfort + 10);
});

test('a stranger cannot be asked, and somebody who has just met him is asked a little later', () => {
  assert.equal(mayNotAsk(start(), 'ishita'), 'You have not met');
  const met = setBond(meet(start(), 'ishita'), 'ishita', { interest: 10 });
  const asked = askOut(met, 'ishita', 'coffee', { day: 2, minute: 1140 });
  assert.equal(datingOf(asked).answers[0].plan, null);
  const told = pass({ ...asked, minuteOfDay: asked.minuteOfDay + 60 }, asked);
  assert.equal(datingOf(told).notes.at(-1)!.text, WOMEN.ishita.says.notYet);
  assert.match(mayNotAsk({ ...told, day: 1 }, 'ishita')!, /quiet/);
});

test('after a second no the friendship is warmer, and she can still change her mind', () => {
  const met = setBond(meet(start(), 'samira'), 'samira', { interest: 10, noes: 1 });
  const asked = askOut(met, 'samira', 'coffee', { day: 2, minute: 1140 });
  assert.equal(datingOf(asked).answers[0].text, WOMEN.samira.says.no);
  assert.ok(bondOf(asked, 'samira').comfort > bondOf(met, 'samira').comfort);
  assert.equal(mayNotAsk({ ...asked, day: 5, life: { ...asked.life, dating: { ...datingOf(asked), answers: [] } } }, 'samira'), null);
});

test('she says yes, he is there, and she tells him something that he can use later', () => {
  const met = setBond(meet(start({ day: 2, minuteOfDay: 600 }), 'noor'), 'noor', { interest: 40, comfort: 30, trust: 30 });
  const slot = slots(met, 'puri')[0];
  const asked = askOut(met, 'noor', 'puri', slot);
  const sure = pass({ ...asked, minuteOfDay: 660 }, asked);
  assert.deepEqual(datingOf(sure).plan, { who: 'noor', kind: 'puri', late: false, ...slot });
  const after = go({ ...sure, ...{ day: slot.day, minuteOfDay: slot.minute } }, 'noor', 'puri');
  assert.equal(stageOf(after, 'noor'), 'seeing');
  assert.deepEqual(bondOf(after, 'noor').told, ['hall']);
  assert.ok(asks(evening({ ...after, day: after.day + 1 }, 'noor', 'garden', 0)).some(({ id }) => id === 'back:hall'));
});

test('admitting that he forgot is never the worst answer', () => {
  for (const { facts } of Object.values(WOMEN)) for (const fact of facts) {
    const { replies } = remembering(fact, 0.5);
    const worth = replies.map(({ feel: change }) => (change.interest ?? 0) + (change.comfort ?? 0) + (change.trust ?? 0));
    const honest = replies.findIndex(({ label }) => label === HONEST);
    assert.ok(worth[honest] > Math.min(...worth) && worth[honest] < Math.max(...worth));
  }
});

test('forty-six minutes late is an evening alone, and a warning helps against anything less', () => {
  const met = setBond(meet(start({ day: 3, minuteOfDay: 1140 }), 'anjali'), 'anjali', { stage: 'seeing', trust: 50 });
  const waiting = { ...met, life: { ...met.life, dating: { ...datingOf(met), day: 3, plan: { who: 'anjali' as const, kind: 'coffee', day: 3, minute: 1140, late: false } } } };
  assert.equal(minutesLate(waiting, { day: 3, minute: 1140 }), 0);
  assert.ok(datingOf(pass({ ...waiting, minuteOfDay: 1180 }, waiting)).plan);
  const gone = pass({ ...waiting, minuteOfDay: 1186 }, waiting);
  assert.equal(datingOf(gone).plan, null);
  assert.equal(bondOf(gone, 'anjali').quarrel, 'late');
  assert.ok(bondOf(gone, 'anjali').trust < 40);
  assert.ok(lateness(30, true, 2).trust! > lateness(30, false, 2).trust!);
  assert.equal(datingOf(callOff(waiting)).plan, null);
});

test('something he hid comes out, and hurts more than saying it would have', () => {
  const met = setBond(meet(start({ day: 4 }), 'ishita'), 'ishita', { stage: 'together', dates: 3, trust: 60, comfort: 60 });
  const bribed = { ...met, life: { ...met.life, stats: { bribes: 1 } } };
  const ask = confession(bribed, WOMEN.ishita)!;
  const script: Script = { title: '', place: 'street', parts: [{ talk: [ask] }] };
  const honest = hear(bribed, 'ishita', script, { 'ask:confess': 0 });
  let lied = hear(bribed, 'ishita', script, { 'ask:confess': 1 });
  assert.equal(confession(honest, WOMEN.ishita), null);
  for (let i = 0; i < 12; i++) lied = pass({ ...lied, day: lied.day + 1 }, lied);
  assert.equal(bondOf(lied, 'ishita').quarrel, 'lie');
  assert.ok(bondOf(lied, 'ishita').trust < bondOf(honest, 'ishita').trust - 15);
});

test('two messages without an answer are enough', () => {
  const met = meet(start(), 'priya');
  const twice = writeTo(writeTo(met, 'priya', 'morning'), 'priya', 'joke');
  assert.equal(bondOf(twice, 'priya').waiting, 2);
  assert.equal(writeTo(twice, 'priya', 'joke'), twice);
});

test('her work goes on without him', () => {
  let state = meet(start(), 'kavya');
  for (let i = 0; i < 60; i++) state = pass({ ...state, day: state.day + 1 }, state);
  assert.equal(bondOf(state, 'kavya').goal, 8);
});

/** From a first hello to a wedding, answering kindly and never hurrying. */
function courtship(id: WomanId): SimState {
  let state = meet(start({ day: 2, minuteOfDay: 600 }), id);
  const kinds: KindId[] = ['coffee', 'garden', 'puri', 'walk', 'museum', 'books'];
  for (let i = 0; i < 60 && stageOf(state, id) !== 'engaged'; i++) {
    const special = openSpecials(state, id).find(one => one !== 'end' && (one !== 'propose' || saysYes(state, id)));
    if (special) state = go(state, id, special, special === 'propose' ? 'engaged' : special === 'movein' ? 'home' : undefined);
    else if (i % 2 === 0) state = go(state, id, kinds[i / 2 % kinds.length], 'yes');
    state = sleep(state);
  }
  return state;
}

for (const id of WOMAN_IDS) test(`${id} can be courted, quarrelled with, made up with and married`, () => {
  const engaged = courtship(id);
  const bond = bondOf(engaged, id);
  assert.equal(bond.stage, 'engaged', JSON.stringify({ ...bond, asked: 0 }));
  assert.equal(partnerOf(engaged), id);
  assert.equal(livesWith(engaged), id);
  assert.equal(talksDone(bond), 4);
  assert.ok(engaged.day > 21 && engaged.day < 62, `took until day ${engaged.day}`);
  assert.ok(datingOf(engaged).wedding);
});

test('three sizes of wedding, one disaster each, and a marriage at the end', () => {
  const base = engage(setBond(meet(start(), 'samira'), 'samira', { stage: 'engaged', marks: ['home'], trust: 90, comfort: 90 }), 'samira');
  for (const size of ['court', 'garden', 'band'] as const) {
    let state = arrange(base, { size });
    assert.match(cannotInvite(state)!, /Nobody/);
    for (const job of jobsFor(size)) state = appoint(state, job, JOBS[job].who[0]);
    assert.equal(cannotInvite(state), null);
    state = invite(state);
    assert.equal(state.balanceInr, 100_000 - SIZES[size].half);
    const wedding = datingOf(state).wedding!;
    assert.ok(wedding.day >= state.day + 5);
    assert.ok(jobsFor(size).includes(trouble(wedding)));
    assert.ok(ceremony(state)!.parts.length >= 6);
    const married = wed({ ...state, day: wedding.day }, 0.7);
    assert.ok(isMarried(married));
    assert.equal(stageOf(married, 'samira'), 'married');
    assert.equal(livesWith(married), 'samira');
  }
});

test('an evening alone does him as much good as one for two', () => {
  const state = start({ health: 50 });
  assert.equal(alone(state, 'garden').parts.length, 3);
  const out = settleAlone(state, 'garden');
  assert.ok(out.life.needs.fun > state.life.needs.fun + 10);
  assert.equal(datingOf(out).alone, 1);
});

test('the app shows ten people, three a day, and three of them exist', () => {
  let state = start();
  for (let i = 0; i < 3; i++) state = look(state, nextProfile(state)!.id, true);
  assert.equal(nextProfile(state), null);
  assert.ok(nextProfile({ ...state, day: 2 }));
  assert.equal(bondOf(state, 'anjali').interest, 24);
  assert.equal(stageOf(state, 'anjali'), 'stranger');
  assert.equal(PROFILES.filter(({ is }) => is).length, 3);
});

test('every kind of evening has a time, and says what is in the way when it has none', () => {
  const state = start({ day: 24, minuteOfDay: 420 });
  for (const id of KIND_IDS) assert.ok(slots(state, id, 28).length || cannot(state, id, 25, kindOf(id).hours[0] * 60), id);
  assert.match(cannot(state, 'abroad', 25, 540)!, /passport/);
  assert.ok(MISHAPS.length >= 8);
});

test('closeness can be seen from across the road', () => {
  const bond = bondOf(meet(start(), 'noor'), 'noor');
  assert.equal(gapOf(bond), 30);
  assert.equal(gapOf({ ...bond, comfort: 70, interest: 60 }), 0);
  assert.ok(!would.together(bond));
  assert.ok(meeting('noor').parts.length);
});

test('a save keeps all of it, and an old save starts afresh', () => {
  const state = courtship('anjali');
  const read = lifeSchema.parse(JSON.parse(JSON.stringify(state.life)));
  assert.deepEqual(read.dating, state.life.dating);
  const { dating: _gone, ...old } = state.life;
  assert.equal(lifeSchema.parse(JSON.parse(JSON.stringify(old))).dating.plan, null);
});

test('an evening that ends as friends ends, and leaves nothing unanswered', () => {
  const seeing = setBond(meet(start({ day: 20 }), 'anjali'), 'anjali', { stage: 'seeing', dates: 5, interest: 90, comfort: 90, trust: 90, waiting: 2 });
  const over = go(seeing, 'anjali', 'coffee', 'friends');
  const { stage, quietUntil, waiting, dates } = bondOf(over, 'anjali');
  assert.deepEqual([stage, quietUntil, waiting, dates], ['past', 23, 0, 6]);
  assert.ok(!datingOf(over).notes.some(({ text }) => WOMEN.anjali.says.good.includes(text)));
  assert.equal(stageOf(go({ ...over, day: 30 }, 'anjali', 'coffee'), 'anjali'), 'seeing');
});

test('two messages that she never answered do not outlast an ending', () => {
  const both = setBond(meet(meet(start(), 'anjali'), 'noor'), 'noor', { stage: 'seeing', waiting: 2 });
  const script: Script = { parts: [{ talk: [{ id: 'together', ask: '', replies: [{ label: '', answer: [], feel: {}, flag: 'yes' }] }] }] } as unknown as Script;
  const next = hear(both, 'anjali', script, { 'ask:together': 0 });
  assert.deepEqual([stageOf(next, 'noor'), bondOf(next, 'noor').waiting], ['past', 0]);
});
