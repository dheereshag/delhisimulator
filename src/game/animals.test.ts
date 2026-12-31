import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Animal } from './animals.ts';
import { WORLD_WIDTH } from './config.ts';

type Wall = { name: string; x: number; y: number; width: number; height: number };
const tiled = JSON.parse(readFileSync(new URL('../../public/maps/delhi.json', import.meta.url), 'utf8'));
const walls: Wall[] = tiled.layers.find((layer: { name: string }) => layer.name === 'walls').objects
  .filter((wall: Wall) => !['dog', 'cow'].includes(wall.name));

function overlapRect(x: number, y: number, width: number, height: number) {
  return walls.some(w => x + width >= w.x && x <= w.x + w.width && y + height >= w.y && y <= w.y + w.height)
    ? [{ enable: true }] : [];
}

function fixture(key: string, x: number, y: number, width: number, height: number) {
  const body = {
    x, y, width, height, halfWidth: width / 2,
    reset(cx: number, cy: number) { this.x = cx; this.y = cy; },
  };
  const image = {
    x, y, texture: { key }, scene: { physics: { overlapRect } },
    setPosition(nx: number, ny: number) { this.x = nx; this.y = ny; return this; },
    setFlipX() { return this; }, setDepth() { return this; }, setFrame() { return this; },
  };
  return { image, body, animal: new Animal(image as never, body as never) };
}

test('animals vary their routes, pause, and travel far without walking through stalls or parked cars', t => {
  let seed = 113;
  t.mock.method(Math, 'random', () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const { image, body, animal } of [
    fixture('dog', 290, 316, 12, 4), fixture('cow', 620, 440, 22, 7), fixture('bull', 465, 324, 30, 7),
  ]) {
    const start = { x: image.x, y: image.y };
    let farthest = 0;
    let paused = false;
    const depths = new Set<number>();
    for (let i = 0; i < 2400; i++) {
      const { x, y } = image;
      animal.update(0.1, { x: 0, y: 0 }, { visible: false } as never);
      paused ||= x === image.x && y === image.y;
      depths.add(Math.round(image.y));
      farthest = Math.max(farthest, Math.abs(start.x - image.x));
      assert.ok(image.x >= body.halfWidth && image.x <= WORLD_WIDTH - body.halfWidth);
      assert.ok(start.y < 380 ? image.y >= 316 && image.y <= 346 : image.y >= 421 && image.y <= 444);
      if (image.texture.key === 'bull') assert.ok(image.x >= 330, 'it leaves the scooter stand alone');
      assert.equal(body.x, image.x);
      assert.equal(body.y, image.y - body.height / 2);
      assert.equal(overlapRect(body.x - body.halfWidth, image.y - body.height, body.width, body.height).length, 0);
    }
    assert.ok(farthest > 500, image.texture.key + ' moved ' + farthest);
    assert.ok(paused && depths.size >= 10);
  }
});
