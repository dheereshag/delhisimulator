import { rupees } from '../../../format.ts';
import { askingPrice, payRate, refuseRate } from '../../../life/rate.ts';
import type { Look } from '../../encounters/actor.ts';
import type { Work } from '../../gali/handwork.ts';
import type { Point } from '../../world.ts';
import type { Run, Script } from '../run.ts';
import type { MissionId } from '../../../life/missions.ts';

const AUNTY = { x: 158, y: 1306 };
const COUNTERS: readonly Point[] = [{ x: 128, y: 1332 }, { x: 64, y: 1288 }, { x: 104, y: 1286 }, { x: 288, y: 1282 }];
/** The copy shop and the records window have counters of their own. */
const THERE: readonly number[] = [1, 2];
const OFFICE = 'registry';
const FEE = 400;

interface Counter { title: string; prompt: string; clerk: string; look: Look; work: Work; says: string; again: string }
const STEPS: readonly Counter[] = [
  { title: 'Counter one: a number', prompt: 'Hold your place in the queue', clerk: 'The number clerk', look: 'peon', work: { verb: 'creep', seconds: 4 }, says: 'Number forty-one. We are at nineteen. No, forty. Somebody has gone home to eat.', again: 'You left the queue. It closed behind you, like water.' },
  { title: 'Counter two: photographs', prompt: 'Keep aunty still for three photographs', clerk: 'The photographer', look: 'photographer', work: { verb: 'catch', times: 3 }, says: 'Madam, the machine asks you not to smile. Madam, the machine thanks you.', again: 'She has blinked in all of them. Once more, and nobody mention the committee.' },
  { title: 'Counter three: signatures', prompt: 'Turn the pages in the right order', clerk: 'The page clerk', look: 'records', work: { verb: 'calls', count: 5, memory: true }, says: 'Eleven signatures. She signed the last one twice. I will allow it.', again: 'That was page four, upside down. From the beginning.' },
];

/** Whoever he has stood by turns up, each at a different counter. */
const HELP: ReadonlyArray<{ after: MissionId; key: string; look: Look; name: string; at: Point; words: string }> = [
  { after: 'form', key: 'savitri', look: 'savitri', name: 'Savitri', at: { x: 262, y: 1296 }, words: 'I have come to watch counter four. I trained him. I would like to see what I trained.' },
  { after: 'chairs', key: 'uncle', look: 'm-uncle-sit', name: 'An uncle', at: { x: 150, y: 1334 }, words: 'I heard that there would be sitting. I have brought my own chair this time.' },
  { after: 'buyer', key: 'bittu', look: 'm-bittu', name: 'Bittu', at: { x: 186, y: 1334 }, words: 'A house with papers! I have only read about them.' },
];

function meet(run: Run): void {
  run.spot('aunty', 'Talk to Sushma aunty', AUNTY, () => run.talk([
    ['aunty', 'Four counters. They shut at half past three. I have been awake since four, ironing a file.'],
    ['aunty', 'His name is on everything. I do not want to take it off. I only want mine to be there as well, where a person can see it.'],
    ...HELP.filter(({ after }) => run.chose(after)).map(({ key, words }) => [key, words] as const),
  ], () => run.next()));
}

function counters(run: Run): void {
  const index = run.recall('counter');
  const step = STEPS[index];
  if (!step) return run.next();
  const at = COUNTERS[index];
  run.people.aunty.walk({ x: at.x + 24, y: at.y + 10 }, 48);
  run.task(step.title, index / COUNTERS.length);
  run.spot('counter', step.prompt, { x: at.x, y: at.y + 6 }, () => run.work({ work: step.work, done: how => {
    if (how === 'spoilt') return run.say('clerk' + index, step.again);
    run.world.audio.cue('stamp', { volume: 0.2 });
    if (!THERE.includes(index)) run.frame('counter' + index, 'counter', 4);
    run.say('clerk' + index, step.says);
    run.note('counter', index + 1);
    run.next(1);
  } }));
}

