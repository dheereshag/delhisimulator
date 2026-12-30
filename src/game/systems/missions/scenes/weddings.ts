import type { Point } from '../../world.ts';
import { carry } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const VAN = { x: 1222, y: 1178 };
const BIG = { x: 1566, y: 1184 };
const SMALL = { x: 1452, y: 1184 };
const DOOR = { x: 1566, y: 1176 };
const FARIDA = { x: 1262, y: 1168 };
const [TRAYS, SWEETS] = [3, 6];
/** Where the trees let go of what they have been holding, and how long a drop needs. */
const [LEFT, RIGHT] = [1262, 1500];
const [WARNING, SPLASH, HIT] = [0.85, 0.35, 11];

interface Drip extends Point { t: number; key: string }

function meet(run: Run): void {
  run.spot('farida', 'Talk to Farida', FARIDA, () => run.talk([
    ['farida', 'Kapoor. The other tent is also Kapoor. They are not related, and they have both told me so, twice.'],
    ['farida', 'Three trays, from the van to the big tent. The trees have been rained on all night, and they are giving it back now.'],
    ['farida', 'Look at the ground, not up. Where it goes dark, do not be.'],
  ], () => run.next()));
}

function trays(run: Run): void {
  const done = run.recall('trays');
  run.task(`${done} of ${TRAYS} trays`, done / TRAYS);
  if (done === TRAYS) return run.next();
  run.spot('take', () => run.carried.has('tray') ? null : `Take a tray · ${TRAYS - done} left`, { x: VAN.x + 14, y: VAN.y + 4 }, () => serve(run), { radius: 32 });
}

function serve(run: Run): void {
  let lost = 0;
  carry(run, 'tray', 'tray', { lift: 15 });
  const drips: Drip[] = [];
  let [next, count] = [0.3, 0];
  run.every(dt => {
    const { player, audio } = run.world;
    if ((next -= dt) <= 0) {
      next = 0.34 * run.leeway;
      drips.push(fall(run, count++));
    }
    for (const drip of drips.filter(one => step(run, one, dt))) {
      const wet = Math.hypot(player.x - drip.x, (player.y - drip.y) * 1.4) < HIT && lost < SWEETS;
      audio.cue('splash', { volume: wet ? 0.1 : 0.02, rate: 1.4 });
      if (!wet) continue;
      lost++;
      run.frame('tray', 'tray', lost);
      run.world.float('One sweet, washed', 'bad');
    }
    run.task(`${SWEETS + 1 - lost} dry sweets on this tray`, 1 - lost / (SWEETS + 1), lost > 2 ? 'bad' : 'gold');
    if (Math.hypot(player.x - DOOR.x, player.y - DOOR.y) > 26) return false;
    for (const { key } of drips) { run.remove(key); run.remove(key + 'drop'); }
    run.note('lost', run.recall('lost') + lost);
    run.note('trays', run.recall('trays') + 1);
    audio.cue('pop', { volume: 0.15 });
    run.next(1);
    return true;
  });
}

/** Mostly a little ahead of him, because that is how trees are. */
function fall(run: Run, count: number): Drip {
  const { player } = run.world;
  const near = count % 3 !== 0;
  const x = near ? player.x + (Math.random() - 0.35) * 90 : LEFT + Math.random() * (RIGHT - LEFT);
  const drip = { x: Math.max(LEFT, Math.min(RIGHT, x)), y: 1153 + Math.random() * 30, t: 0, key: 'drip' + count };
  run.put(drip.key, 'drip', drip, { flat: true });
  run.put(drip.key + 'drop', 'drop', drip, { over: true });
  return drip;
}

/** True in the moment in which it lands. */
function step(run: Run, drip: Drip, dt: number): boolean {
  const before = drip.t;
  drip.t += dt;
  const share = drip.t / WARNING;
  if (!run.things[drip.key]) return false;
  if (share < 1) {
    run.frame(drip.key, 'drip', Math.min(2, Math.floor(share * 3)));
    run.things[drip.key + 'drop'].setPosition(drip.x, drip.y - (1 - share) ** 1.5 * 120);
    return false;
  }
  if (before < WARNING) {
    run.remove(drip.key + 'drop');
    run.frame(drip.key, 'drip', 3);
    return true;
  }
  if (drip.t > WARNING + SPLASH) run.remove(drip.key);
  return false;
}

