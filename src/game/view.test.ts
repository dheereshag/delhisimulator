import assert from 'node:assert/strict';
import test from 'node:test';
import { centred, distinctViews, inPicture, VIEWS, viewSize, type ViewId } from './view.ts';

const WINDOWS = [[1280, 720, 1], [1280, 800, 1], [1440, 900, 1], [1440, 900, 2], [1512, 982, 2], [1920, 1080, 1], [2560, 1440, 1.5], [3840, 2160, 1]] as const;

test('every view is sharp, and shows about as much as it says', () => {
  for (const [w, h, ratio] of WINDOWS) {
    for (const id of Object.keys(VIEWS) as ViewId[]) {
      const { width, height, zoom } = viewSize(id, w, h, ratio);
      assert.equal(zoom * ratio % 1, 0);
      assert.ok(width >= VIEWS[id].w * 0.8 && height >= VIEWS[id].h * 0.8, `${id} is too close at ${w}x${h}`);
      assert.ok(Math.min(width / VIEWS[id].w, height / VIEWS[id].h) <= 1.36, `${id} is too far at ${w}x${h}`);
    }
  }
  assert.equal(viewSize('normal', 300, 200).zoom, 1);
});

test('a further view never shows less, and only views that differ are offered', () => {
  for (const [w, h, ratio] of WINDOWS) {
    const [near, normal, far] = (['near', 'normal', 'far'] as const).map(id => viewSize(id, w, h, ratio).width);
    assert.ok(near <= normal && normal <= far, `${w}x${h}`);
    assert.equal(distinctViews(w, h, ratio).length, new Set([near, normal, far]).size);
  }
  assert.deepEqual(distinctViews(1440, 900, 2), ['near', 'normal', 'far']);
});

test('a small stage fills the window at every distance, and a long one is never closer than Normal at Far', () => {
  for (const id of Object.keys(VIEWS) as ViewId[]) {
    const { width, height } = viewSize(id, 1440, 900, 2, { w: 480, h: 300 });
    assert.ok(width <= 480 && height <= 300, id);
  }
  assert.deepEqual(viewSize('far', 1440, 900, 2, { w: 1040, h: 300 }), viewSize('normal', 1440, 900, 2));
  assert.deepEqual(viewSize('normal', 1440, 900, 2, { w: 2208, h: 2208 }), viewSize('normal', 1440, 900, 2));
});

test('a minigame has the same picture whatever he chose for the street', () => {
  for (const [w, h, ratio] of WINDOWS) {
    const sizes = (Object.keys(VIEWS) as ViewId[]).map(id => viewSize(id, w, h, ratio, 'game'));
    assert.ok(sizes[0].width >= 420 && sizes[0].height >= 240, `${w}x${h}`);
    assert.deepEqual(sizes[1], sizes[2]);
  }
});

test('the picture ends at the edge of the window, give or take the margin', () => {
  const view = { x: 100, y: 100, width: 400, height: 200 };
  assert.ok(inPicture(view, { x: 101, y: 299 }));
  assert.ok(!inPicture(view, { x: 90, y: 200 }));
  assert.ok(inPicture(view, { x: 90, y: 200 }, 20));
});

test('a small stage stands in the middle and a large one stays as it is', () => {
  assert.deepEqual(centred([0, 1000, 480, 300], 640, 400), [-80, 950, 640, 400]);
  assert.deepEqual(centred([0, 1000, 1040, 300], 640, 400), [0, 950, 1040, 400]);
  assert.deepEqual(centred([0, 0, 2208, 2208], 640, 400), [0, 0, 2208, 2208]);
});
