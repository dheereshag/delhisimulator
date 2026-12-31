import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Horn, PISTE, Run } from './alps.ts';
import { Claw, Cross, FIELD, Gravel } from './japan.ts';
import { SHORE, Shelter, Tide } from './london.ts';
import { Cargo, DECK, GOODS, Lure, LURE, PASSES, STOVE, Tray, Wok } from './tropics.ts';

const DT = 1 / 60;
/** The same dice every time. */
function dice(seed: number): () => number {
  let at = seed;
  return () => {
    at = (at * 16807) % 2147483647;
    return at / 2147483647;
  };
}
const SEEDS = [11, 97, 1234, 5150, 90210];
const average = (play: (roll: () => number) => number): number => SEEDS.reduce((sum, seed) => sum + play(dice(seed)), 0) / SEEDS.length;

test('the crossing can be crossed without an elbow, and a man who only runs collects them', () => {
  const careful = average((roll) => {
    const game = new Cross(roll);
    while (!game.over) {
      const near = game.people.filter(({ x, hit }) => !hit && x > game.x - 6 && x < game.x + 46);
      const above = near.filter(({ y }) => y < game.y && game.y - y < 14).length;
      const below = near.filter(({ y }) => y >= game.y && y - game.y < 14).length;
      if (game.x >= FIELD.middle) game.shoot();
      game.step(DT, 1, above === below ? 0 : above > below ? 1 : -1);
    }
    return game.quality;
  });
  const lazy = average((roll) => {
    const game = new Cross(roll);
    while (!game.over) game.step(DT, 0, 0);
    return game.quality;
  });
  assert.ok(careful > 0.6, `careful ${careful}`);
  assert.ok(lazy < 0.25, `lazy ${lazy}`);
});

test('the claw gives nothing to those who grab, and a seal to those who push the corner', () => {
  const play = (off: number): Claw => {
    const claw = new Claw(dice(7));
    while (!claw.over) claw.drop(claw.prize + off);
    return claw;
  };
  assert.equal(play(0).won, false);
  assert.equal(play(17).won, true);
  assert.ok(play(17).quality > 0.9);
  assert.equal(play(-20).won, false);
});

test('all three gardens can be raked in one line', () => {
  const ways = { R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] } as const;
  const lines = ['RRRRRRRRRDLLLLDLDLUULLLDRRDLLDDRRURDRURDRRRRULLULURRRDL', 'RRRRRRRRRDLLLLDLULLLLDRRRDDLLULDDRRRRRRRRRULLURRULLLDLD', 'RRRDRURDRURDRURDDDLLULDLULDLLUULLDDRDLDRRURDRURDRURDRRU'];
  lines.forEach((line, day) => {
    const garden = new Gravel(day);
    for (const step of line) assert.ok(garden.go(...ways[step as 'R']), `garden ${day}`);
    assert.equal(garden.done, 1);
    assert.equal(garden.quality, 1);
    assert.ok(garden.stuck);
  });
});

test('the sledge goes through the flags for whoever steers', () => {
  const ride = (steer: (run: Run) => number) => average((roll) => {
    const run = new Run(roll);
    while (!run.over) run.step(DT, steer(run), run.speed > 105);
    return run.quality;
  });
  const steered = ride((run) => {
    const flag = run.marks.find(({ kind, at }) => kind === 'flag' && at > run.at);
    const off = (flag?.x ?? PISTE.w / 2) - run.x;
    return Math.abs(off) < 6 ? 0 : Math.sign(off);
  });
  assert.ok(steered > 0.7, `steered ${steered}`);
  assert.ok(ride(() => 0) < 0.55);
});

test('the horn needs breath, and the right note', () => {
  const play = (blow: (horn: Horn) => boolean, bend: boolean): number => {
    const horn = new Horn();
    while (!horn.over) {
      const { note } = horn;
      if (bend && note && note.pitch !== horn.pitch) horn.bend(note.pitch > horn.pitch ? 1 : -1);
      horn.step(DT, blow(horn));
    }
    return horn.quality;
  };
  assert.ok(play(horn => !!horn.note, true) > 0.85);
  assert.ok(play(() => true, false) < 0.35);
});

test('six soups arrive with whoever answers the tray', () => {
  const carry = (steer: (tray: Tray) => number) => average((roll) => {
    const tray = new Tray(roll);
    while (!tray.over) tray.step(DT, steer(tray), !!tray.warning);
    return tray.quality;
  });
  const steady = carry(tray => (Math.abs(tray.lean + tray.push * 0.5) < 0.04 ? 0 : -Math.sign(tray.lean + tray.push * 0.5)));
  assert.ok(steady > 0.7, `steady ${steady}`);
  assert.ok(carry(() => 0) < 0.3);
});

