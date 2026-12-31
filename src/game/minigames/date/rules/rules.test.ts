import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayRoll } from '../../../weather.ts';
import { Kite, HAPPY } from './kite.ts';
import { Photo } from './photo.ts';
import { GAP, Procession } from './procession.ts';
import { Puri } from './puri.ts';
import { Ride } from './ride.ts';
import { ACROSS, Shelf } from './shelf.ts';
import { Stars } from './stars.ts';
import { Statues } from './statues.ts';
import { Stones } from './stones.ts';
import { RIPE, Stoves } from './stoves.ts';
import { Tray } from './tray.ts';
import { HER, HIM, Umbrella } from './umbrella.ts';

const createRandom = (seed: number) => { let i = 0; return () => dayRoll(seed, ++i); };
const DT = 1 / 60;
interface Game { readonly quality: number }
/** Plays until it is over, and fails when it never is. */
function play<T extends Game>(game: T, over: () => boolean, frame: () => void): number {
  for (let i = 0; i < 60 * 90; i++) {
    if (over()) {
      assert.ok(game.quality >= 0 && game.quality <= 1, String(game.quality));
      return game.quality;
    }
    frame();
  }
  assert.fail('it never ended');
}
const seeds = [1, 2, 3, 4, 5, 6];
/** Somebody who pays attention does well on every day, and somebody who does not does worse. */
function fair(name: string, well: (seed: number) => number, badly: (seed: number) => number): void {
  test(name, () => {
    const [good, bad] = [well, badly].map(run => seeds.map(run));
    assert.ok(Math.min(...good) > 0.7, 'carefully ' + good.map(value => value.toFixed(2)).join(' '));
    assert.ok(Math.max(...bad) < 0.6, 'carelessly ' + bad.map(value => value.toFixed(2)).join(' '));
  });
}

const ride = (gas: (game: Ride) => [boolean, boolean]) => (seed: number): number => {
  const game = new Ride(createRandom(seed));
  return play(game, () => game.arrived, () => game.step(DT, ...gas(game)));
};
fair('tea arrives with whoever rides gently', ride(game => {
  const next = Math.min(...game.bumps.filter(at => at > game.at - 2).map(at => at - game.at), game.cowGone ? Infinity : game.cow.at - 40 - game.at);
  const cow = !game.cowGone && game.cow.at - game.at < 130;
  const wanted = cow ? Math.max(0, (game.cow.at - 42 - game.at) * 0.5) : next < 130 ? 44 : 66;
  return [game.speed < wanted, false];
}), ride(() => [true, false]));

const puri = (choose: (game: Puri) => number) => (seed: number): number => {
  const game = new Puri(createRandom(seed));
  return play(game, () => game.over, () => { game.step(DT); if (game.phase === 'pass' && game.crisp < 0.6) { game.move(choose(game) - game.chosen); game.pass(); } });
};
fair('pani puri goes to whoever listened', puri(game => game.plate.indexOf(game.order[game.index])), puri(game => (game.plate.indexOf(game.order[game.index]) + 1) % 3));

const shelf = (pick: (game: Shelf) => boolean) => (seed: number): number => {
  const game = new Shelf(createRandom(seed));
  return play(game, () => game.over, () => {
    game.step(DT);
    if (!pick(game)) return;
    const { x, y } = game.at;
    game.move(game.target % ACROSS - x, Math.floor(game.target / ACROSS) - y);
    game.take();
  });
};
fair('three clues are enough for a book', shelf(game => game.clues.length === 3), shelf(() => false));

test('no two books on the shelf are the same, and gaps cannot be taken', () => {
  const game = new Shelf(createRandom(4));
  assert.equal(new Set(game.books.map(book => JSON.stringify(book))).size, game.books.length);
  game.take();
  assert.equal(game.take(), null);
});

