import type { Point } from '../../world.ts';
import { bars, GOLD, GREEN, onFoot, RED } from '../kit.ts';
import { away, type Run, type Script } from '../run.ts';

const GATE = { x: 1300, y: 1034 };
const WALK: readonly Point[] = [{ x: 1640, y: 1044 }, { x: 1250, y: 1044 }];
/** Seconds of a call, and of the pause before the next one. */
const [CALL, PAUSE] = [5.2, 2.6];
const STEP = 41;
/** Beside him and not behind him: this near, and no nearer. */
const [CLOSE, FAR] = [11, 44];

const CALLS = ['No, the other quarter. The good one.', 'I am not shouting. This is how I walk.', 'Tell them yes, and then tell them how much.', 'Who approved it? Did I? Was I tired?', 'Let us circle back. I am circling already.'] as const;

const employed = (run: Run): boolean => run.world.state.career.company !== null;
const title = (run: Run): string => employed(run) ? 'Your boss' : 'The admissions officer';

function walkOn(run: Run): void {
  const leg = run.recall('leg');
  run.people.boss.walk(WALK[leg % 2], STEP, () => {
    run.note('leg', leg + 1);
    walkOn(run);
  });
}

function keepUp(run: Run): void {
  walkOn(run);
  const { boss } = run.people;
  onFoot(run, boss, 90, 'Nobody keeps step from a scooter. I would only be escorting him.');
  let [t, step, calls, talking] = [0, 0, 0, true];
  run.every(dt => {
    t += dt;
    const phase = t % (CALL + PAUSE);
    talking = phase < CALL;
    if (talking && phase - dt <= 0) run.say('boss', CALLS[calls++ % CALLS.length]);
    if (!talking && phase - dt < CALL) run.world.shout('…', boss, boss.name, 1800);
    const gap = away(boss, run.world.player);
    const beside = gap > CLOSE && gap < FAR;
    step = Math.max(0, Math.min(1, step + dt * (beside ? 0.075 * run.leeway : gap <= CLOSE ? -0.02 : -0.04)));
    bars(run, { x: boss.x, y: boss.y + 4 }, [[step, step > 0.7 ? GREEN : beside ? GOLD : RED]], 34);
    run.task(advice(gap, step, talking), step, beside ? 'good' : 'bad');
  });
  run.spot('ask', 'Ask him for Friday', boss, ask, { radius: 46 });

  function ask(): void {
    if (!talking && step >= 0.7) return run.next();
    step = Math.max(0, step - 0.3);
    run.say('boss', talking ? 'One finger. Do you see the finger? It means one minute.' : 'Sorry, who—. Walk with me. No, keep up.');
    run.world.audio.cue('error', { volume: 0.07 });
  }
}

function advice(gap: number, step: number, talking: boolean): string {
  if (gap <= CLOSE) return 'Too close. Walk a step to the side of him';
  if (gap >= FAR) return 'Catch up. He likes people beside him';
  if (step < 0.7) return 'Keep step with him';
  return talking ? 'Wait until he puts the phone down' : 'Now. Press E';
}

function answer(run: Run): void {
  run.people.boss.stay();
  run.decide('Go on talking to him', run.people.boss, () => {
    const work = employed(run);
    run.ask('boss', 'You keep up. Nobody keeps up. What is it?', [
      { id: 'shared', label: work ? 'Friday morning off, and the rest by phone · −5 energy' : 'Send the papers tonight and come on Friday with her · −5 energy', run: () => run.spend(4, () => run.talk([
        ['boss', work ? 'Half a day. For a sister. You will answer when I ring?' : 'Papers first, people second. That is how it should be done. Nobody does it.'],
        ['me', 'From the stairs. There is always a stairwell. I will be brilliant in it.'],
        ['boss', 'My sister filled in my form. I went on to sign everybody else’s. Go.'],
      ], () => run.finish('clean', 'shared')), { energy: -5 }) },
      { id: 'took', label: 'The whole day, and I will wear the good shirt · 8 min', run: () => run.spend(8, () => run.talk([
        ['boss', 'The whole day. Hm. You could have said that you were ill. Everybody is ill on Fridays.'],
        ['me', 'I am very well. She is seventeen, and she is getting in.'],
        ['boss', 'Then stand up straight in the photograph. They keep those.'],
      ], () => run.finish('clean', 'took'))) },
    ], 'Walk on with him');
  });
}

export const friday: Script = {
  icon: 'calls',
  dress: run => void run.enter('boss', employed(run) ? 'm-boss' : 'm-professor', { x: 1420, y: 1044 }, title(run)),
  beats: [
    { goal: 'Find him on the footpath at the tech park', detail: 'He walks up and down with his phone', at: GATE, begin: run => {
      walkOn(run);
      run.arrive(() => run.people.boss, 90, () => run.talk([
        ['me', 'There he is. Walking to nowhere, and late for it.'],
        ['me', 'Beside him, not behind him. And not while he has somebody in his ear.'],
      ], () => run.next()));
    } },
    { goal: 'Keep step, and ask between two calls', at: run => run.people.boss, begin: keepUp },
    { goal: 'Ask him for Friday', at: run => run.people.boss, begin: answer },
  ],
};
