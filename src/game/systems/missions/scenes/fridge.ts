import type Phaser from 'phaser';
import { MISSION_PEOPLE, STAIRWELL } from '../../../art/missions.ts';
import { CLIMB, climb, onLanding, step, type Climb } from '../../../life/missions/verbs.ts';
import { DEPTH_AIR } from '../../depth.ts';
import { LANE_ATLAS } from '../../gali/actor.ts';
import { bars, BLUE, GREEN, presses, RED } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const FLATS = { x: 895, y: 1886 };
const OUTSIDE = { x: 918, y: 1896 };
const PUFFS = ['Whose idea was four?', 'Do not let go. I am only saying it.', 'My gloves are inside the fridge.', 'Landing. Landing!'] as const;

interface Cutaway { corner: { x: number; y: number }; aman: Phaser.GameObjects.Image; draw: (now: Climb) => void; close: () => void }

/** The wall comes off for as long as they are on the stairs. */
function cutaway(run: Run): Cutaway {
  const { scene, player, state } = run.world;
  const { worldView } = scene.cameras.main;
  const corner = { x: Math.round(worldView.centerX - STAIRWELL.w / 2), y: Math.round(worldView.centerY - STAIRWELL.h / 2) };
  run.put('stairs', 'stairwell', { x: corner.x + STAIRWELL.w / 2, y: corner.y + STAIRWELL.h }, { depth: DEPTH_AIR + 1 });
  const fridge = run.put('up', 'fridge', corner, { depth: DEPTH_AIR + 2 });
  const rohit = scene.add.image(0, 0, MISSION_PEOPLE, 'm-rohit:0').setOrigin(0.5, 1).setDepth(DEPTH_AIR + 3);
  const aman = scene.add.image(0, 0, `aman-${state.outfit === 'formal' ? 'formal' : 'casual'}`, 0).setOrigin(0.5, 1).setDepth(DEPTH_AIR + 3);
  run.things.climber = rohit;
  run.things.aman = aman;
  const cap = run.things.cap = scene.add.image(0, 0, LANE_ATLAS, 'key-left:0').setDepth(DEPTH_AIR + 3);
  player.setVisible(false);
  const draw = (now: Climb): void => {
    const at = where(now.steps);
    const side = at.right ? 1 : -1;
    const [x, y] = [corner.x + at.x, corner.y + at.y];
    fridge.setPosition(x, y - 8).setRotation(now.tilt * 0.5 * side);
    rohit.setPosition(x + side * 13, y - 3).setFrame(`m-rohit:${at.right ? 9 + now.steps % 3 : 6 + now.steps % 3}`);
    aman.setPosition(x - side * 13, y + 2).setFrame((at.right ? 9 : 6) + now.steps % 3);
    // It fades until it is time for that foot.
    cap.setPosition(x - side * 13, y - 32).setFrame(`key-${now.next}:0`).setAlpha(now.since < CLIMB.rhythm ? 0.35 : 1);
  };
  return { corner, aman, draw, close: () => {
    for (const key of ['stairs', 'up', 'climber', 'aman', 'cap']) run.remove(key);
    player.setVisible(true);
  } };
}

/** Where on the picture somebody stands after so many steps. Every flight goes the other way. */
function where(steps: number): { x: number; y: number; right: boolean } {
  const flight = Math.min(2, Math.floor(steps / CLIMB.flight));
  const share = (steps - flight * CLIMB.flight) / CLIMB.flight;
  const right = flight % 2 === 0;
  const { left: from, right: to, levels } = STAIRWELL;
  return { x: right ? from + (to - from) * share : to - (to - from) * share, y: levels[flight] - 34 * share, right };
}

function meet(run: Run): void {
  run.put('fridge', 'fridge', { x: FLATS.x - 16, y: FLATS.y + 2 });
  run.spot('fridge', 'Take the lower end', FLATS, () => run.talk([
    ['rohit', 'You take the bottom. I have a bad shoulder, and I have had it since I saw the stairs.'],
    ['rohit', 'Together. Left, right, left, right. If we hurry, it falls. If we stop, I start thinking.'],
    ['me', 'The notice on the lift says “Resting”. Below it somebody has written “In peace”.'],
  ], () => {
    run.remove('fridge');
    run.next();
  }));
}