const stoves = (when: number) => (seed: number): number => {
  const game = new Stoves(createRandom(seed));
  return play(game, () => game.over, () => { game.step(DT); game.pans.forEach(({ heat }, i) => { if (heat > when) game.stir(i); }); });
};
fair('dinner wants stirring neither early nor late', stoves(RIPE[0] + 0.12), stoves(2));

const kite = (hold: (game: Kite) => boolean) => (seed: number): number => {
  const game = new Kite(createRandom(seed));
  return play(game, () => game.over, () => game.step(DT, hold(game)));
};
fair('a kite climbs on a string that is neither slack nor singing', kite(({ pull }) => pull < (HAPPY[0] + HAPPY[1]) / 2), kite(() => true));

const umbrella = (hand: (game: Umbrella) => number) => (seed: number): number => {
  const game = new Umbrella(createRandom(seed));
  return play(game, () => game.over, () => game.step(DT, hand(game)));
};
fair('one umbrella is enough for two if somebody holds it', umbrella(({ at }) => at > 0.06 ? -1 : at < -0.06 ? 1 : 0), umbrella(() => -1));
test('both of them fit under it', () => {
  const game = new Umbrella(createRandom(1));
  assert.ok(game.dry(HIM) && game.dry(HER));
});

const tray = (hand: (game: Tray) => number) => (seed: number): number => {
  const game = new Tray(createRandom(seed));
  let before = 0;
  return play(game, () => game.over, () => { const speed = (game.tilt - before) / DT; before = game.tilt; game.step(DT, hand(game) || Math.sign(-Math.round((game.tilt + speed * 0.4) * 12))); });
};
fair('the tea reaches the sofa', tray(() => 0), tray(() => 1));

const stones = (power: number, angle: number) => (seed: number): number => {
  const game = new Stones(createRandom(seed));
  return play(game, () => game.over, () => { game.step(DT); if (Math.abs(game.needle - (game.phase === 'power' ? power : angle)) < 0.05) game.press(); });
};
fair('stones skip when they are thrown hard and flat', stones(Stones.BEST.power, Stones.BEST.angle), stones(0.2, 0.9));

const statues = (when: (game: Statues) => boolean) => (seed: number): number => {
  const game = new Statues(createRandom(seed));
  let since = 0;
  return play(game, () => game.over, () => { game.step(DT); since += DT; if (since > 0.6 && when(game)) { game.strike(game.statue); since = 0; } });
};
fair('the guard sees whoever moves while he looks', statues(({ guard }) => guard === 'away'), statues(({ guard }) => guard === 'looks'));

const stars = (good: boolean) => (seed: number): number => {
  const game = new Stars(20, createRandom(seed));
  return play(game, () => game.over, () => {
    game.step(DT, 0, 0);
    if (game.phase !== 'trace' || !good) return;
    const line = game.figure.lines.findIndex((_, i) => !game.made.has(i));
    for (const end of game.figure.lines[line]) { const [x, y] = game.figure.points[end]; game.at = { x, y }; game.under === end && game.point(); }
  });
};
test('a figure in the sky can be drawn again', () => {
  for (const seed of seeds) {
    assert.ok(stars(true)(seed) > 0.6, String(stars(true)(seed)));
    assert.equal(stars(false)(seed), 0);
  }
});

const photo = (count: number, wait: boolean) => (seed: number): number => {
  const game = new Photo(createRandom(seed), count);
  return play(game, () => game.over, () => { game.step(DT); if (wait ? game.ready === count : game.ready === 0) game.shoot(); });
};
for (const count of [1, 2, 5]) test(`${count} pairs of eyes are open at the same time now and then`, () => {
  for (const seed of seeds) assert.equal(photo(count, true)(seed), 1);
});

const procession = (go: (game: Procession) => boolean) => (seed: number): number => {
  const game = new Procession(createRandom(seed));
  return play(game, () => game.over, () => game.step(DT, go(game)));
};
fair('the horse stays behind the band', procession(({ gap }) => gap > (GAP.near + GAP.far) / 2), procession(() => true));