test('noodles land where the pan is', () => {
  const cook = (move: (wok: Wok) => number) => average((roll) => {
    const wok = new Wok(roll);
    while (!wok.over) {
      if (!wok.flying.length) wok.toss();
      wok.step(DT, move(wok));
    }
    return wok.lost ? Math.min(wok.quality, wok.caught / (wok.caught + wok.lost)) : wok.quality;
  });
  const chasing = cook((wok) => {
    const next = [...wok.flying].sort((a, b) => b.y - a.y).find(({ vy }) => vy > 0) ?? wok.flying[0];
    const off = next ? next.x - wok.pan : STOVE.w / 2 - wok.pan;
    return Math.abs(off) < 5 ? 0 : Math.sign(off);
  });
  const still = cook(() => 0);
  assert.ok(chasing > 0.85 && still < chasing - 0.12, `chasing ${chasing}, still ${still}`);
});

test('a boat that is loaded with some thought floats level', () => {
  const load = (choose: (cargo: Cargo) => number) => average((roll) => {
    const cargo = new Cargo(roll);
    while (!cargo.over) {
      cargo.slot = choose(cargo);
      if (cargo.drop() !== 'full') continue;
      cargo.slot = cargo.piles.findIndex(({ length }) => length < DECK.high);
      cargo.drop();
    }
    return cargo.quality;
  });
  const wise = load((cargo) => {
    const weight = GOODS[cargo.next!].weight;
    const cost = (slot: number): number => {
      const pile = cargo.piles[slot];
      if (pile.length >= DECK.high) return 99;
      const turn = cargo.lean * 26 + (slot - 2.5) * weight;
      return Math.abs(turn) + (pile.length && GOODS[pile.at(-1)!].frail && weight > 2 ? 30 : 0);
    };
    return [0, 1, 2, 3, 4, 5].sort((a, b) => cost(a) - cost(b))[0];
  });
  assert.ok(wise > 0.62, `wise ${wise}`);
  assert.ok(load(() => 0) < 0.35);
});

test('the falcon wants the last moment, and in the end the glove', () => {
  const swing = (when: number): Lure => {
    const lure = new Lure(dice(3));
    while (!lure.over) {
      if (lure.eta < when) lure.pull();
      lure.step(DT);
    }
    return lure;
  };
  assert.equal(swing(0.25).quality, 1);
  assert.equal(swing(LURE.early + 0.5).quality, 0);
  assert.equal(swing(-9).clean, 0);
  assert.equal(swing(0.25).round, PASSES);
});

test('the tide lets go of what is far down first, and catches the greedy', () => {
  const search = (home: boolean) => average((roll) => {
    const tide = new Tide(roll);
    while (!tide.over) {
      const { near } = tide;
      const goals = tide.things.filter(({ found, y }) => !found && y < tide.water - 12).sort((a, b) => Math.hypot(a.x - tide.x, a.y - tide.y) - Math.hypot(b.x - tide.x, b.y - tide.y));
      const goal = goals[0] ?? { x: tide.x, y: 0 };
      const flee = home && tide.y > tide.water - 6;
      tide.step(DT, flee || near ? 0 : Math.sign(goal.x - tide.x), flee ? -1 : near ? 0 : Math.sign(goal.y - tide.y), !!near && !flee);
    }
    return tide.quality;
  });
  assert.ok(search(true) > 0.6, `searching ${search(true)}`);
  const asleep = new Tide(dice(5));
  asleep.y = SHORE.h;
  while (!asleep.over) asleep.step(DT, 0, 0, false);
  assert.ok(asleep.wet);
});

test('the lady stays dry under an umbrella that listens to the rain', () => {
  const walk = (steer: (walk: Shelter) => number, jump: boolean) => average((roll) => {
    const game = new Shelter(roll);
    while (!game.over) {
      if (jump && game.puddles.some(({ at, met }) => !met && at - game.x < 9 && at > game.x)) game.jump();
      game.step(DT, steer(game));
    }
    return game.quality;
  });
  const kind = walk(game => (Math.abs(game.rain - game.lean) < 0.05 ? 0 : Math.sign(game.rain - game.lean)), true);
  assert.ok(kind > 0.85, `kind ${kind}`);
  assert.ok(walk(() => 0, false) < 0.4, `still ${walk(() => 0, false)}`);
});
