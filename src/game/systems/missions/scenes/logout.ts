import { MISSION_PEOPLE } from '../../../art/missions.ts';
import { headingFrame } from '../../../art/voxel.ts';
import type { Point } from '../../world.ts';
import { away, type Run, type Script } from '../run.ts';

const KERB = { x: 1064, y: 1300 };
const IMRAN = { x: 1046, y: 1296 };
const HALF = { x: 1111, y: 900 };
const STATION = { x: 1040, y: 596 };
const RIDERS = 6;
/** Pixels between two of them, their top speed, and the length at which the last one is on his own. */
const [GAP, FASTEST, LOST] = [34, 92, 330];

interface Follower extends Point { angle: number }

function meet(run: Run): void {
  run.spot('imran', 'Talk to Imran', IMRAN, () => run.talk([
    ['imran', 'At seven we all press the same button. For a year I have wanted to know what it sounds like when nobody’s phone rings.'],
    ['rider', 'Then we ride to the station, slowly, with our lamps on. Nobody shouts. Shouting is what they are ready for.'],
    ['imran', 'You go in front. Not fast. The last one is Nasreen, and her chain is older than she is.'],
  ], () => {
    run.world.audio.cue('tap', { volume: 0.2 });
    run.next();
  }));
}

/** He leaves a trail, and they come along it as fast as an old chain allows. */
function lead(run: Run, goal: Point, done: () => void): void {
  const { player } = run.world;
  const trail: Point[] = [{ x: player.x, y: player.y }];
  const line: Follower[] = Array.from({ length: RIDERS }, (_, i) => {
    const at = { x: KERB.x + 30 + i % 2 * 12, y: KERB.y + 10 + i * 24, angle: -Math.PI / 2 };
    return run.recall('rode') ? { ...at, x: player.x + 8, y: player.y + (i + 1) * GAP } : at;
  });
  line.forEach((one, i) => {
    run.vehicle('bike' + i, `motorbike-${i % 2}`, one, one.angle);
    // Drivers brake for people and for nothing else, so each of them has one that nobody can see.
    run.things['body' + i] = run.world.scene.add.image(one.x, one.y, MISSION_PEOPLE, 'rider:0').setOrigin(0.5, 1).setAlpha(0);
    run.carried.add('bike' + i).add('body' + i);
  });
  run.note('rode', 1);
  let honk = 4;
  run.every(dt => {
    if (away(trail[0], player) > 5) trail.unshift({ x: player.x, y: player.y });
    trail.splice(260);
    line.forEach((one, i) => ride(run, one, i, i ? line[i - 1] : player, trail, dt));
    const tail = away(line[RIDERS - 1], player);
    if ((honk -= dt) < 0) {
      honk = 5 + Math.random() * 4;
      run.world.audio.cue('bell', { volume: 0.06 });
    }
    const far = tail > LOST * run.leeway;
    if (far && !run.recall('waiting')) run.note('gaps', run.recall('gaps') + 1);
    run.note('waiting', far ? 1 : tail < LOST * 0.7 ? 0 : run.recall('waiting'));
    run.task(run.recall('waiting') ? 'You have lost the tail. Wait for Nasreen' : 'All of them are behind you', 1 - tail / LOST, tail > LOST * 0.75 ? 'bad' : 'good');
    if (away(player, goal) > 70 || tail > LOST * 0.7) return false;
    done();
    return true;
  });
}

function ride(run: Run, one: Follower, i: number, ahead: Point, trail: readonly Point[], dt: number): void {
  if (away(one, ahead) < GAP) return;
  // The point of the trail that is nearest to him, and then the one after it.
  let nearest = 0;
  trail.forEach((at, k) => { if (away(at, one) < away(trail[nearest], one)) nearest = k; });
  const to = trail[Math.max(0, nearest - 3)];
  const far = away(to, one) || 1;
  const share = Math.min(1, FASTEST * (1 - i * 0.03) * dt / far);
  one.x += (to.x - one.x) * share;
  one.y += (to.y - one.y) * share;
  if (far > 2) one.angle = Math.atan2(to.y - one.y, to.x - one.x);
  run.things['body' + i].setPosition(one.x, one.y + 8);
  run.things['bike' + i].setPosition(one.x, one.y).setDepth(one.y + 8).setFrame(headingFrame(one.angle, 32));
}

