import type { Look } from '../../encounters/actor.ts';
import type { Point } from '../../world.ts';
import { carry, hop, spread } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const GATE = { x: 946, y: 572 };
const HOUSE = { x: 1010, y: 470 };
/** Green, two plaits, and a tin trunk nearly her own size. Everybody else has one of those things. */
const CROWD: ReadonlyArray<{ look: Look; name: string; words: string }> = [
  { look: 'schoolgirl', name: 'A schoolgirl', words: 'I am not your sister. I have a brother. He is worse.' },
  { look: 'girl', name: 'A girl', words: 'Are you lost? You can stand with us. We are also lost, but as a group.' },
  { look: 'student', name: 'A student', words: 'Guddi? No. But if she has the timetable, I would like to meet her.' },
  { look: 'sareeGreen', name: 'A woman in green', words: 'Green, you said? Look down, son. There is a great deal of green about today.' },
  { look: 'boy', name: 'A boy', words: 'There was one with a trunk. She told the guard that his cap was on wrong. It was.' },
  { look: 'chessGirl', name: 'A girl with a book', words: 'Shh. It is the last chapter.' },
  { look: 'porter', name: 'A porter', words: 'She would not let me carry it. She asked me what my rate was, and then she laughed.' },
];
const PLACES: readonly Point[] = [{ x: 842, y: 562 }, { x: 868, y: 574 }, { x: 892, y: 564 }, { x: 914, y: 580 }, { x: 850, y: 594 }, { x: 876, y: 596 }, { x: 900, y: 598 }, { x: 926, y: 598 }];

function look(run: Run): void {
  const places = spread(PLACES, run.world.state.day);
  run.enter('guddi', 'm-guddi', places[0], 'Guddi');
  run.put('trunk', 'trunk', { x: places[0].x + 13, y: places[0].y - 2 });
  CROWD.forEach(({ look: who, name }, i) => mill(run, run.enter('c' + i, who, places[i + 1], name), places));
  run.say('me', 'She has written: “I am the one in green, with the trunk, being patient.” There are eight people here in green.');
  CROWD.forEach(({ words }, i) => run.spot('c' + i, () => run.recall('asked' + i) ? null : 'Excuse me. Guddi?', run.people['c' + i], () => {
    run.note('asked' + i, 1);
    run.note('wrong', run.recall('wrong') + 1);
    run.say('c' + i, words);
  }, { radius: 20 }));
  run.spot('guddi', 'Excuse me. Guddi?', run.people.guddi, () => {
    hop(run, 'guddi');
    run.talk([
      ['guddi', run.recall('wrong') ? 'You asked everybody except me. I counted, because I wanted to see how long it would take.' : 'You found me at once. I had prepared a whole speech about how long it would take.'],
      ['guddi', 'You are thinner. Mum said that you would say you are not.'],
      ['me', 'I am not.'],
      ['guddi', 'Take that end. It has my books in it, and Mum has added a pumpkin.'],
    ], () => run.next());
  }, { radius: 22 });
}

/** Nobody at a station stands still for long. */
function mill(run: Run, actor: Run['people'][string], places: readonly Point[]): void {
  const go = (): void => {
    if (run.gone) return;
    const home = places[Math.floor(Math.random() * places.length)];
    actor.walk({ x: home.x + Math.random() * 20 - 10, y: home.y + Math.random() * 12 - 6 }, 16 + Math.random() * 12, () => actor.stay());
  };
  run.every((() => {
    let left = Math.random() * 5;
    return (dt: number): void => {
      if ((left -= dt) > 0) return;
      left = 4 + Math.random() * 6;
      go();
    };
  })());
}

function haul(run: Run): void {
  const { guddi } = run.people;
  run.remove('trunk');
  carry(run, 'load', 'trunk', { lift: 5 });
  guddi.follow(run.world.player, 22, 70);
  let [t, line] = [0, 0];
  const REMARKS = ['Why is that cow wearing a garland? Is it her birthday?', 'How many people live here? No, on this pavement.', 'You wrote that it was a quiet street.', 'Is that your scooter? You said “vehicle”.'];
  run.every(dt => {
    t += dt;
    if (t < 5 || line >= REMARKS.length) return;
    t = 0;
    run.say('guddi', REMARKS[line++]);
  });
  run.arrive(HOUSE, 30, () => run.next());
}

function balcony(run: Run): void {
  run.enter('guddi', 'm-guddi', { x: HOUSE.x + 18, y: HOUSE.y }, 'Guddi').stay();
  run.put('trunk', 'trunk', { x: HOUSE.x + 34, y: HOUSE.y });
  run.decide('Tell Guddi about the balcony', { x: HOUSE.x, y: HOUSE.y }, () => {
    if (run.recall('told')) return choose(run);
    run.talk([
      ['guddi', 'So where is it? You wrote, “From the balcony I can see the whole city.” I have read that to my whole class.'],
      ['me', 'From my window I can see a wall. It is a good wall. In March there is some sun on it.'],
    ], () => {
      run.note('told', 1);
      choose(run);
    });
  });
}

function choose(run: Run): void {
  run.ask('guddi', 'Hello? You have gone quiet. You go quiet when it is a number.', [
    { id: 'confessed', label: 'Tell her: there is no balcony. There is a room, and it is mine', run: () => run.talk([
      ['guddi', '…'],
      ['guddi', 'I knew there was something. You never said which floor.'],
      ['guddi', 'I would have come to see a room. I would have come to see a wall, if you were standing next to it. Next time write the wall.'],
      ['guddi', 'Can we eat something now? I am going to be nice about it, but not on an empty stomach.'],
    ], () => run.finish('clean', 'confessed')) },
    { id: 'toured', label: 'Point at a balcony, and be a very good guide', run: () => tour(run) },
  ], 'Look at the trunk');
}

function tour(run: Run): void {
  run.say('me', 'That one. Third floor. The one with the plants. I do not go up in the daytime, because of the plants.');
  run.work({ work: { verb: 'calls', count: 6 }, done: how => run.talk([
    ['guddi', how === 'spoilt' ? 'You said third, and then you said second, and then you said “the plants are shy”.' : 'It is very nice. It is just as you wrote it.'],
    ['guddi', 'The man on it is waving. Wave back. It is your balcony.'],
    ['me', 'We both wave. One of us is not fooled, and I am beginning to think that it is not me.'],
  ], () => run.finish(how === 'spoilt' ? 'crooked' : 'clean', 'toured')) });
}

export const guddi: Script = {
  icon: 'mission-child',
  beats: [
    { goal: 'Find Guddi at the metro station', detail: 'Green, two plaits, a tin trunk', at: GATE, begin: look },
    { goal: 'Take the trunk up to the main road', detail: 'She has remarks', at: HOUSE, begin: run => {
      run.enter('guddi', 'm-guddi', { x: GATE.x - 30, y: GATE.y }, 'Guddi');
      haul(run);
    } },
    { goal: 'She would like to see the balcony', at: HOUSE, begin: balcony },
  ],
};
