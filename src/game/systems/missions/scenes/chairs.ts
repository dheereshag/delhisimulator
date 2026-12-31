import { leaning, loaded, sway, type Sway } from '../../../life/missions/verbs.ts';
import type { Point } from '../../world.ts';
import { carry, pace } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const ALL = 6;
const STALL = { x: 744, y: 336 };
const PILE = { x: 786, y: 338 };
const PARK = { x: 934, y: 806 };
const seat = (i: number): Point => ({ x: 934 + i % 3 * 24, y: 820 + Math.floor(i / 3) * 18 });
const LOST = ['The top one has left us.', 'That was a chair.', 'It wanted to stay here, I think.', 'Five would also have been a function.'];

function meet(run: Run): void {
  run.put('pile', 'stack', PILE, { frame: ALL - 1 });
  run.spot('load', 'Take the chairs · 6', PILE, () => run.talk([
    ['raghu', 'Six chairs. They like each other. Do nothing suddenly.'],
    ['raghu', 'Brake early, turn slowly, and they will stay together like a family at a photograph.'],
    ['me', 'So, all of them, and not at all.'],
  ], () => {
    run.remove('pile');
    run.note('left', ALL);
    run.next();
  }));
}

/** One of them on the ground, for as long as he does not want it back. */
function dropped(run: Run, at: Point, pick: () => void): void {
  const key = 'fallen' + Math.round(run.world.scene.time.now);
  run.put(key, 'plastic-chair', at).setAngle(80);
  run.spot(key, 'Pick the chair up again', at, () => {
    if (!run.things[key]) return;
    run.remove(key);
    pick();
  }, { radius: 30, riding: true });
}

/** What can be seen of it from above and in front. */
const tilt = ({ lean }: Sway): number => lean.x + lean.y * 0.6;

function ride(run: Run): void {
  // Nobody can find the last chair again after a night, so the headmistress has sent one back.
  let stack = loaded(Math.max(1, run.recall('left', ALL)));
  const image = carry(run, 'load', 'stack', { frame: Math.max(0, stack.left - 1) });
  const measure = pace(run);
  const show = (): void => {
    image.setVisible(stack.left > 0);
    if (stack.left) run.frame('load', 'stack', stack.left - 1);
    run.note('left', stack.left);
  };
  run.every(dt => {
    const before = stack;
    stack = sway(stack, measure(), dt, run.leeway);
    image.setRotation(tilt(stack) * 0.36);
    if (stack.fell) {
      const { x, y } = run.world.player;
      run.world.audio.cue('clank', { volume: 0.2 });
      run.world.speak(LOST[before.left % LOST.length], 1800);
      dropped(run, { x: x - Math.sign(tilt(stack)) * 22, y: y + 8 }, () => {
        stack = loaded(Math.min(ALL, stack.left + 1));
        run.world.audio.cue('pop');
        show();
      });
      show();
    }
    run.task(`${stack.left} of ${ALL} on board`, 1 - leaning(stack), leaning(stack) > 0.6 ? 'bad' : 'gold');
  });
  run.arrive(PARK, 62, () => stack.left ? run.next() : run.finish('cooked'));
}

function setOut(run: Run): void {
  const left = run.recall('left', ALL);
  for (let i = 0; i < left; i++) run.put('seat' + i, 'plastic-chair', seat(i), { frame: i % 2 });
  run.enter('head', 'secretary', { x: 1008, y: 834 }, 'The headmistress');
  run.enter('girl', 'schoolgirl', { x: 908, y: 838 }, 'A soprano', 'cheer');
  run.enter('boy', 'cousinBoy', { x: 890, y: 826 }, 'A tree, in the play', 'clap');
  run.enter('uncle', 'm-uncle-sit', { ...seat(left - 1), y: seat(left - 1).y + 1 }, 'An uncle', 'sit');
  run.talk([
    ['head', left === ALL ? 'Six. I asked for six, and there are six. Write that down, somebody.' : `I count ${left}. I will count again when I have forgiven you.`],
    ['uncle', 'Good chair. I have been standing since the municipality moved the bench. That was in spring.'],
    ['head', 'He is on the chair of the chief guest.'],
  ], () => run.decide('Settle the matter of the sixth chair', { x: 958, y: 846 }, () => decide(run)));
}

function decide(run: Run): void {
  const heard = run.recall('heard');
  run.ask('uncle', 'I will get up if you ask. I would like it noted that I was comfortable.', [
    { id: 'left', label: 'Leave him the chair, the chief guest is forty', run: () => settle(run, 'left', [['uncle', 'Forty! At forty I was a chair myself.'], ['head', 'The chief guest will stand. It will improve his speech.']]) },
    { id: 'took', label: 'Ask for it back · 3 min', run: () => run.spend(3, () => settle(run, 'took', [['uncle', 'Of course. It was a good three minutes.'], ['me', 'I felt that in my own knees.']])) },
    ...heard ? [] : [{ id: 'sit', label: 'Sit on the grass next to him first · 5 min · +8 fun', run: () => run.spend(5, () => {
      run.note('heard', 1);
      run.talk([['uncle', 'My wife and I had two like this, on the roof. We argued about who had the good one. They were the same chair.']], () => decide(run));
    }, { fun: 8 }) }],
  ]);
}

function settle(run: Run, choice: string, lines: Parameters<Run['talk']>[0]): void {
  const left = run.recall('left', ALL);
  run.people.girl.stay('dance');
  run.talk([...lines, ['girl', 'We are starting! Everybody who is a tree, stand still!']], () => run.finish(left >= ALL - 1 ? 'clean' : left > 1 ? 'crooked' : 'cooked', choice));
}

export const chairs: Script = {
  icon: 'mission-chairs',
  dress: run => run.voice('raghu', { x: STALL.x, y: 322 }, 'Raghu'),
  beats: [
    { goal: 'See Raghu about six chairs', detail: 'They are stacked beside the tea stall', at: PILE, begin: meet },
    { goal: 'Take the chairs to the children’s park', at: PARK, begin: ride },
    { goal: 'Set the chairs out', detail: 'Somebody has sat down already', at: { x: 958, y: 846 }, begin: run => run.arrive({ x: 950, y: 830 }, 110, () => setOut(run)) },
  ],
};