function mistake(run: Run): void {
  run.decide('Talk to both families', { x: 1510, y: 1186 }, () => {
    if (run.recall('told')) return choose(run);
    run.talk([
      ['aunt', 'These are our sweets? How beautiful. We had ordered six. There are twenty.'],
      ['groom', 'Excuse me. We ordered twenty. We have been given a very nice salad.'],
      ['farida', 'The big tent was the small Kapoor. They paid for a big tent. They have forty guests and a great deal of hope.'],
      ['me', 'Two hundred people are looking at one tray.'],
    ], () => {
      run.note('told', 1);
      choose(run);
    });
  });
}

function choose(run: Run): void {
  run.ask('farida', 'Two weddings, one tray, and me. I have ten seconds and a good dress. Say something.', [
    { id: 'merged', label: 'Open the wall between the tents: one party', run: () => string(run) },
    { id: 'swapped', label: 'Swap the trays back while they dance', run: () => {
      for (const who of ['aunt', 'groom', 'dancer', 'uncle']) run.people[who].stay('dance');
      run.world.audio.cue('dhol', { volume: 0.2 });
      run.work({ work: { verb: 'creep', seconds: 5 }, done: () => run.talk([
        ['aunt', 'Where is the—. Oh, salad! How modern.'], ['farida', 'You have done this before.'], ['me', 'I once shared a fridge with four men.'],
      ], () => end(run, 'swapped')) });
    } },
  ], 'Eat one, to think');
}

/** One long string of lights, from one tree to the other, with a tent on each end. */
function string(run: Run): void {
  run.say('aunt', 'Together? With them? Have they got a drummer? They have a drummer. Well, then.');
  run.put('lights', 'lights', { x: 1510, y: 1156 }, { over: true }).setAlpha(0.3);
  run.work({
    work: { verb: 'balance', seconds: 6 }, from: { x: 1462, y: 1186 }, to: { x: 1556, y: 1186 },
    along: progress => run.things.lights.setAlpha(0.3 + progress * 0.7),
    done: how => {
      if (how === 'spoilt') return run.say('farida', 'You have hung a wedding on yourself. Down. Again, and with the ladder this time.');
      run.world.audio.cue('dhol', { volume: 0.22 });
      for (const who of ['aunt', 'groom', 'dancer', 'uncle']) run.people[who].stay('dance');
      run.talk([['groom', 'Which side are you from?'], ['dancer', 'I have no idea! Hold this!'], ['farida', 'Do not look at me. It is the rain. It is these trees.']], () => end(run, 'merged'));
    },
  });
}

const end = (run: Run, choice: string): void => run.finish(run.recall('lost') > 8 ? 'crooked' : 'clean', choice);

export const weddings: Script = {
  icon: 'mission-tray',
  dress: run => {
    run.put('van', 'van', VAN, { solid: true });
    run.put('big', 'tentBig', { x: BIG.x, y: BIG.y - 12 });
    run.put('small', 'tentSmall', { x: SMALL.x, y: SMALL.y - 12 });
    run.enter('farida', 'farida', FARIDA, 'Farida');
    run.enter('aunt', 'partyAunt', { x: BIG.x - 30, y: BIG.y }, 'An aunt Kapoor');
    run.enter('groom', 'groom', { x: SMALL.x + 20, y: SMALL.y }, 'The other groom');
    run.enter('dancer', 'partyGirl', { x: BIG.x + 28, y: BIG.y + 2 }, 'A cousin', 'dance');
    run.enter('uncle', 'partyUncle', { x: SMALL.x - 22, y: SMALL.y + 2 }, 'An uncle Kapoor', 'dance');
    run.glow('lampBig', { x: BIG.x, y: BIG.y - 34 }, 2.2);
    run.glow('lampSmall', { x: SMALL.x, y: SMALL.y - 34 }, 1.8);
  },
  beats: [
    { goal: 'Find Farida in Pavilion Garden', detail: 'There are two tents. She is between them and a van', at: FARIDA, begin: meet },
    { goal: 'Three trays, van to the big tent', at: run => run.carried.has('tray') ? DOOR : VAN, begin: trays },
    { goal: 'Two weddings, one surname', detail: 'Everybody is being very polite', at: { x: 1510, y: 1186 }, begin: mistake },
  ],
};
