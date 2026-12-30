import { MISSION_PROPS } from '../../../art/missions.ts';
import { dayRoll } from '../../../weather.ts';
import { DEPTH_AIR } from '../../depth.ts';
import { bars, GOLD, presses, RED } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const HERE = { x: 926, y: 1898 };
const BITTU = { x: 960, y: 1888 };
const COUPLE = { x: 890, y: 1894 };
const ROUNDS = 9;
type Sign = 'keen' | 'doubt' | 'still';
const SIGNS: readonly Sign[] = ['keen', 'doubt', 'still'];
/** What he says for each of the signs, and what a stranger would say who has not been paid. */
const SAID: Record<Sign, readonly string[]> = {
  keen: ['A balcony! I have always wanted something to stand on.', 'Is that marble? It is so nearly marble.', 'I would sign today. I have a pen.'],
  doubt: ['Three hundred thousand? For the front, or for all of it?', 'My brother saw a larger one. It was further away, and imaginary.', 'Hm.'],
  still: ['…'],
};

function meet(run: Run): void {
  run.spot('bittu', 'Talk to Bittu', HERE, () => run.talk([
    ['bittu', 'You are a buyer. You are from a good family and a bad flat. Say nothing that you would remember.'],
    ['bittu', 'Watch the card behind my file. Green arrow: you love it, D. Red arrow: you have doubts, A. Two bars: you do nothing at all, which is the most expensive one.'],
    ['me', 'He has laminated the cards.'],
  ], () => run.next()));
}

const signAt = (run: Run, round: number): Sign => round === 2 ? 'still' : SIGNS[Math.floor(dayRoll(run.world.state.day, 1600 + round) * 3)];
/** He gets faster as he gets happier. */
const patience = (round: number, leeway: number): number => (1.9 - round * 0.1) * leeway;

function act(run: Run): void {
  run.spot('act', 'Be a buyer', HERE, () => {
    run.world.teleport(HERE.x, HERE.y);
    run.hold(true, () => run.remove('card'));
    play(run);
  });
}

function play(run: Run): void {
  const { scene, audio } = run.world;
  const press = presses(run);
  const card = run.things.card = scene.add.image(BITTU.x, BITTU.y - 34, MISSION_PROPS, 'sign:0').setDepth(DEPTH_AIR + 2).setVisible(false);
  let [round, left, pause, wrong] = [0, 0, 1.4, 0];
  const judge = (good: boolean, sign: Sign): void => {
    card.setVisible(false);
    pause = 0.75;
    round++;
    if (!good) wrong++;
    audio.cue(good ? 'tick' : 'error', { volume: 0.12 });
    if (good && sign !== 'still') run.world.speak(SAID[sign][round % SAID[sign].length], 1300);
    else if (!good) run.say(round % 2 ? 'wife' : 'husband', round % 2 ? 'Is he all right?' : 'Do you know that man? He looks at you a great deal.');
  };
  run.every(dt => {
    run.task('Do what the card says', round / ROUNDS, wrong > 1 ? 'bad' : 'gold');
    if (pause > 0) {
      press();
      if ((pause -= dt) > 0) return false;
      if (round === ROUNDS || wrong > 3) return over(run, wrong);
      left = patience(round, run.leeway);
      card.setVisible(true).setFrame('sign:' + SIGNS.indexOf(signAt(run, round)));
      return false;
    }
    const sign = signAt(run, round);
    left -= dt;
    bars(run, { x: BITTU.x, y: BITTU.y - 22 }, [[left / patience(round, run.leeway), left < 0.5 ? RED : GOLD]], 20);
    const key = press();
    if (key === 'left' || key === 'right') judge(sign === (key === 'right' ? 'keen' : 'doubt'), sign);
    else if (left <= 0) judge(sign === 'still', sign);
    return false;
  });
}

function over(run: Run, wrong: number): boolean {
  run.remove('card');
  run.hold(false);
  if (wrong > 3) {
    run.note('again', run.recall('again') + 1);
    run.say('bittu', 'He is shy! He is a shy buyer. Give us one minute. Aman, from the start, and with your own face.');
    return true;
  }
  run.next();
  return true;
}

function wall(run: Run): void {
  run.decide('Decide what kind of buyer you are', HERE, () => {
    if (run.recall('seen')) return choose(run);
    run.talk([
      ['wife', 'We like it. We are only asking because of my chest. I have asthma. Is it dry?'],
      ['bittu', 'Dry! It is so dry that we water it.'],
      ['me', 'I have carried a fridge up those stairs. Behind the second door the wall is green, and it is not paint.'],
      ['husband', 'You want it as well, don’t you. We could see. If you want it, it must be good.'],
    ], () => {
      run.note('seen', 1);
      choose(run);
    });
  });
}

function choose(run: Run): void {
  run.ask('wife', 'You would tell us if there was something. Wouldn’t you?', [
    { id: 'warned', label: 'Show them the wall behind the second door', run: () => run.spend(4, () => run.talk([
      ['wife', 'It moves when you press it.'],
      ['bittu', 'That is a feature. It is a soft wall.'],
      ['husband', 'Thank you. You did not have to. You were winning.'],
      ['bittu', 'I will pay you anyway. I do not know why. Do not tell anybody that I have a why.'],
    ], () => finish(run, 'warned'))) },
    { id: 'played', label: 'Say that it is a very good flat', run: () => run.talk([
      ['me', 'It is a very good flat.'],
      ['wife', 'Then we take it! Oh, I am sorry. You wanted it so much.'],
      ['me', 'I will get over it. I start straight away, and it takes longer than I thought.'],
    ], () => finish(run, 'played')) },
  ], 'Look at the ceiling');
}

const finish = (run: Run, choice: string): void => run.finish(run.recall('again') > 1 ? 'crooked' : 'clean', choice);

export const buyer: Script = {
  icon: 'mission-hand',
  dress: run => {
    run.enter('bittu', 'm-bittu', BITTU, 'Bittu');
    run.enter('wife', 'wife', COUPLE, 'She');
    run.enter('husband', 'husband', { x: COUPLE.x - 18, y: COUPLE.y + 3 }, 'He');
  },
  beats: [
    { goal: 'Meet Bittu outside Yamuna Apartments', detail: 'He is showing two people the view of a road', at: HERE, begin: meet },
    { goal: 'Be the other buyer', detail: 'Watch the card behind his file', at: HERE, begin: act },
    { goal: 'She has asked you a question', at: HERE, begin: wall },
  ],
};
