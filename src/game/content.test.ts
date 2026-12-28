import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Compiler } from 'inkjs/full';
import { deleteSave, parseSave, restoreState, saveGame, toSave } from './save.ts';
import { createInitialState } from './simulation.ts';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

test('a save round-trips and resumes awake', () => {
  const state = {
    ...createInitialState(),
    phase: 'exploring' as const,
    zone: 'gully' as const,
    balanceInr: 120,
    devices: { fanOn: true, lightOn: false, roomDoorOpen: true, mainGateOpen: true },
  };
  const save = parseSave(structuredClone(toSave(state, { x: 200, y: 280 })));
  assert.ok(save);
  assert.equal(save.x, 200);

  const restored = restoreState(save);
  assert.equal(restored.phase, 'exploring');
  assert.equal(restored.alarmRinging, false);
  assert.equal(restored.balanceInr, 120);
  assert.deepEqual(restored.devices, state.devices);
  assert.ok(restored.aqi > createInitialState().aqi);
});

test('corrupt or outdated saves are ignored', (t) => {
  t.mock.method(console, 'warn', () => {});
  const good = toSave(createInitialState(), { x: 80, y: 80 });
  assert.equal(parseSave({ ...good, health: 900 }), null);
  assert.equal(parseSave({ ...good, version: 2 }), null);
  assert.equal(parseSave('nonsense'), null);
});

test('blocked storage never throws into the game loop', async (t) => {
  t.mock.method(console, 'warn', () => {});
  // Node has no indexedDB, so idb-keyval throws synchronously, as it does when a browser blocks storage.
  await assert.doesNotReject(() => saveGame(createInitialState(), { x: 80, y: 80 }));
  await assert.doesNotReject(() => deleteSave());
});

test('every knot the game asks for exists in the ink story', () => {
  const story = new Compiler(read('../story/delhi.ink')).Compile();
  const map = JSON.parse(read('../../public/maps/delhi.json')) as {
    layers: Array<{ name: string; objects?: Array<{ name: string }> }>;
  };
  const devices = ['bed', 'room_door', 'main_gate', 'light_switch', 'fan_switch'];
  const objects = map.layers.find((layer) => layer.name === 'interactables')!.objects!.map((object) => object.name);
  const inScene = [...read('./DelhiScene.ts').matchAll(/line\((.*?)\)/g)]
    .flatMap(([, args]) => [...args.matchAll(/'(\w+)'/g)])
    .map(([, knot]) => knot);

  assert.ok(objects.length > 0 && inScene.length > 0);
  for (const knot of [...objects.filter((name) => !devices.includes(name)), ...inScene]) {
    story.ChoosePathString(knot);
    assert.ok(story.Continue()?.trim(), knot);
  }
});
