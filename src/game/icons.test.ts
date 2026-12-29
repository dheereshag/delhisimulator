import test from 'node:test';
import assert from 'node:assert/strict';
import { icons, optionIcon } from './art/icons.ts';
import { Pix } from './art/pix.ts';

test('option icons cover errands, disputes, fuel stops and new menu actions', () => {
  for (const id of ['pitch', 'notes', 'crates', 'orders', 'packing', 'kitchen', 'binding', 'pay', 'argue', 'hangup',
    'bribe', 'wait', 'park', 'service', 'push', 'job', 'study', 'mail', 'shampoo', 'gel', 'perfume', 'toothpaste', 'brush']) {
    assert.notEqual(optionIcon(id), 'next', id);
  }
  assert.equal(optionIcon('pay', 'power'), 'power');
  assert.equal(optionIcon('unknown-choice'), 'next');
  for (const [id, draw] of Object.entries(icons)) {
    const pix = new Pix(16, 16);
    draw(pix);
    assert.ok(pix.data.some((channel, index) => index % 4 === 3 && channel > 0), id);
  }
});
