import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Faces, FAMILY, FILM } from './faces.ts';
import { fill, Lane, LANES } from './lane.ts';
import { Oars, WATER } from './oars.ts';
import { Outline, PAPER, skyline, VIEWS } from './outline.ts';
import { Plates, heatOf } from './plates.ts';
import { Pot, RINGS, WANTED } from './pot.ts';
import { Song } from './song.ts';
import { Steps } from './steps.ts';
import { SHOTS, Toy } from './toy.ts';

const DT = 1 / 60;

/** Fair dice that always fall the same way. */
function dice(seed = 7): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Plays until it is over, or fails: nothing may last for ever. */
function play(over: () => boolean, turn: () => void): void {
  for (let i = 0; i < 60 * 120; i++) {
    if (over()) return;
    turn();
  }
  assert.fail('It never ended');
}

test('patience eats more than hurry', () => {
  const eat = (choose: (heat: number) => boolean): Plates => {
    const plates = new Plates();
    play(() => plates.left <= 0, () => {
      plates.step(DT);
      const slot = plates.heat.findIndex(heat => heat !== null && choose(heat));
      if (slot >= 0) plates.bite(slot);
    });
    return plates;
  };
  const patient = eat(heat => heatOf(heat) === 'right');
  const greedy = eat(() => true);
  assert.ok(patient.eaten > greedy.eaten + 4, `${patient.eaten} against ${greedy.eaten}`);
  assert.ok(patient.quality > 0.9);
});

test('there is always a way through the lane, and the bell opens another', () => {
  for (let seed = 1; seed < 30; seed++) {
    const rows = Map.groupBy(fill(dice(seed)), ({ x }) => Math.floor((x - 300) / 128));
    for (const row of rows.values()) assert.ok(new Set(row.map(({ lane }) => lane)).size < LANES);
  }
  const lane = new Lane(dice());
  lane.things.splice(0, lane.things.length, { kind: 'walker', lane: 1, x: 100, hit: false, aside: 0 }, { kind: 'cow', lane: 1, x: 120, hit: false, aside: 0 });
  assert.equal(lane.ring(dice()), 1);
  assert.equal(lane.things[1].aside, 0);
});

test('a rickshaw that dodges arrives with the cake, one that sleeps does not', () => {
  const ride = (awake: boolean): Lane => {
    const lane = new Lane(dice(3));
    play(() => lane.over, () => {
      const blocked = (at: number): boolean => lane.things.some(({ x, lane: each, aside, kind }) => each === at && !aside && kind !== 'pigeons' && x > lane.x - 26 && x < lane.x + 70);
      if (awake && blocked(lane.lane)) {
        const free = [0, 1, 2].find(at => !blocked(at)) ?? lane.lane;
        if (free !== lane.lane) lane.steer(free > lane.lane ? 1 : -1);
      }
      lane.step(DT, 0);
    });
    return lane;
  };
  assert.ok(ride(true).quality > 0.75);
  assert.ok(ride(false).quality < 0.3);
});

test('a toy comes down where the wind wants, and running helps', () => {
  const launch = (run: boolean): Toy => {
    const toy = new Toy(dice(11));
    play(() => toy.over && toy.phase === 'rest', () => toy.step(DT, toy.phase !== 'fly' && toy.pull < 0.9, run && toy.phase === 'fly' ? Math.sign(Math.round((toy.x - toy.man) / 6)) : 0));
    return toy;
  };
  assert.equal(launch(true).caught, SHOTS);
  assert.ok(launch(true).quality > 0.9);
  assert.ok(launch(false).caught < SHOTS);
  const greedy = new Toy(dice());
  play(() => greedy.shots === 1, () => greedy.step(DT, true, 0));
  assert.equal(greedy.caught, 0);
});

test('the duck gathers a family, less each time', () => {
  const faces = new Faces(dice(5));
  faces.step(DT);
  faces.squeak();
  assert.ok(faces.faces.filter(({ mood }) => mood === 'look').length < FAMILY, 'nobody turns round that fast');
  for (let t = 0; t < 0.8; t += DT) faces.step(DT);
  assert.ok(faces.shoot()! >= FAMILY - 1);
  assert.equal(faces.squeak(), false, 'it needs a moment');
  play(() => faces.over, () => {
    faces.step(DT);
    faces.squeak();
    if (faces.left < 20) faces.shoot();
  });
  assert.equal(faces.shots.length, FILM);
  assert.equal(faces.shoot(), null);
});

