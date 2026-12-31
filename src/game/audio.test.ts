import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./audio.ts', import.meta.url), 'utf8');

/** The names in `export type Name = 'a' | 'b';`. Read as text, because types are gone at run time. */
function namesIn(type: string): string[] {
  const body = source.match(new RegExp(`type ${type} =([^;]+);`))![1];
  return [...body.matchAll(/'([^']+)'/g)].map(([, name]) => name);
}

function missing(files: string[]): string[] {
  return files.filter((file) => !existsSync(new URL(`../../public/sounds/${file}.wav`, import.meta.url)));
}

test('every cue and every bed has a sound file', () => {
  assert.deepEqual(missing(namesIn('Cue')), []);
  assert.deepEqual(missing(namesIn('Bed').map((name) => 'bed-' + name)), []);
});

test('every effect played by name has a sound file', () => {
  const played = [...source.matchAll(/\bsound\('([^']+)', [\d.]+/g)].map(([, name]) => name);
  assert.ok(played.length > 15);
  assert.deepEqual(missing(played), []);
});
