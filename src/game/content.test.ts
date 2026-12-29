import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Compiler } from 'inkjs/full';
import { home } from './art/home.ts';
import { office } from './art/office.ts';
import { people } from './art/people.ts';
import { render } from './art/pix.ts';
import { PX_PER_M, REAL_SIZE_M } from './art/scale.ts';
import { balconyWindows, shops } from './art/shops.ts';
import { CAR_PAINT, street } from './art/street.ts';
import { SHOP_ITEMS, WORLD_WIDTH } from './config.ts';
import { resolveZone, WAKE_POS } from './map.ts';
import { deleteSave, parseSave, restoreState, saveGame, toSave } from './save.ts';
import { createInitialState, dailyStock } from './simulation.ts';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

test('a save round-trips and resumes awake', () => {
  const state = {
    ...createInitialState(),
    phase: 'exploring' as const,
    zone: 'street' as const,
    petrolL: 2.5,
    outfit: 'kurta' as const,
    balanceInr: 120,
    devices: { ...createInitialState().devices, fanOn: true, curtainsOpen: false },
  };
  const save = parseSave(structuredClone(toSave(state, { x: 200, y: 280 }, { x: 900, y: 340 })));
  assert.ok(save);
  assert.equal(save.x, 200);
  assert.deepEqual(save.scooter, { x: 900, y: 340 });

  const restored = restoreState(save);
  assert.equal(restored.phase, 'exploring');
  assert.equal(restored.alarmRinging, false);
  assert.equal(restored.balanceInr, 120);
  assert.deepEqual(restored.devices, state.devices);
  assert.equal(restored.petrolL, 2.5);
  assert.equal(restored.outfit, 'kurta');
});

test('corrupt or outdated saves are ignored', (t) => {
  t.mock.method(console, 'warn', () => {});
  const good = toSave(createInitialState(), { x: 80, y: 80 }, { x: 80, y: 80 });
  assert.equal(parseSave({ ...good, health: 900 }), null);
  assert.equal(parseSave({ ...good, version: 1 }), null);
  assert.equal(parseSave('nonsense'), null);
});

test('a save from the old, larger map keeps its progress and starts from the bed', () => {
  const { mood, ...old } = { ...toSave(createInitialState(), { x: 80, y: 80 }, { x: 80, y: 80 }), version: 2, x: 2390, day: 9, balanceInr: 777 };
  const save = parseSave(old);
  assert.equal(save?.day, 9);
  assert.equal(save.balanceInr, 777);
  assert.equal(save.x, WAKE_POS.x);
});

test('a save from before helmets and hints still loads', () => {
  const { helmet, challanDay, learned, ...old } = toSave(createInitialState(), { x: 80, y: 80 }, { x: 80, y: 80 });
  const save = parseSave(old);
  assert.equal(save?.helmet, true);
  assert.deepEqual(save.learned, []);
});

test('existing scooter saves gain stocked parts without losing mirror inventory', () => {
  const point = { x: 190, y: 330 };
  const { brokenLamp, brokenBelt, ...old } = toSave(createInitialState(), point, point);
  const stock = { ...old.stock, mechanic: { mirror: 0 } };
  const loaded = parseSave({ ...old, stock });
  assert.equal(loaded?.brokenLamp, false);
  assert.equal(loaded?.brokenBelt, false);
  assert.deepEqual(loaded?.stock?.mechanic, { mirror: 0, lamp: 2, belt: 1 });
});

test('blocked storage never throws into the game loop', async (t) => {
  t.mock.method(console, 'warn', () => {});
  // Node has no indexedDB, so idb-keyval throws synchronously, as it does when a browser blocks storage.
  await assert.doesNotReject(() => saveGame(createInitialState(), { x: 80, y: 80 }, { x: 80, y: 80 }));
  await assert.doesNotReject(() => deleteSave());
});

interface MapObject {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  properties?: Array<{ name: string; value: unknown }>;
}

const map = JSON.parse(read('../../public/maps/delhi.json')) as {
  layers: Array<{ name: string; objects?: MapObject[] }>;
};
const objects = (layer: string): MapObject[] => map.layers.find(({ name }) => name === layer)!.objects!;

