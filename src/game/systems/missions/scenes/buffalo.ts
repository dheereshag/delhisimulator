import { shy } from '../../../life/missions/verbs.ts';
import type { Point } from '../../world.ts';
import { village } from '../kit.ts';
import { away, type Run, type Script } from '../run.ts';

const FIELD = village(1712, 800);
const HOME = village(1450, 806);
const HOST = village(1660, 782);
const [LEFT, TOP] = Object.values(village(1420, 786));
const [RIGHT, BOTTOM] = Object.values(village(1770, 826));
/** Too close, and she sits. She gets up when it was her own idea. */
const SULK = 3.2;

function meet(run: Run): void {
  run.spot('host', 'Talk to Dharampal', HOST, () => run.talk([
    ['host', 'There she sits. The surveyor has already drawn a line around her.'],
    ['surveyor', 'Clause nine. Where the animal rests, there rests the claim. I have not read clause ten.'],
    ['host', 'You cannot pull her and you cannot push her. She is a duchess. Stand somewhere, and she will prefer to be somewhere else. Not too near. Then she sits down, to show you.'],
  ], () => run.next()));
}

const inside = ({ x, y }: Point): Point => ({ x: Math.max(LEFT, Math.min(RIGHT, x)), y: Math.max(TOP, Math.min(BOTTOM, y)) });

function herd(run: Run): void {
  const { duchess } = run.people;
  let [sulk, t, grass] = [0, 0, 6];
  run.put('flag', 'flag', HOME);
  run.every(dt => {
    t += dt;
    const far = away(duchess, HOME);
    const start = away(FIELD, HOME);
    if (sulk > 0) {
      sulk -= dt;
      run.task('She has sat down. Step back', 1 - far / start, 'bad');
      return false;
    }
    if ((grass -= dt) < 0) {
      // Every now and then she has a thought of her own.
      if (grass < -1.6) grass = 7 + Math.random() * 5;
      run.task('She has found some grass. Wait', 1 - far / start);
      return false;
    }
    const next = shy(duchess, run.world.player, dt);
    if (next.moved === 'balks') {
      sulk = SULK / run.leeway;
      run.note('sat', run.recall('sat') + 1);
      run.world.audio.cue('grunt', { volume: 0.14 });
      run.world.shout('Hmmmph.', duchess, 'The Duchess', 1500);
      return false;
    }
    if (next.moved === 'away') stroll(run, next, dt);
    else duchess.stay();
    run.task(next.moved === 'away' ? 'She is leaving. It is her own decision' : 'Stand on the side that she should not go to', 1 - far / start, next.moved === 'away' ? 'good' : 'gold');
    if (far > 34) return false;
    run.next();
    return true;
  });
}

/** At the pace that suits her, towards where that would take her in half a second. */
function stroll(run: Run, next: Point, dt: number): void {
  const { duchess } = run.people;
  const [vx, vy] = [(next.x - duchess.x) / dt, (next.y - duchess.y) / dt];
  duchess.walk(inside({ x: duchess.x + vx * 0.5, y: duchess.y + vy * 0.5 }), Math.hypot(vx, vy));
}

function planks(run: Run): void {
  run.enter('duchess', 'duchess', HOME, 'The Duchess').stay('rest');
  run.people.host.walk({ x: FIELD.x - 26, y: FIELD.y + 6 }, 42);
  run.put('well', 'well', FIELD);
  run.spot('planks', 'Look at where she was sitting', { x: FIELD.x, y: FIELD.y + 6 }, () => run.work({
    work: { verb: 'hold', seconds: 4 },
    done: () => {
      run.frame('well', 'well', 1);
      run.world.audio.cue('splash', { volume: 0.16, rate: 0.7 });
      run.talk([
        ['host', 'My grandfather’s well. They closed it when he quarrelled with everybody. We looked for it for ten years. She has been sitting on it since Tuesday.'],
        ['surveyor', 'There is no well on my map.'],
        ['host', 'There is one under your foot.'],
      ], () => run.next());
    },
  }));
}

function share(run: Run): void {
  if (!run.things.well) run.put('well', 'well', FIELD, { frame: 1 });
  run.decide('Decide about the well', { x: FIELD.x, y: FIELD.y + 6 }, () => run.ask('host', 'So it is my well, by clause nine. She sat on it. And by the look of you, there is something that you want to say.', [
    { id: 'shared', label: 'Four families carry water past this field every day', run: () => run.talk([
      ['host', 'They were on the other side of the quarrel.'],
      ['host', 'All of them are dead who quarrelled. The rope does not know whose hand it is. All right. All right! Write it as common.'],
      ['surveyor', 'Clause ten does say “common”. I see it now.'],
    ], () => finish(run, 'shared')) },
    { id: 'kept', label: 'It is your well, by the law and by the buffalo', run: () => run.talk([
      ['host', 'It is. It is mine.'], ['host', 'It is very deep for one man.'],
    ], () => finish(run, 'kept')) },
  ], 'Look down it once more'));
}

const finish = (run: Run, choice: string): void => run.finish(run.recall('sat') > 6 ? 'crooked' : 'clean', choice);

export const buffalo: Script = {
  icon: 'mission-buffalo',
  dress: run => {
    run.absent('dharampal');
    run.enter('duchess', 'duchess', run.index > 1 ? HOME : FIELD, 'The Duchess', 'rest');
    run.enter('host', 'm-dharampal', HOST, 'Dharampal');
    run.enter('surveyor', 'surveyor', { x: HOST.x + 22, y: HOST.y - 6 }, 'The surveyor');
  },
  beats: [
    { goal: 'The Duchess has sat down in the wrong field', detail: 'Yellowfield, the far field in the east', at: HOST, begin: meet },
    { goal: 'Get her to the flag', at: run => run.people.duchess, begin: herd },
    { goal: 'What was she sitting on?', at: FIELD, begin: planks },
    { goal: 'An old well', at: FIELD, begin: share },
  ],
};
