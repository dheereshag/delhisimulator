import { bestBag, LIMIT, loved, weigh } from '../../../life/missions/verbs.ts';
import type { Point } from '../../world.ts';
import { hop, lane } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const SCALE = lane(642, 376);
const LEELA = lane(668, 372);
/** Thirty kilos of other people’s love. */
const THINGS = [
  { name: 'winter coat', kilos: 3.6, love: 5, words: 'It is minus ten there. I looked it up, and then I put the phone in a drawer.' },
  { name: 'lime pickle', kilos: 2.4, love: 6, words: 'My aunt made it. She has cried into it. It is part of the recipe.' },
  { name: 'nursing books', kilos: 5.2, love: 2, words: 'I know them by heart. They know me too.' },
  { name: 'pressure cooker', kilos: 4.1, love: 3, words: 'They sell pots there. They do not whistle.' },
  { name: 'family photograph', kilos: 1.3, love: 6, words: 'Everybody is looking at the wrong camera. It is the only one where they are all in it.' },
  { name: 'stethoscope', kilos: 0.9, love: 5, words: 'My first one. The left ear is quieter.' },
  { name: 'quilt', kilos: 4.4, love: 4, words: 'My mother’s. It smells of a cupboard, and I would like to smell of that cupboard.' },
  { name: 'three pairs of shoes', kilos: 3.7, love: 2, words: 'For work, for church, and for a person I may become.' },
  { name: 'brass lamp', kilos: 2.6, love: 3, words: 'Uncle says that no house is a house without it. He says that about many things.' },
  { name: 'steel lunch box', kilos: 1.8, love: 4, words: 'Three levels. Nobody there will understand it until noon.' },
] as const;
const BEST = bestBag(THINGS);
const place = (i: number): Point => ({ x: SCALE.x - 118 + i % 5 * 17, y: SCALE.y - 10 + Math.floor(i / 5) * 26 });

const packed = (run: Run): Array<typeof THINGS[number]> => THINGS.filter((_, i) => run.recall('in' + i));

function meet(run: Run): void {
  run.spot('leela', 'Talk to Leela', LEELA, () => run.talk([
    ['leela', 'You again, and there is light this time. My flight is at eleven. The bag may weigh twenty-three. They have brought thirty.'],
    ['aunt', 'Take everything. What does the aeroplane care?'],
    ['leela', 'I cannot leave anything here while they look at me. So you do it. You have a kind face, and they do not know where you live.'],
  ], () => run.next()));
}

/** The needle, and how far it is past the green. */
function needle(run: Run, kilos: number): void {
  const [x, y] = [SCALE.x, SCALE.y - 43];
  const turn = -2.4 + Math.min(1.15, kilos / 31) * 4.8 - Math.PI / 2;
  run.draw(SCALE.y + 1).lineStyle(2, kilos > LIMIT ? 0xc8342c : 0x1d1719).lineBetween(x, y, x + Math.cos(turn) * 8, y + Math.sin(turn) * 8);
}

function pack(run: Run): void {
  const show = (): void => {
    const kilos = weigh(packed(run));
    needle(run, kilos);
    run.task(`${kilos} of ${LIMIT} kilos · ${loved(packed(run))} of ${BEST} hearts`, kilos / LIMIT, kilos > LIMIT ? 'bad' : 'good');
  };
  THINGS.forEach(({ name, kilos, love, words }, i) => {
    const at = place(i);
    run.put('thing' + i, 'thing', at, { frame: i }).setAlpha(run.recall('in' + i) ? 0.35 : 1);
    run.spot('thing' + i, () => `${run.recall('in' + i) ? 'Take out' : 'Pack'} the ${name} · ${kilos} kg · ${love} hearts`, { x: at.x, y: at.y + 3 }, () => {
      const put = run.recall('in' + i) ? 0 : 1;
      run.note('in' + i, put);
      run.things['thing' + i].setAlpha(put ? 0.35 : 1);
      run.world.audio.cue(put ? 'pop' : 'tap', { volume: 0.14 });
      if (put) run.say('leela', words);
      else run.say('aunt', 'She is taking it out again. I am not saying anything. I am breathing.');
      show();
    }, { radius: 15 });
  });
  run.spot('close', () => packed(run).length > 2 ? 'Close the bag' : null, { x: SCALE.x, y: SCALE.y + 6 }, () => {
    if (weigh(packed(run)) > LIMIT) return run.say('leela', 'It does not close. I am sitting on it, and it does not close.');
    run.next();
  }, { radius: 16 });
  show();
}

