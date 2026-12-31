import assert from 'node:assert/strict';
import { test } from 'node:test';
import { later, listen, reading, say, SILENCE, type Floor, type Said, type Weight } from './speech.ts';

const line = (words: string, weight: Weight = 'thought'): Said<string> => ({ words, weight, speaker: null, at: null, ms: 2000 });
const LONG = 'A line about the drum in the passage, which is not a swimming pool, whatever anybody says.';
const begun: Floor<string> = say(SILENCE as Floor<string>, line(LONG), 0);

test('a line stays long enough to be read, whatever its author asked for', () => {
  assert.equal(listen(begun, 2500).now!.words, LONG);
  assert.equal(listen(begun, reading(LONG)).now, null);
});

test('the next line waits its turn instead of cutting in', () => {
  const both = say(begun, line('And another thing.'), 200);
  assert.equal(both.now!.words, LONG);
  assert.equal(listen(both, 1000), both);
  assert.equal(listen(both, 4000).now!.words, 'And another thing.');
});

test('an answer comes at once and nothing follows it', () => {
  const answered = say(say(begun, line('Later.'), 100), line('Closed.', 'answer'), 200);
  assert.deepEqual([answered.now!.words, answered.waiting.length], ['Closed.', 0]);
});

test('a stale remark is dropped, and thoughts go before remarks', () => {
  const crowd = say(say(begun, line('Nice shoes.', 'aside'), 100), line('Rain.'), 150);
  assert.deepEqual(crowd.waiting.map(({ words }) => words), ['Rain.', 'Nice shoes.']);
  const after = listen(crowd, 4000);
  assert.deepEqual([after.now!.words, after.waiting.length], ['Rain.', 0]);
});

test('nobody says the same thing twice in a row', () => {
  assert.equal(say(begun, line(LONG), 900), begun);
});

test('nobody repeats a remark all afternoon, but an answer may be given twice', () => {
  const quiet = listen(begun, 20_000);
  assert.equal(say(quiet, line(LONG), 60_000), quiet);
  assert.equal(say(quiet, line(LONG, 'answer'), 60_000).now!.words, LONG);
  assert.equal(say(quiet, line(LONG), 600_000).now!.words, LONG);
});

test('what is said behind an open menu waits for it to close', () => {
  const behind = later(SILENCE as Floor<string>, line('Rain.'), 0);
  assert.equal(behind.now, null);
  assert.equal(listen(behind, 1000).now!.words, 'Rain.');
});
