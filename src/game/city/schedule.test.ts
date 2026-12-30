import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOLK_FRAMES, folk } from '../art/landmarks/folk.ts';
import { ACTS, type Pose } from './acts.ts';
import { playing, SCENES } from './cast.ts';
import { cityWalls } from './layout.ts';
import { pickParty, streetLife, whoIsOut } from './schedule.ts';

const CLEAR = { rain: 0, fog: 0, heat: 0, dust: 0 };

test('somebody is always out, and nobody unknown', () => {
  for (const day of [6, 7]) {
    for (let hour = 0; hour < 24; hour += 0.25) {
      assert.ok(whoIsOut(day, hour).length > 0, `day ${day}, ${hour}`);
      for (const roll of [0, 0.5, 0.999]) for (const id of pickParty(day, hour, roll)!.who) assert.ok(folk[id]);
    }
  }
});

test('the street is full in the evening, nearly empty at three and thinner in rain', () => {
  assert.ok(streetLife(3, 18.5, CLEAR) >= 14);
  assert.ok(streetLife(3, 3, CLEAR) <= 1);
  assert.ok(streetLife(3, 18.5, { ...CLEAR, rain: 1 }) < streetLife(3, 18.5, CLEAR) / 2);
  assert.ok(streetLife(7, 18.5, CLEAR) > streetLife(3, 18.5, CLEAR));
});

test('school runs on weekdays and the bazaar on Sundays', () => {
  assert.ok(whoIsOut(1, 7.5).some(({ who }) => who.includes('schoolboy')));
  assert.ok(!whoIsOut(7, 7.5).some(({ who }) => who.includes('schoolboy')));
  const crowd = SCENES.find(({ id }) => id === 'bazaar-crowd')!;
  assert.ok(playing(crowd, 14, 12, 0));
  assert.ok(!playing(crowd, 15, 12, 0));
  assert.ok(!playing(crowd, 14, 12, 0.5));
});

test('every act gives a frame that exists, at any time', () => {
  for (const [id, act] of Object.entries(ACTS)) {
    for (let seconds = 0; seconds < 40; seconds += 0.13) {
      for (let n = 0; n < 5; n++) {
        const { frame, lift = 0 } = act(seconds, n);
        assert.ok(Number.isInteger(frame) && frame >= 0 && frame < FOLK_FRAMES, `${id} ${frame}`);
        assert.ok(lift > -2 && lift < 40, `${id} lift ${lift}`);
      }
    }
  }
});

test('nobody in a scene is ever inside a wall or over water, wherever the act takes them', () => {
  const seated = new Set(['sit', 'platform', 'stool', 'swing', 'seesaw', 'ride', 'slide', 'ground']);
  const wrong = new Set<string>();
  for (const { id, cast, on } of SCENES) {
    const walls = cityWalls(on === 'sunday');
    for (const [n, [who, x, y, act]] of cast.entries()) {
      if (seated.has(act)) continue;
      for (let seconds = 0; seconds < 40; seconds += 0.4) {
        const { dx = 0, dy = 0 }: Pose = ACTS[act](seconds, n);
        const [atX, atY] = [x + dx, y + dy];
        if (walls.some(([left, top, w, h]) => atX > left - 3 && atX < left + w + 3 && atY > top && atY < top + h + 1)) wrong.add(`${who} in ${id}`);
      }
    }
  }
  assert.deepEqual([...wrong], []);
});