test('three pictures in one second are one picture', () => {
  const faces = new Faces(dice(5));
  for (let t = 0; t < 1.1; t += DT) {
    faces.step(DT);
    faces.squeak();
  }
  const [first, second, third] = [faces.shoot()!, faces.shoot()!, faces.shoot()!];
  assert.ok(first > 2 && second === 0 && third === 0);
  assert.ok(faces.quality < 0.8);
});

test('a drum on the beat is worth everything, one beside it nothing', () => {
  const drum = (late: number): Song => {
    const song = new Song();
    play(() => song.over, () => {
      song.step(DT);
      for (const note of song.notes) if (!note.hit && Math.abs(song.now - note.at - late) < DT) song.strike(note.hand);
    });
    return song;
  };
  assert.ok(drum(0).quality > 0.98);
  assert.ok(Math.abs(drum(0.13).quality - 0.6) < 0.06);
  assert.equal(new Song().strike('left'), null);
});

test('both oars in turn cross the lake, one alone finds the bank', () => {
  const row = (sides: readonly ('left' | 'right')[]): Oars => {
    const oars = new Oars(dice(2));
    oars.floating.length = 0;
    let turn = 0;
    let wait = 0;
    play(() => oars.over, () => {
      if ((wait -= DT) <= 0) {
        oars.pull(sides[turn++ % sides.length]);
        wait = 0.45;
      }
      oars.step(DT);
    });
    return oars;
  };
  assert.ok(row(['left', 'right']).at >= WATER.far);
  assert.ok(row(['left', 'right']).quality > 0.8);
  assert.ok(row(['left']).at < WATER.far);
});

test('a line that follows the fort is a fort', () => {
  const draw = (push: (outline: Outline) => number, view = 0): Outline => {
    const outline = new Outline(view);
    play(() => outline.over, () => outline.step(DT, push(outline)));
    return outline;
  };
  for (const view of VIEWS.keys()) assert.ok(draw(({ x, y }) => { const by = skyline(Math.min(PAPER.w, x + 2), view) - y; return Math.abs(by) < 1 ? 0 : Math.sign(by); }, view).quality > 0.75, `view ${view}`);
  assert.ok(draw(() => 0).quality < 0.35);
});

test('the figure has to be danced as it was shown', () => {
  const steps = new Steps(dice(9));
  play(() => steps.over, () => {
    steps.step(DT);
    const index = Math.round(steps.now);
    if (steps.phase === 'answer' && steps.given[index] === null && Math.abs(steps.now - index) < 0.05) steps.dance(steps.figure[index]);
  });
  assert.equal(steps.quality, 1);
  const lost = new Steps(dice(9));
  play(() => lost.over, () => lost.step(DT));
  assert.equal(lost.quality, 0);
});

test('clay forgives short presses and punishes long ones', () => {
  const pot = new Pot();
  let falls = 0;
  play(() => pot.over, () => { if (pot.step(DT, 0, 1, false) === 'slump') falls++; });
  assert.ok(falls > 0);
  const good = new Pot();
  let i = 0;
  play(() => good.over, () => {
    const ring = Math.round(good.hand);
    const off = WANTED[ring] - good.rings[ring];
    const calm = good.wobble > 0.5 || (i > 0 && good.wobble > 0.15);
    i = calm ? 1 : 0;
    const up = Math.abs(off) < 1 ? (Math.floor(good.left / 5) % 2 ? 1 : -1) : 0;
    good.step(DT, up || (good.hand < 1 ? 0.3 : 0), calm || Math.abs(off) < 1 ? 0 : Math.sign(off), calm);
  });
  assert.equal(good.rings.length, RINGS);
  assert.ok(good.quality > 0.5, String(good.quality));
});

test('a bump is blamed on what was hit, not on the pigeons before it', () => {
  const lane = new Lane(dice());
  lane.things.splice(0, lane.things.length, { kind: 'cow', lane: 0, x: 20, hit: false, aside: 0 }, { kind: 'pigeons', lane: 1, x: 20, hit: false, aside: 0 });
  assert.deepEqual(lane.step(DT, 0), ['flutter']);
  assert.equal(lane.struck, null);
  lane.steer(-1);
  assert.deepEqual(lane.step(DT, 0), ['bump']);
  assert.equal(lane.struck?.kind, 'cow');
});