function parcel(run: Run): void {
  run.frame('bag', 'bag', 0);
  const from = lane(727, 420);
  run.enter('stranger', 'stranger', from, 'A man with a parcel').walk({ x: LEELA.x + 30, y: LEELA.y }, 46);
  run.after(2, () => run.put('sealed', 'sealed', { x: LEELA.x + 34, y: LEELA.y - 8 }, { over: true }));
  run.decide('Settle the matter of the parcel', { x: SCALE.x, y: SCALE.y + 8 }, () => {
    if (run.recall('met')) return choose(run);
    run.talk([
      ['stranger', 'You are going to Canada? My brother is in Canada. It is only a small parcel. Two kilos. He will come to the airport.'],
      ['leela', 'What is in it?'],
      ['stranger', 'It is closed. It is a closed parcel.'],
      ['me', 'He says it to her shoes. He may be shy. He may be the other thing.'],
    ], () => {
      run.note('met', 1);
      choose(run);
    });
  });
}

function choose(run: Run): void {
  run.ask('stranger', 'It is only until the airport. Everybody helps everybody, no?', [
    { id: 'refused', label: 'No, and say it kindly: nobody carries what they have not packed', run: () => run.talk([
      ['me', 'She cannot. It is not about you. It is about every form at that airport, and they all ask the same question.'],
      ['stranger', 'Yes. Yes. The post office also asked.'], ['leela', 'I would have said yes, and then not slept for fourteen hours.'],
    ], () => finish(run, 'refused')) },
    { id: 'opened', label: 'Open it here, on the scale, together', run: () => run.work({ work: { verb: 'turns', count: 8 }, done: () => {
      run.put('sealed', 'parcel', { x: SCALE.x, y: SCALE.y - 8 }, { over: true });
      run.talk([
        ['me', 'Eye drops. A chemist’s bill, with today’s date. A letter that starts, “You never write.”'],
        ['stranger', 'She cannot see well. She did not want me to say.'], ['leela', 'Then write on the outside what is on the inside. Here, a pen. Now I can take it.'],
      ], () => finish(run, 'opened'));
    } }) },
  ], 'Ask him to wait');
}

function finish(run: Run, choice: string): void {
  hop(run, 'leela');
  run.talk([['aunt', 'What stays here, I will keep for you. I will also wear the shoes.'], ['leela', `${weigh(packed(run))} kilos. Look at it. That is me, exactly.`]],
    () => run.finish(loved(packed(run)) >= BEST * 0.8 ? 'clean' : 'crooked', choice));
}

export const kilos: Script = {
  icon: 'mission-scale',
  dress: run => {
    run.absent('leela');
    run.put('scale', 'scale', { x: SCALE.x, y: SCALE.y - 10 });
    run.put('bag', 'bag', { x: SCALE.x, y: SCALE.y - 9 }, { frame: 1 });
    run.enter('leela', 'leela', LEELA, 'Leela');
    run.enter('aunt', 'aunt', { x: LEELA.x + 20, y: LEELA.y - 12 }, 'An aunt');
    run.enter('cousin', 'cousinBoy', { x: LEELA.x + 36, y: LEELA.y - 4 }, 'A cousin');
  },
  beats: [
    { goal: 'Leela is at the scrap dealer’s scale', detail: 'So is her whole family', at: LEELA, begin: meet },
    { goal: 'Pack a life into twenty-three kilos', at: SCALE, begin: pack },
    { goal: 'One more parcel', at: SCALE, begin: parcel },
  ],
};