test('every knot the game asks for exists in the ink story', () => {
  const story = new Compiler(read('../story/delhi.ink')).Compile();
  // These open menus or switch things instead of saying the line named after them.
  const handled = [
    'washroom', 'library', 'interview', 'bed', 'room_door', 'main_gate', 'light_switch', 'fan_switch', 'purifier', 'window', 'wardrobe', 'stove',
    'meter_box', 'general_store', 'chai_tapri', 'petrol_pump', 'desk', 'aunty', 'boss', 'office_door', 'sweet_shop',
  ];
  const named = [...objects('interactables'), ...objects('people').filter((o) => o.properties?.some((p) => p.name === 'prompt'))]
    .map((object) => object.name)
    .filter((name) => !handled.includes(name));
  const scene = read('./DelhiScene.ts');
  const inScene = [
    ...[...scene.matchAll(/say\('(\w+)'/g), ...scene.matchAll(/'([a-z]+(?:_[a-z]+)+)'/g)].map(([, knot]) => knot),
    ...Object.keys(SHOP_ITEMS).map((id) => `bought_${id}`),
  ].filter((knot) => !handled.includes(knot));

  assert.ok(named.length > 0 && inScene.length > 0);
  for (const knot of [...named, ...inScene]) {
    story.ChoosePathString(knot);
    assert.ok(story.Continue()?.trim(), knot);
  }
});

test('every prop and person on the map has a sprite', () => {
  const sprites = { ...home, ...street, ...shops, ...office, ...people };
  for (const { name } of objects('props')) assert.ok(name in sprites, name);
  for (const { name } of objects('people')) assert.ok(`person-${name}` in sprites, name);
});

test('every interaction can be reached on foot from the bed', () => {
  // Flood fill over a 2 px grid with the player's 10x8 body, all doors open.
  const solid = objects('walls');
  const free = (x: number, y: number): boolean =>
    x > 5 && x < WORLD_WIDTH - 5 && !solid.some((w) => x + 5 > w.x && x - 5 < w.x + w.width && y - 1 > w.y && y - 9 < w.y + w.height);
  const seen = new Set<string>();
  const queue = [[WAKE_POS.x, WAKE_POS.y]];
  while (queue.length > 0) {
    const [x, y] = queue.pop()!;
    const key = `${x},${y}`;
    if (seen.has(key) || !free(x, y)) continue;
    seen.add(key);
    queue.push([x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2]);
  }
  const reached = [...seen].map((key) => key.split(',').map(Number));
  for (const { name, x, y, properties } of objects('interactables')) {
    const radius = properties!.find((p) => p.name === 'radius')!.value as number;
    assert.ok(reached.some(([px, py]) => Math.hypot(px - x, py - y) <= radius), name);
  }
});

test('every car paint frame changes the body color without changing its silhouette', () => {
  const sprite = street.car;
  const { data, w } = render(sprite);
  assert.equal(w, sprite.w * CAR_PAINT.length);
  for (let frame = 0; frame < CAR_PAINT.length; frame++) {
    const start = frame * sprite.w * 4;
    const door = start + (w * 10 + 15) * 4;
    assert.equal(Buffer.from(data.slice(door, door + 3)).toString('hex'), CAR_PAINT[frame].slice(1));
    for (let y = 0; y < sprite.h; y++) {
      for (let x = 0; x < sprite.w; x++) {
        const alpha = (y * w + x) * 4 + 3;
        assert.equal(data[start + alpha], data[alpha]);
      }
    }
  }
});

test('night lighting aligns with the window bars above open and closed shops', () => {
  for (const [name, sprite] of Object.entries(shops)) {
    if (!name.startsWith('shop-') || name.endsWith('-shut')) continue;
    const panes = balconyWindows(name);
    assert.ok(panes.length > 0, name);
    for (const key of [name, name + '-shut']) {
      const { data, w, h } = render(shops[key]);
      for (const pane of panes) {
        for (let i = 0; i < 5; i++) {
          const bar = ((h + pane.y) * w + w / 2 + pane.x + 2 + i * 3) * 4;
          assert.equal(Buffer.from(data.slice(bar, bar + 3)).toString('hex'), '3a3335', key);
        }
      }
    }
  }
});

test('every sprite is drawn at its real size', () => {
  for (const [name, sprite] of Object.entries({ ...people, ...home, ...street, ...shops, ...office })) {
    const size = REAL_SIZE_M[name.replace(/^(person|aman)-.*/, 'person').replace(/^ride-.*/, 'ride').replace(/^push-.*/, 'push').replace(/-shut$/, '')];
    assert.ok(size, `${name} is missing from scale.ts`);
    // Measure the first frame, without its outline.
    const pix = render({ ...sprite, frames: 1, outline: false });
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < pix.w * pix.h; i++) {
      if (pix.data[i * 4 + 3] < 60) continue;
      xs.push(i % pix.w);
      ys.push(Math.floor(i / pix.w));
    }
    [xs, ys].forEach((values, axis) => {
      const drawn = values.reduce((a, b) => Math.max(a, b)) - values.reduce((a, b) => Math.min(a, b)) + 1;
      const real = size[axis] * PX_PER_M;
      assert.ok(Math.abs(drawn - real) <= Math.max(1.5, real * 0.12), `${name}: ${drawn} px drawn, ${real.toFixed(1)} px real`);
    });
  }
});

test('every spot he can stand on belongs to the place it looks like', () => {
  assert.equal(resolveZone(WAKE_POS.x, WAKE_POS.y), 'room');
  assert.equal(resolveZone(200, 230), 'corridor');
  assert.equal(resolveZone(300, 330), 'street');
  assert.equal(resolveZone(2000, 220), 'office');
  assert.equal(resolveZone(2190, 230), 'street');
});

test('stock, wear and attendance survive saves and older saves get their own day’s delivery', () => {
  const state = { ...createInitialState(), day: 3, wear: 83, goodDays: 2, outsideMinutes: 7, lastBonus: 700 };
  state.stock.general_store.groceries = 0;
  state.fuelStock.XP95 = 1;
  const save = toSave(state, WAKE_POS, { x: 190, y: 330 });
  const restored = restoreState(save);
  assert.deepEqual(restored.stock, state.stock);
  assert.deepEqual(restored.fuelStock, state.fuelStock);
  assert.equal(restored.wear, 83);
  assert.equal(restored.goodDays, 2);
  assert.equal(restored.outsideMinutes, 7);
  assert.equal(restored.lastBonus, 700);
  const old = parseSave({ ...save, stock: undefined, fuelStock: undefined, wear: undefined });
  assert.ok(old);
  assert.deepEqual(restoreState(old).stock, dailyStock(3));
  assert.equal(restoreState(old).wear, 55);
});
