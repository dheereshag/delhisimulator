import { chalkAt } from '../../../life/missions/verbs.ts';
import { GOLD, onFoot } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const START = { x: 822, y: 1047 };
const LINE = 1047;
/** Fourteen pixels to a metre, and a footpath that gives up after sixteen of them. */
const METRE = 14;
const [BUILT, PAID] = [16, 20];
const FINISH = START.x - BUILT * METRE;
/** This far off the line and a step does not count. */
const WIDTH = 5;
const PROOFS = [4, 8, 12] as const;
const RECORDS = { x: 104, y: 1292 };
const WAITING = { x: FINISH + 26, y: 1036 };

function meet(run: Run): void {
  run.spot('savitri', 'Talk to Savitri', run.people.savitri, () => run.talk([
    ['savitri', `This footpath is ${PAID} metres long. I have it in writing, with a stamp on it.`],
    ['savitri', 'Walk along the chalk, bends and all. I have drawn round whatever they built round. When there is a post, take its picture. A number without a picture is only an opinion.'],
    ['me', 'I have been asked to walk in a straight line before. Never by a retired officer.'],
  ], () => run.next()));
}

function chalk(run: Run, walked: number): void {
  const pen = run.draw(2.6);
  for (let i = 0; i < BUILT; i++) {
    const x = START.x - (i + 1) * METRE;
    pen.fillStyle(i < walked ? GOLD : 0xfff6e2, i < walked ? 0.95 : 0.7).fillRect(x, Math.round(LINE + chalkAt(i + 1)) - 3, 1, 7);
    for (let bit = 2; bit < METRE - 2; bit += 3) pen.fillRect(x + bit, Math.round(LINE + chalkAt(i + 1 - bit / METRE)), 3, 2);
  }
}

function walk(run: Run): void {
  let walked = run.recall('walked');
  onFoot(run, { x: START.x - 112, y: LINE }, 150, 'Wheels do not count. Savitri has thought of wheels.');
  const photographs = (): number => PROOFS.filter(at => run.recall('photo' + at)).length;
  for (const at of PROOFS) {
    const post = { x: START.x - at * METRE, y: LINE + chalkAt(at) - 8 };
    run.put('post' + at, 'marker', post, { frame: run.recall('photo' + at) });
    run.spot('photo' + at, () => run.recall('photo' + at) || walked < at - 1 ? null : `Take the picture · ${at} metres`, { x: post.x, y: post.y + 8 }, () => {
      run.note('photo' + at, 1);
      run.frame('post' + at, 'marker', 1);
      run.world.scene.cameras.main.flash(140, 255, 255, 255);
      run.world.audio.cue('tick', { volume: 0.2 });
    }, { radius: 14 });
  }
  run.every(() => {
    const { x, y } = run.world.player;
    const done = (START.x - x) / METRE;
    const straight = Math.abs(y - LINE - chalkAt(done)) <= WIDTH;
    if (straight && done > walked && done < walked + 1.2) walked = Math.min(BUILT, done);
    // A step to the side costs the metre in which it was made.
    if (!straight && done > Math.floor(walked) && done < walked + 1 && walked % 1 > 0.2) {
      walked = Math.floor(walked);
      run.world.speak('Off the line. That metre does not count.', 1400);
      run.world.audio.cue('error', { volume: 0.06 });
    }
    run.note('walked', Math.floor(walked));
    chalk(run, Math.floor(walked));
    const missing = PROOFS.length - photographs();
    run.task(straight ? `${Math.floor(walked)} metres so far` : 'Back to the chalk line', walked / PAID, straight ? 'gold' : 'bad');
    if (walked < BUILT - 0.3) return false;
    if (missing) {
      run.task(`${missing} more ${missing === 1 ? 'picture' : 'pictures'}, at the posts`, walked / PAID);
      return false;
    }
    run.next();
    return true;
  });
}

function short(run: Run): void {
  run.put('end', 'gravel', { x: FINISH - 14, y: LINE + 2 }, { flat: true });
  run.enter('dog', 'dog-cream', { x: FINISH - 24, y: LINE - 2 }, 'A dog', 'rest');
  run.decide('Talk about the signature', WAITING, () => {
    if (run.recall('read')) return choose(run);
    run.talk([
      ['me', 'Sixteen. Then there is grass, and a dog, and the dog has been there for longer than the grass.'],
      ['savitri', 'Sixteen. Paid for: twenty. So four metres went home with somebody.'],
      ['savitri', 'Read the last page. Who certified the length?'],
      ['me', 'I read it. Then I read the name again, because it is hers.'],
      ['savitri', 'It was a Friday. There were ninety files. They said that it was only a footpath.'],
    ], () => {
      run.note('read', 1);
      choose(run);
    });
  });
}

function choose(run: Run): void {
  run.ask('savitri', 'I have carried that Friday for eleven years. Now you have it as well.', [
    { id: 'open', label: 'File it with her name on it, and stand next to her', run: () => go(run, 1) },
    { id: 'quiet', label: 'File the length, and leave the last page at home', run: () => go(run, 0) },
  ], 'Look at the dog a little longer');
}

function go(run: Run, open: 0 | 1): void {
  run.note('open', open);
  run.next();
}

function file(run: Run): void {
  // She is still at the chalk line, and nobody can be heard from there.
  run.leave('savitri');
  run.enter('savitri', 'savitri', { x: RECORDS.x + 26, y: RECORDS.y + 14 }, 'Savitri');
  run.enter('clerk', 'records', { x: RECORDS.x + 28, y: RECORDS.y - 8 }, 'The records clerk');
  run.spot('file', 'File the pictures', RECORDS, () => run.work({ work: { verb: 'turns', count: 8 }, done: () => {
    run.world.audio.cue('stamp', { volume: 0.2 });
    run.talk(run.recall('open') ? [
      ['clerk', 'And who signed for the twenty metres?'],
      ['savitri', 'I did. Write it down. Two t’s in “Savitri” if you must, but write it.'],
      ['clerk', 'Madam, you taught me to read these.'],
      ['savitri', 'Then you know which box it goes in.'],
    ] : [
      ['clerk', 'There is a page missing.'],
      ['me', 'There are four metres missing. I would start with those.'],
      ['savitri', 'Yes. Yes, start with those.'],
    ], () => run.finish('clean', run.recall('open') ? 'open' : 'quiet'));
  } }));
}

export const metres: Script = {
  icon: 'mission-measure',
  dress: run => void run.enter('savitri', 'savitri', run.index ? WAITING : { x: START.x, y: START.y - 12 }, 'Savitri'),
  beats: [
    { goal: 'Meet Savitri on the footpath by the ring road', detail: 'She has brought chalk', at: START, begin: meet },
    { goal: 'Walk the chalk line and measure the footpath', at: { x: START.x - 60, y: LINE }, begin: run => {
      run.people.savitri.walk(WAITING, 40);
      walk(run);
    } },
    { goal: 'Four metres short', detail: 'Savitri is reading the last page', at: WAITING, begin: short },
    { goal: 'File it at the Permit House', detail: 'The records window', at: RECORDS, begin: file },
  ],
};