/** Climbs `from` step, and calls back at the top. */
function haul(run: Run, from: number, then: () => void): void {
  const view = cutaway(run);
  run.hold(true, view.close);
  const press = presses(run);
  let now: Climb = { ...climb(), steps: from };
  let said = 0;
  run.world.toast('A, D, A, D', { text: 'One foot after the other. Get your breath back on the landings. Up or down puts it down.' });
  run.every(dt => {
    const key = press();
    now = step(now, key === 'e' ? null : key, dt, run.leeway);
    answer(run, now);
    view.draw(now);
    bars(run, { x: view.corner.x + STAIRWELL.w / 2, y: view.corner.y + 24 }, [[now.wind, now.wind < 0.25 ? RED : GREEN], [now.tilt, now.tilt > 0.6 ? RED : BLUE]], 60);
    run.task(onLanding(now) && now.wind < 0.9 && now.steps ? 'A landing. Breathe' : `Next foot: ${now.next}`, now.steps / CLIMB.steps, now.wind < 0.25 ? 'bad' : 'gold');
    if (now.steps > 4 + said * 9 && said < PUFFS.length) run.world.shout(PUFFS[said++], run.things.climber, 'Rohit', 1800);
    if (now.steps < CLIMB.steps) return false;
    run.note('dropped', run.recall('dropped') + now.dropped);
    view.close();
    run.hold(false);
    then();
    return true;
  });
}

function answer(run: Run, now: Climb): void {
  if (now.beat === 'good') run.world.audio.playFootstep('corridor');
  if (now.beat !== 'slip') return;
  run.world.audio.cue(now.wind === 0.5 ? 'crash' : 'clank', { volume: 0.14 });
  run.world.scene.cameras.main.shake(90, 0.003);
}

function top(run: Run): void {
  if (run.recall('down')) return void run.spot('tower', 'Take it up tower B', FLATS, () => upTowerB(run));
  run.enter('uncle', 'm-uncle-sit', { x: FLATS.x - 10, y: FLATS.y + 4 }, 'Mr. Sethi, fourth floor');
  run.talk([
    ['uncle', 'A fridge! For us? We did not order a fridge. Ours died on Tuesday. My wife is keeping the butter in the bath.'],
    ['rohit', 'This is tower B, fourth floor.'],
    ['uncle', 'This is tower A. B is the one with the lift.'],
    ['me', 'Nobody speaks. Somewhere behind a wall, a lift arrives. It has a bell.'],
  ], () => run.decide('Decide what happens to the fridge', FLATS, () => choose(run)));
}

function choose(run: Run): void {
  run.ask('uncle', 'You are here now. You are holding it so nicely.', [
    { id: 'sold', label: 'Ring the cousin: sell it to this landing at cost · 5 min', run: () => run.spend(5, () => {
      run.talk([
        ['rohit', 'He says yes. He says he never liked the colour. He is buying another one, by lift.'],
        ['uncle', 'Then it stands here, on the landing, for all four floors. A fridge should hear things.'],
      ], () => finish(run, 'sold'));
    }) },
    { id: 'carried', label: 'Carry it down, and up tower B · −6 energy', run: () => run.spend(6, () => {
      run.note('down', 1);
      run.say('rohit', 'Down was easy. Down is how I would like to be remembered.');
      upTowerB(run);
    }, { energy: -6 }) },
  ], 'Put it down for a minute');
}

const upTowerB = (run: Run): void => haul(run, CLIMB.flight, () => run.talk([
  ['rohit', 'There was a lift, Aman. We walked past the lift.'], ['me', 'It would not have been the same. It would have been better.'],
], () => finish(run, 'carried')));

const finish = (run: Run, choice: string): void => run.finish(run.recall('dropped') > 2 ? 'crooked' : 'clean', choice);

export const fridge: Script = {
  icon: 'mission-steps',
  dress: run => {
    run.borrow('rohit');
    run.enter('rohit', 'm-rohit', OUTSIDE, 'Rohit');
  },
  beats: [
    { goal: 'Meet Rohit at Yamuna Apartments', detail: 'He has brought gloves', at: FLATS, begin: meet },
    { goal: 'Carry the fridge to the fourth floor', detail: 'Start at the bottom, with E', at: FLATS, begin: run => run.spot('climb', 'Pick it up', FLATS, () => haul(run, 0, () => run.next())) },
    { goal: run => run.recall('down') ? 'Carry it up tower B' : 'The wrong tower', detail: run => run.recall('down') ? 'This one is really the one' : 'Somebody is very pleased to see you', at: FLATS, begin: top },
  ],
};