function last(run: Run): void {
  const at = COUNTERS[3];
  run.people.aunty.walk({ x: at.x - 26, y: at.y + 12 }, 48);
  run.decide('Talk to the last clerk', { x: at.x, y: at.y + 8 }, () => {
    const { state } = run.world;
    const price = askingPrice(state, OFFICE, FEE);
    if (price === null) return done(run, 'clean', [['clerk3', 'Everything is here. I have been told to say that when everything is here.']]);
    if (run.recall('asked')) return choose(run, price);
    run.talk([
      ['clerk3', 'It is all complete. Very complete. It is only that the officer has a great many complete files today.'],
      ['clerk3', 'Sometimes a file comes up by itself. Sometimes it needs a little tea. The officer takes his tea seriously.'],
      ['me', 'Aunty is looking at the wall, where the list of fees is. There is no tea on it.'],
    ], () => {
      run.note('asked', 1);
      choose(run, price);
    });
  });
}

function choose(run: Run, price: number): void {
  const { state } = run.world;
  const helped = run.chose('form') !== null;
  run.ask('clerk3', 'So. Shall it come up by itself?', [
    { id: 'read', label: `${helped ? 'Let Savitri' : 'Let aunty'} read the list of fees aloud, slowly · 10 min`, run: () => run.spend(10, () => refused(run, [
      [helped ? 'savitri' : 'aunty', '“Transfer of name between husband and wife: one hundred rupees.” It goes on. Shall I go on?'], ['clerk3', 'Madam, there is no need for—. There. It has come up. By itself.'],
    ])) },
    { id: 'wait', label: 'Sit down in front of the counter and eat sandwiches · 40 min', run: () => run.spend(40, () => refused(run, [
      ['aunty', 'Cheese or potato? Give him one as well. Sit, sit, we have the whole day.'], ['clerk3', 'It is 3:29. Please. Take the file. Take it.'],
    ])) },
    { id: 'paid', label: `Buy the tea · ${rupees(price)}`, disabled: state.balanceInr < price, run: () => run.spend(1, () => {
      run.world.apply(now => payRate(now, OFFICE, FEE));
      done(run, 'paid', [['clerk3', 'You see? By itself.'], ['aunty', 'Thirty years I have told people that this house is honest.']]);
    }) },
  ], 'Look at the wall as well');
}

function refused(run: Run, lines: Parameters<Run['talk']>[0]): void {
  run.world.apply(now => refuseRate(now, OFFICE));
  done(run, 'clean', lines);
}

function done(run: Run, choice: string, lines: Parameters<Run['talk']>[0]): void {
  run.frame('counter3', 'counter', 4);
  run.world.audio.cue('stamp', { volume: 0.24 });
  run.talk([...lines,
    ['aunty', '“Owner: Sushma.” It is a very small word, for how long it took.'],
    ['aunty', 'Do not look at me. Look at the file. The file is allowed to cry.'],
  ], () => run.finish(choice === 'paid' ? 'crooked' : 'clean', choice));
}

export const registry: Script = {
  icon: 'mission-form',
  dress: run => {
    run.enter('aunty', 'm-aunty', AUNTY, 'Sushma aunty');
    COUNTERS.forEach((at, i) => {
      const { look, clerk } = STEPS[i] ?? { look: 'secretary' as const, clerk: 'The last clerk' };
      if (THERE.includes(i)) return run.voice('clerk' + i, { x: at.x, y: at.y - 10 }, clerk);
      run.put('counter' + i, 'counter', at, { frame: run.recall('counter') > i ? 4 : i, solid: true });
      run.enter('clerk' + i, look, { x: at.x + 6, y: at.y - 9 }, clerk);
    });
    for (const { after, key, look, name, at } of HELP) if (run.chose(after)) run.enter(key, look, at, name);
  },
  beats: [
    { goal: 'Take Sushma aunty to the Permit House', detail: 'She is already there. She has been there since eight', at: AUNTY, begin: meet },
    { goal: 'Three counters, one after another', at: run => COUNTERS[Math.min(2, run.recall('counter'))], begin: counters },
    { goal: 'The last counter', at: COUNTERS[3], begin: last },
  ],
};
