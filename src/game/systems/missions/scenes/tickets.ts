import type { Run, Script } from '../run.ts';

const BENCH = { x: 186, y: 1318 };
const SEAT = { x: 194, y: 1330 };
const TABLE = { x: 224, y: 1300 };

/** What he has kept, and what it proves. */
const PAPERS = {
  stamp: 'The office register: in at 9:31, signed',
  photo: 'A photograph of my number plate: 4207',
  mirror: 'The bill for a new mirror',
  none: 'I have nothing. That one is me',
} as const;
type Paper = keyof typeof PAPERS;

interface Ticket { charge: string; answers: Paper; right: string; wrong: string }
/** The picture says it, for whoever looks at the clock, the colour and the line. */
const TICKETS: readonly Ticket[] = [
  { charge: 'Speeding, 9:40, on the flyover', answers: 'stamp', right: 'In at 9:31. Unless you work in two places at once. I would believe it, but the law does not.', wrong: 'Look at the clock in the corner. Where were you at that time? And who wrote it down?' },
  { charge: 'Three on one scooter, 6:15', answers: 'photo', right: 'That one ends in 1. Yours ends in 7. It is always the seven. We should abolish it.', wrong: 'Count them, by all means. But first look at the plate.' },
  { charge: 'Over the stop line, 7:05', answers: 'none', right: '…', wrong: 'That is your plate, to the last digit. The clock says seven, and so does your face.' },
];

function meet(run: Run): void {
  run.spot('savitri', 'Sit down next to Savitri', SEAT, () => run.talk([
    ['savitri', 'Three tickets. Each one has a picture. People read the amount. Read the picture.'],
    ['savitri', 'Then you show me one paper for each. I will be the clerk. I was the clerk.'],
  ], () => run.next()), { radius: 30 });
}

function hearing(run: Run): void {
  const index = run.recall('ticket');
  const ticket = TICKETS[index];
  run.put('picture', 'ticket', { x: 286, y: 1404 }, { frame: index, over: true });
  run.task(`Ticket ${index + 1} of 3 · ${ticket.charge}`, index / 3);
  run.decide('Answer the ticket', SEAT, () => run.recall('paid') ? owned(run) : run.ask('savitri', `${ticket.charge}. What do you say?`,
    (Object.keys(PAPERS) as Paper[]).map(id => ({ id, label: PAPERS[id], run: () => reply(run, ticket, id) })), 'Look at the picture again'));
}

function reply(run: Run, { answers, right, wrong }: Ticket, paper: Paper): void {
  if (paper !== answers) {
    run.note('wrong', run.recall('wrong') + 1);
    run.world.audio.cue('error', { volume: 0.08 });
    return run.say('savitri', wrong);
  }
  if (paper === 'none') return third(run);
  run.world.audio.cue('stamp', { volume: 0.2 });
  run.talk([['savitri', right]], () => {
    run.note('ticket', run.recall('ticket') + 1);
    run.next(1);
  });
}

function third(run: Run): void {
  run.talk([
    ['savitri', 'Yes. That one is you. It is also badly printed. The date is one digit short. If you wanted, it would fall over by itself.'],
    ['me', 'I remember it. There was nobody there. Then there was a woman with a pram, and I looked at her, and she looked at my wheel.'],
  ], () => verdict(run));
}

/** The money has gone, and is not asked for twice. */
function owned(run: Run): void {
  run.note('paid', 1);
  run.talk([
    ['savitri', 'I will correct the date for them, then. In red. Otherwise your money goes to last century.'],
    ['savitri', 'Do you know how many people have paid the third one? I am trying to remember. I am enjoying that it takes so long.'],
  ], () => finish(run, 'owned'));
}

function verdict(run: Run): void {
  const { balanceInr } = run.world.state;
  run.ask('savitri', 'So. Do we fight the third one as well?', [
    { id: 'owned', label: 'Pay it. It was me · ₹500', disabled: balanceInr < 500, run: () => run.spend(3, () => owned(run), { cash: -500 }) },
    { id: 'fought', label: 'Fight it. The date is wrong, after all', run: () => run.talk([
      ['savitri', 'It is wrong. It will be cancelled. You are quite right.'], ['me', 'She says “quite” as if it were a small room.'],
    ], () => finish(run, 'fought')) },
  ], 'Read it once more');
}

const finish = (run: Run, choice: string): void => run.finish(run.recall('wrong') > 3 ? 'crooked' : 'clean', choice);

export const tickets: Script = {
  icon: 'mission-form',
  dress: run => {
    run.enter('savitri', 'savitri', BENCH, 'Savitri', 'sit');
    run.put('register', 'register', { x: TABLE.x + 30, y: TABLE.y + 6 });
  },
  beats: [
    { goal: 'Savitri is on the bench at the Permit House', detail: 'With three tickets that have your number on them', at: SEAT, begin: meet },
    { goal: 'Answer the three tickets', at: SEAT, begin: hearing },
  ],
};
