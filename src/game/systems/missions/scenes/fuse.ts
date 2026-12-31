import { lane, spread } from '../kit.ts';
import { torch } from '../dark.ts';
import { away, type Run, type Script } from '../run.ts';

const POLE = lane(690, 176);
const LEELA = lane(664, 174);
/** Where fuses go to retire, and what else is there. */
const PLACES = [
  { at: lane(486, 170), where: 'under the phone shop', words: 'Seven chargers, tied in a knot. They have grown together.' },
  { at: lane(530, 170), where: 'behind the crates', words: 'A cat. She would like me to turn that off.' },
  { at: lane(582, 202), where: 'on the temple step', words: 'One shoe. It has been here longer than the step.' },
  { at: lane(624, 170), where: 'in the paint tin', words: 'Paint. Of course it is paint.' },
  { at: lane(728, 166), where: 'in the meter cupboard', words: 'Four meters, and all of them say zero. That is the first honest reading.' },
  { at: lane(560, 202), where: 'among the flowerpots', words: 'A key with a label: “Not this one.”' },
] as const;
const GLINT = 34;

/** It stays where it was on the first evening, however many evenings he takes. */
function hiding(run: Run): number {
  run.note('hidden', run.recall('hidden', spread(PLACES.map((_, i) => i), run.world.state.day)[0]));
  return run.recall('hidden');
}

function meet(run: Run): void {
  run.spot('leela', 'Talk to the woman with the torch', LEELA, () => run.talk([
    ['leela', 'Raghu said that somebody would come. I am Leela, from the hostel. I am on nights, so for me this is morning.'],
    ['leela', 'There is an old fuse in the lane. Everybody remembers it, and nobody remembers where.'],
    ['me', 'If something shines back at the torch, it is glass. Or it is a cat.'],
  ], () => run.next()));
}

function search(run: Run): void {
  const beam = torch(run);
  const answer = hiding(run);
  const found = (i: number): boolean => {
    if (i !== answer) return false;
    run.world.audio.cue('pop', { volume: 0.2 });
    run.world.speak('A fuse. White, chipped, and entirely alive.', 2000);
    run.next();
    return true;
  };
  PLACES.forEach(({ at, where, words }, i) => run.spot('look' + i, () => run.recall('looked' + i) ? null : `Look ${where}`, at, () => {
    run.note('looked' + i, 1);
    if (!found(i)) run.world.speak(words, 2200);
  }, { radius: 24 }));
  // Glass answers to a torch, for whoever sweeps it past.
  let t = 0;
  run.every(dt => {
    t += dt;
    const { at } = PLACES[answer];
    const near = away(at, beam) < GLINT;
    const pen = run.draw();
    if (near && t % 0.9 < 0.4) pen.fillStyle(0xffffff).fillRect(at.x - 1, at.y - 9, 2, 6).fillRect(at.x - 3, at.y - 7, 6, 2);
    run.task(near ? 'Something shone just now' : 'Sweep the torch along the lane', undefined, near ? 'good' : 'gold');
  });
}

function climbPole(run: Run): void {
  run.things.dark?.destroy();
  torch(run);
  run.spot('pole', 'Climb up and fit the fuse', { x: POLE.x, y: POLE.y + 2 }, () => {
    run.say('leela', 'I will hold your foot. I hold people’s feet all night, they like it.');
    run.work({
      work: { verb: 'balance', seconds: 7 }, from: { x: POLE.x, y: POLE.y + 3 }, to: { x: POLE.x, y: POLE.y - 12 },
      done: how => {
        if (how === 'spoilt') {
          run.world.audio.cue('error', { volume: 0.12 });
          return run.say('leela', 'I have caught it! I have caught the fuse. You, I let go of.');
        }
        run.next();
      },
    });
  });
}

function sides(run: Run): void {
  torch(run);
  run.enter('mother', 'mother', { x: POLE.x + 26, y: POLE.y + 6 }, 'A mother with a baby');
  run.decide('Turn the switch', { x: POLE.x, y: POLE.y + 2 }, () => {
    if (run.recall('heard')) return choose(run);
    run.talk([
      ['me', 'There are two switches, and a note: “One at a time. We mean it.”'],
      ['leela', 'The left one is the clinic. There is a refrigerator with nineteen boxes of vaccine in it.'],
      ['mother', 'The right one is us. She has not slept since the fan stopped, and so nobody has.'],
    ], () => {
      run.note('heard', 1);
      choose(run);
    });
  });
}

function choose(run: Run): void {
  run.ask('me', 'One fuse, until the electricity board wakes up. Left or right?', [
    { id: 'clinic', label: 'Left: the clinic, and carry a hand fan next door · 4 min', run: () => light(run, 'clinic', [['mother', 'You are going to stand there and fan her?'], ['me', 'I have had worse shifts.'], ['leela', 'Your wrist is wrong. Slower. There. Look at that.']]) },
    { id: 'inner', label: 'Right: the homes, and carry the vaccine to Kanta’s ice box · 4 min', run: () => light(run, 'inner', [['leela', 'It will hold until two, if nobody buys an ice cream. I will sit on it.'], ['mother', 'She is asleep. Do not anybody say anything.']]) },
  ], 'Read the note again');
}

function light(run: Run, choice: string, lines: Parameters<Run['talk']>[0]): void {
  run.world.audio.play('switch');
  run.frame('box', 'fuseBox', 1);
  run.remove('dark');
  run.spend(4, () => run.talk(lines, () => run.finish('clean', choice)));
}

export const fuse: Script = {
  icon: 'mission-lamp',
  dress: run => {
    run.absent('leela');
    run.enter('leela', 'leela', LEELA, 'Leela');
    run.put('box', 'fuseBox', POLE);
  },
  beats: [
    { goal: 'Somebody is waiting in the dark lane', detail: 'By the pole, with a torch', at: LEELA, begin: meet },
    { goal: 'Find the old fuse', detail: 'Sweep the torch along the lane', at: lane(560, 170), begin: search },
    { goal: 'Fit the fuse', detail: 'The box is on the pole', at: POLE, begin: climbPole },
    { goal: 'One fuse, two switches', at: POLE, begin: sides },
  ],
};