function medicine(run: Run): void {
  row(run, HALF);
  run.decide('Settle the matter of the last order', HALF, () => {
    if (run.recall('heard')) return vote(run);
    run.talk([
      ['imran', 'Wait. Stop. Nasreen has something in her box. She took it at ten to seven.'],
      ['nasreen', 'It is insulin. An old man, second floor, behind the park. If I log out, it goes back to the shop.'],
      ['rider', 'If one of us rides, they will say that all of us ride.'],
    ], () => {
      run.note('heard', 1);
      vote(run);
    });
  });
}

function vote(run: Run): void {
  run.ask('imran', 'You are in front. So you count the hands.', [
    { id: 'medicine', label: 'Medicine is not dinner. Nasreen goes, and we wait here · 8 min', run: () => run.spend(8, () => run.talk([
      ['nasreen', 'He asked why I was not wearing the jacket. I told him. He gave me a banana, and his doorbell to press for the protest.'],
      ['imran', 'Put that in the letter. Not the banana. No, put the banana in.'],
    ], () => go(run, 1))) },
    { id: 'stayed', label: 'Nobody rides. Ring the shop, and tell them to walk · 3 min', run: () => run.spend(3, () => run.talk([
      ['nasreen', 'The shop is sending its boy, on foot. It is forty minutes.'], ['me', 'Nobody looks at anybody. We keep the line very straight.'],
    ], () => go(run, 0))) },
  ], 'Ask them to wait a moment');
}

function go(run: Run, choice: number): void {
  run.note('medicine', choice);
  run.next();
}

/** All of them, standing, beside whoever is speaking. */
function row(run: Run, place: Point): void {
  const { player } = run.world;
  // After a reload he may be on the other side of the city, and they have not moved.
  const { x, y } = away(player, place) < 120 ? player : place;
  run.enter('imran', 'm-imran', { x: x + 26, y: y + 6 }, 'Imran').stay();
  run.enter('nasreen', 'riderWoman', { x: x + 46, y: y + 12 }, 'Nasreen');
  run.enter('rider', 'rider', { x: x - 24, y: y + 14 }, 'A rider').stay();
}

function arrive(run: Run): void {
  row(run, STATION);
  for (let i = 0; i < RIDERS; i++) run.things['stood' + i] = run.world.scene.add.image(STATION.x - 60 + i * 22, STATION.y - 24, MISSION_PEOPLE, `${i % 2 ? 'rider' : 'riderWoman'}:0`).setOrigin(0.5, 1).setDepth(STATION.y - 24);
  run.enter('press', 'reporter', { x: STATION.x - 76, y: STATION.y - 10 }, 'A reporter');
  run.talk([
    ['press', 'And who is the leader?'],
    ['imran', 'He is in front. It is not the same.'],
    ['me', 'Six lamps, one scooter, and for one whole minute no phone in this city says “Your order is late”.'],
  ], () => run.finish(run.recall('gaps') > 3 ? 'crooked' : 'clean', run.recall('medicine') ? 'medicine' : 'stayed'));
}

export const logout: Script = {
  icon: 'helmet',
  dress: run => {
    run.borrow('imran');
    if (run.index) return;
    run.enter('imran', 'm-imran', IMRAN, 'Imran');
    run.enter('rider', 'rider', { x: IMRAN.x - 20, y: IMRAN.y + 8 }, 'A rider');
    run.enter('nasreen', 'riderWoman', { x: IMRAN.x - 6, y: IMRAN.y + 20 }, 'Nasreen');
  },
  beats: [
    { goal: 'The riders are on the Food Street kerb', detail: 'Bring the scooter, or go in front on foot', at: IMRAN, begin: meet },
    { goal: 'Lead them north, slowly', at: HALF, begin: run => {
      for (const who of ['imran', 'rider', 'nasreen']) run.leave(who);
      lead(run, HALF, () => run.next());
    } },
    { goal: 'One last order', at: HALF, begin: medicine },
    { goal: 'On to the station, all together', at: STATION, begin: run => {
      for (const who of ['imran', 'rider', 'nasreen']) run.leave(who);
      lead(run, STATION, () => run.next());
    } },
    { goal: 'The station', at: STATION, begin: run => run.arrive(STATION, 130, () => arrive(run)) },
  ],
};
