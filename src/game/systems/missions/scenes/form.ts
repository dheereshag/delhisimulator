import { applyEffects } from '../../../life/effects.ts';
import { absoluteMinute } from '../../../simulation.ts';
import type { Run, Script } from '../run.ts';

const BENCH = { x: 186, y: 1318 };
const COPIER = { x: 64, y: 1294 };
const STAMPS = { x: 250, y: 1312 };
const COUNTER = { x: 104, y: 1292 };
/** Minutes until the shutter is on the ground. */
const OPEN = 62;
const CARD = 200;
/** Minutes after which it goes up again, for a new day of coming down. */
const REOPENS = 180;

const left = (run: Run): number => Math.max(0, run.recall('shut') - absoluteMinute(run.world.state)) / (OPEN * run.leeway);

/** Comes down a little with every slat, and does not go up again for anybody. */
function shutter(run: Run): void {
  const now = absoluteMinute(run.world.state);
  if (now - run.recall('shut') > REOPENS) run.note('shut', Math.round(now + OPEN * run.leeway));
  let shown = -1;
  run.every(() => {
    const share = left(run);
    const frame = Math.min(5, Math.floor((1 - share) * 6));
    if (frame !== shown) {
      if (shown >= 0) run.world.audio.cue('shutter', { volume: 0.12, rate: 1.2 });
      run.frame('window', 'shutter', frame);
      shown = frame;
    }
    run.task(share ? 'The shutter is on its way down' : 'The shutter is down. Savitri knows how to knock', share, share < 0.3 ? 'bad' : 'gold');
  });
}

function meet(run: Run): void {
  run.spot('savitri', 'Talk to Savitri', run.people.savitri, () => run.talk([
    ['savitri', 'Form 11-B. Three copies. Then four stamps, in an order that nobody has written down, because then anybody could do it.'],
    ['savitri', 'And then the counter. You see the shutter? It closes at half past. It has been half past since two o’clock.'],
    ['me', 'She has folded the form in four, and each fold has a reason.'],
  ], () => {
    run.note('shut', Math.round(absoluteMinute(run.world.state) + OPEN * run.leeway));
    run.next();
  }));
}

function copies(run: Run): void {
  shutter(run);
  run.spot('copies', 'Make three copies · ₹6', COPIER, () => run.work({
    work: { verb: 'catch', times: 3 },
    done: how => {
      if (how === 'spoilt') return run.say('boy', 'Three very good copies of your thumb. Again. The thumbs are free.');
      run.say('boy', 'Three copies, and one for the wall.');
      run.world.apply(state => applyEffects(state, { cash: -Math.min(6, state.balanceInr) }));
      run.next();
    },
  }));
}

function stamps(run: Run): void {
  shutter(run);
  run.spot('stamps', 'Four stamps, in the right order', STAMPS, () => {
    run.say('savitri', 'Watch my hand. I will show you once, and I will deny it.');
    run.work({
      work: { verb: 'calls', count: 4, memory: true },
      done: how => {
        run.world.audio.cue('stamp', { volume: 0.2 });
        if (how === 'spoilt') return run.say('savitri', 'That is the order for a boat. Once more.');
        run.next();
      },
    });
  });
}

function counter(run: Run): void {
  shutter(run);
  run.spot('counter', 'Hand it in', COUNTER, () => {
    if (run.recall('paid')) return bought(run);
    if (run.recall('told')) return choose(run);
    if (left(run)) return news(run);
    run.note('late', 1);
    run.talk([['savitri', 'Watch. Two short, one long. It is how his mother knocked.'], ['clerk', 'We are closed. Good afternoon, madam.']], () => run.spend(10, () => news(run)));
  });
}

function news(run: Run): void {
  run.people.clerk.stay('stand');
  run.talk([
    ['clerk', 'Form 11-B? There is no Form 11-B. It was abolished this morning. It is 11-C now.'],
    ['savitri', 'And where is an 11-C?'],
    ['clerk', 'They have not been printed. There was one, as a sample.'],
    ['me', 'It is under his tea. The glass has made a very neat ring on “Name of the deceased”.'],
  ], () => {
    run.note('told', 1);
    choose(run);
  });
}

function choose(run: Run): void {
  const { balanceInr } = run.world.state;
  run.ask('clerk', 'Is there anything else? I am drinking.', [
    { id: 'asked', label: 'Ask him how he takes his tea, and then ask · 4 min', run: () => run.spend(4, () => end(run, 'asked', [
      ['clerk', 'With ginger. Nobody asks that. They ask when I will be back from it.'], ['clerk', 'Here. It is a sample of a form. It may as well be a form.']])) },
    { id: 'lifted', label: 'Hold the glass up while Savitri slides it out', run: () => run.work({ work: { verb: 'creep', seconds: 3 }, done: () => end(run, 'lifted', [
      ['savitri', 'Thirty-four years I have wanted to do that.'], ['clerk', 'Did somebody move my tea?']]) }) },
    { id: 'paid', label: 'Buy one from the man at the gate · ₹200', disabled: balanceInr < CARD, run: () => run.spend(2, () => bought(run), { cash: -CARD }) },
  ], 'Let him finish his tea');
}

/** The money has gone, and is not asked for twice. */
function bought(run: Run): void {
  run.note('paid', 1);
  end(run, 'paid', [
    ['savitri', 'He sells the forms that this office gives away. He has a better chair than the officer.'], ['savitri', 'It will work. I would rather that it did not.'],
  ]);
}

function end(run: Run, choice: string, lines: Parameters<Run['talk']>[0]): void {
  run.enter('widow', 'visitorWoman', { x: 206, y: 1322 }, 'Mrs. Rawat');
  run.world.audio.cue('stamp', { volume: 0.22 });
  run.talk([...lines, ['widow', 'Is that all? It is done? I had brought food for the night.'], ['savitri', 'I will have the old one framed. It fought well.']],
    () => run.finish(choice === 'paid' || run.recall('late') ? 'crooked' : 'clean', choice));
}

export const form: Script = {
  icon: 'mission-form',
  dress: run => {
    run.enter('savitri', 'savitri', BENCH, 'Savitri');
    run.voice('boy', { x: COPIER.x, y: COPIER.y - 16 }, 'The copy shop');
    run.put('stamps', 'stamps', { x: STAMPS.x, y: STAMPS.y - 8 }, { solid: true });
    run.put('window', 'shutter', { x: COUNTER.x, y: COUNTER.y - 13 });
    run.enter('clerk', 'records', { x: COUNTER.x + 28, y: COUNTER.y - 8 }, 'The records clerk', 'eat');
  },
  beats: [
    { goal: 'Meet Savitri at the Permit House', detail: 'She is by the bench, reading something to the end', at: BENCH, begin: meet },
    { goal: 'Three copies of Form 11-B', at: COPIER, begin: copies },
    { goal: 'Four stamps, in the right order', at: STAMPS, begin: stamps },
    { goal: 'Get to the counter before the shutter does', at: COUNTER, begin: counter },
  ],
};
