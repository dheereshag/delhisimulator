import assert from 'node:assert/strict';
import test from 'node:test';
import { Bidding, HIS, type Happening, type Offered } from './room.ts';

const DT = 1 / 60;
const DUCK: Offered = { name: 'Duck, brass', story: '', worth: 1400 };

function sit(room: Bidding, act: (room: Bidding) => void = () => {}): Happening[] {
  const seen: Happening[] = [];
  for (let i = 0; i < 60 * 120 && !room.result; i++) {
    act(room);
    seen.push(room.update(DT));
  }
  return seen;
}

/** Scratches as soon as nobody is looking. */
const calm = (room: Bidding): void => { if (room.itch > 0.5 && !room.watched) room.scratch(); };

test('a calm man who bids nothing buys nothing', () => {
  for (let day = 1; day < 40; day++) {
    const room = new Bidding(DUCK, 9000, day);
    const seen = sit(room, calm);
    assert.ok(room.result, `day ${day} ends`);
    assert.equal(room.result.his, false);
    assert.ok(!seen.includes('sneeze'));
    assert.ok(room.price <= DUCK.worth * 1.2);
  }
});

test('a nose left alone buys things', () => {
  const sneezed = Array.from({ length: 20 }, (_, day) => sit(new Bidding(DUCK, 9000, day)).includes('sneeze'));
  assert.ok(sneezed.filter(Boolean).length > 10);
});

test('scratching in front of her is a bid', () => {
  const room = new Bidding(DUCK, 9000, 3);
  sit(room, now => {
    if (now.itch > 0.3 && now.watched && now.leader !== HIS) assert.equal(now.scratch(), 'bid');
  });
  const poor = new Bidding(DUCK, 0, 3);
  while (!(poor.watched && poor.itch > 0.3)) poor.update(DT);
  assert.equal(poor.scratch(), 'scratch');
});

test('nobody is ever sold more than he has in his pocket', () => {
  for (let day = 1; day < 60; day++) for (const cash of [0, 600, 1000]) {
    const room = new Bidding(DUCK, cash, day);
    sit(room, now => { now.bid(); });
    if (room.result!.his) assert.ok(room.price <= cash);
  }
});

test('whoever trusts Nina’s face buys well on some evenings and badly on none', () => {
  let bought = 0;
  for (let day = 1; day < 80; day++) {
    const room = new Bidding(DUCK, 9000, day);
    sit(room, now => {
      calm(now);
      if (now.nina !== 'winces') now.bid();
    });
    if (!room.result!.his) continue;
    bought++;
    assert.ok(room.price < DUCK.worth, `day ${day}: ${room.price}`);
  }
  assert.ok(bought > 15 && bought < 79, String(bought));
});
