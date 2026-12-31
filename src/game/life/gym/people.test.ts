import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { marksAt } from './marks.ts';
import { patchGym } from './membership.ts';
import { LINES, mayAsk, pastTen, PEOPLE, questionOf, QUESTIONS, quiz, say, SCENES, sceneWith, wantsLetter, type PersonId } from './people.ts';

const busy = (state: SimState): SimState => patchGym(state, { visits: { popular: 9, fittown: 9, twentyfour: 9 }, clean: { bench: 12, vicky: 4 }, scenes: { ...state.life.gym.scenes, asked: 6 } });
const tomorrow = (state: SimState, days = 1): SimState => ({ ...state, day: state.day + days });

test('everybody has one thing to say a day, and every story can be heard to its end', () => {
  for (const person of Object.keys(SCENES) as PersonId[]) {
    let state = busy(createInitialState());
    for (const expected of SCENES[person]!) {
      const scene = sceneWith(state, person);
      assert.equal(scene, expected, person);
      state = say(state, person, scene!.replies[0]);
      assert.equal(sceneWith(state, person), null, `${person} says one thing a day`);
      state = tomorrow(state, 8);
    }
    assert.equal(sceneWith(state, person), null, `${person} is done`);
    assert.ok(LINES[person].length, person);
  }
  assert.equal(Object.keys(LINES).length, Object.keys(PEOPLE).length);
});

test('Hari counts past ten only after somebody has stood there', () => {
  let state = busy(createInitialState());
  assert.equal(pastTen(state), false);
  for (let i = 0; i < 3; i++) state = tomorrow(say(state, 'hari', SCENES.hari![i].replies[0]));
  assert.equal(pastTen(state), true);
});

test('the hill takes a week', () => {
  let state = busy(createInitialState());
  for (let i = 0; i < 3; i++) state = tomorrow(say(state, 'meenakshi', SCENES.meenakshi![i].replies[0]));
  assert.equal(sceneWith(state, 'meenakshi'), null);
  assert.ok(sceneWith(tomorrow(state, 7), 'meenakshi'));
});

test('one question a night, and six nights to the list', () => {
  let state = say(createInitialState(), 'harish', SCENES.harish![0].replies[0]);
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    assert.ok(mayAsk(state));
    seen.add(questionOf(state).asks);
    state = quiz(state, i % 2 === 0);
    assert.equal(mayAsk(state), false);
    state = tomorrow(state);
  }
  assert.equal(seen.size, 6);
  assert.equal(sceneWith(state, 'harish'), SCENES.harish![1]);
  assert.ok(QUESTIONS.every(({ answers }) => new Set(answers).size === answers.length));
});

test('a letter needs a doctor he knows and a membership to freeze', () => {
  const known = patchGym(createInitialState(), { scenes: { leela: 2 } });
  assert.equal(wantsLetter(known), false);
  const member = { plan: 'month', from: 1, until: 7, paid: 1300, renews: true, loan: false, freezes: 0, frozenUntil: 0 } as const;
  assert.equal(wantsLetter(patchGym(known, { members: { twentyfour: member } })), true);
});

test('the board shows his best beside the house mark, and only a better one beats it', () => {
  const start = createInitialState();
  assert.ok(marksAt(start, 'popular').every(({ beaten }) => !beaten));
  const withBench = (load: number) => ({ ...start, life: { ...start.life, gym: { ...start.life.gym, records: { bench: { load, reps: 5, day: 1 } } } } });
  const bench = (load: number) => marksAt(withBench(load), 'fittown').find(({ station }) => station === 'bench')!;
  assert.equal(bench(60).beaten, false);
  assert.equal(bench(65).beaten, true);
});
