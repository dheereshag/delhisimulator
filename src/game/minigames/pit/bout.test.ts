import assert from 'node:assert/strict';
import test from 'node:test';
import { Bout, FALLS, LEANS, LIMIT, STILL, type Moves } from './bout.ts';
import { LION, TOP, WRESTLERS, wrestlerAt, type Wrestler } from './wrestlers.ts';

const FRAME = 1 / 60;

function dice(seed: number): () => number {
  let n = seed * 7919;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

/** Somebody who reads what he sees after a moment, and is wrong now and then. */
function wrestle(him: Wrestler, { react, wrong = 0, power = 1, read = 1 }: { react: number; wrong?: number; power?: number; read?: number }, seed: number): Bout {
  const roll = dice(seed);
  const bout = new Bout({ him, power, wind: 1, read, roll });
  let [seen, since] = ['', 0];
  while (!bout.over) {
    const moves: Moves = { ...STILL };
    const { idea, phase } = bout;
    since = idea && idea.lean === seen ? since + FRAME : 0;
    seen = idea?.lean ?? '';
    if (phase.is === 'open') moves.throw = phase.left < 1.1 && Math.floor(bout.time * 60) % 7 === 0;
    else if (idea && since > react) moves.answer = roll() < wrong ? 'push' : LEANS[idea.lean].answer;
    else moves.breathe = !idea && bout.me.breath < 0.7;
    bout.step(FRAME, moves);
  }
  return bout;
}

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const wins = (him: Wrestler, how: Parameters<typeof wrestle>[1]): number => SEEDS.filter(seed => wrestle(him, how, seed).won).length;

test('nobody wins by standing there', () => {
  const bout = new Bout({ him: wrestlerAt(0), power: 1, wind: 1, roll: dice(3) });
  while (!bout.over) bout.step(FRAME, STILL);
  assert.equal(bout.won, false);
  assert.equal(bout.them.falls, FALLS);
  assert.ok(bout.time < LIMIT);
});

test('reading him slowly is enough for the first two', () => {
  assert.equal(wins(wrestlerAt(0), { react: 0.6 }), SEEDS.length);
  assert.ok(wins(wrestlerAt(1), { react: 0.6 }) >= 7);
});

test('training decides against somebody twice his size', () => {
  const [weak, strong] = [0.8, 1.45].map(power => wins(wrestlerAt(TOP), { react: 0.5, wrong: 0.2, power }));
  assert.ok(strong > weak, `${strong} against ${weak}`);
  assert.ok(strong >= 5);
});

test('answers without reading lose to anybody who feints', () => {
  assert.ok(wins(LION, { react: 0.05, wrong: 0.4 }) <= 2);
});

test('the first fall wakes him up', () => {
  const moments = SEEDS.flatMap((seed) => {
    const bout = new Bout({ him: wrestlerAt(TOP), power: 1.4, wind: 0.8, roll: dice(seed) });
    let since = 0;
    while (!bout.over) {
      since = bout.idea ? since + FRAME : 0;
      bout.step(FRAME, { ...STILL, throw: bout.phase.is === 'open', answer: bout.idea && since > 0.5 ? LEANS[bout.idea.lean].answer : null });
    }
    return bout.moments;
  });
  const woken = moments.filter(moment => moment === 'woken').length;
  assert.ok(woken > 0 && woken <= SEEDS.length);
});

test('knowing somebody makes him easier to read', () => {
  const slow = { react: 0.62, wrong: 0.12, power: 1.1 };
  const count = (read: number): number => SEEDS.filter(seed => wrestle(wrestlerAt(TOP), { ...slow, read }, seed).won).length;
  assert.ok(count(1.4) > count(1));
});

test('a bout that nobody finishes is over all the same', () => {
  const him = { ...WRESTLERS[0], bite: 0 };
  const bout = new Bout({ him, power: 1, wind: 1, roll: dice(9) });
  while (!bout.over) bout.step(FRAME, STILL);
  assert.ok(bout.time >= LIMIT);
  assert.equal(bout.me.falls + bout.them.falls, 0);
});

test('he can fight his way back once', () => {
  const bout = new Bout({ him: WRESTLERS[1], power: 1, wind: 1, roll: dice(4) });
  let saved = 0;
  while (!bout.over) {
    bout.step(FRAME, { ...STILL, answer: bout.phase.is === 'open' && Math.floor(bout.time * 60) % 6 === 0 ? 'pull' : null });
    saved += bout.moments.splice(0).filter(moment => moment === 'saved').length;
  }
  assert.equal(saved, 1);
});
