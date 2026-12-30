import type { Point } from '../../world.ts';
import { spread, lane, presses } from '../kit.ts';
import type { Run, Script } from '../run.ts';
import { DEPTH_AIR } from '../../depth.ts';

const GATE = lane(150, 164);
const AUNTY = lane(136, 158);
const POSTERS: readonly Point[] = [lane(178, 152), lane(232, 152), lane(300, 152), lane(344, 152)];
const SPEAKER = lane(400, 168);
const BOX = lane(196, 168);
/** Degrees either side of straight that nobody will write a letter about. */
const STRAIGHT = 4;
const SWING = 17;
/** Eleven votes in the box, five each, and one that is not a vote. */
const VOTES = ['w', 'w', 'w', 'w', 'w', 'o', 'o', 'o', 'o', 'o'] as const;

function meet(run: Run): void {
  run.spot('aunty', 'Talk to Sushma aunty', AUNTY, () => run.talk([
    ['aunty', 'WATER, that is me. ORDER, that is him. He wants lines painted on the ground. For scooters. In this lane, where God himself could not park.'],
    ['mishra', 'I can hear you. I am three metres away.'],
    ['aunty', 'My four posters hang like washing. Straighten them. A crooked poster is a promise about pipes.'],
  ], () => run.next()));
}

/** They swing on one nail. E when it is straight. */
function posters(run: Run): void {
  let t = 0;
  const hung = (): number => POSTERS.filter((_, i) => run.recall('hung' + i)).length;
  POSTERS.forEach((at, i) => {
    run.spot('poster' + i, () => run.recall('hung' + i) ? null : 'Nail it, when it is straight', { x: at.x, y: at.y + 8 }, () => {
      const image = run.things['poster' + i];
      if (Math.abs(image.angle) > STRAIGHT * run.leeway) {
        run.world.audio.cue('error', { volume: 0.07 });
        return run.say('mishra', 'Left a little. No, your other left. No, leave it, it suits her.');
      }
      image.setAngle(0);
      run.note('hung' + i, 1);
      run.world.audio.cue('clank', { volume: 0.12 });
      if (hung() === POSTERS.length) run.next();
      else run.task(`${hung()} of ${POSTERS.length} straight`, hung() / POSTERS.length);
    }, { radius: 20 });
  });
  run.task(`${hung()} of ${POSTERS.length} straight`, hung() / POSTERS.length);
  run.every(dt => {
    t += dt;
    POSTERS.forEach((_, i) => { if (!run.recall('hung' + i)) run.things['poster' + i].setAngle(Math.sin(t * (1.7 + i * 0.35) + i) * SWING); });
  });
}

function loudspeaker(run: Run): void {
  run.put('speaker', 'speaker', { x: SPEAKER.x, y: SPEAKER.y - 4 });
  let beep = 0;
  run.every(dt => {
    if ((beep -= dt) > 0) return;
    beep = 2.6;
    run.world.audio.cue('error', { volume: 0.05, rate: 2 });
    run.world.shout('EEEEEEE—water—EEEEE', SPEAKER, 'The loudspeaker', 1400);
  });
  run.spot('speaker', 'Calm the loudspeaker', { x: SPEAKER.x, y: SPEAKER.y + 4 }, () => run.work({
    work: { verb: 'balance', seconds: 7 },
    done: how => {
      if (how === 'spoilt') return run.say('aunty', 'Now it is receiving a taxi. Turn it back!');
      run.talk([['aunty', 'Water. For one hour more. Every day. Thank you.'], ['me', 'It is a very short speech. Somebody on a roof claps, and then a whole roof does.']], () => run.next());
    },
  }));
}

/** One paper after another: left for her, right for him, and the last one is his own. */
function count(run: Run): void {
  run.enter('aunty', 'm-aunty', { x: BOX.x - 40, y: BOX.y }, 'Sushma aunty');
  run.enter('mishra', 'm-uncle', { x: BOX.x + 40, y: BOX.y }, 'Mishra uncle');
  run.put('box', 'ballot', BOX);
  if (run.recall('tie')) return tie(run);
  run.spot('count', 'Count the votes', { x: BOX.x, y: BOX.y + 6 }, () => {
    run.world.toast('A for WATER, D for ORDER', { text: 'Pink to aunty, blue to Mishra uncle. Up or down walks away.' });
    run.hold(true);
    sort(run);
  });
}

function sort(run: Run): void {
  const votes = spread(VOTES, run.world.state.day + 5);
  const press = presses(run);
  const paper = run.put('paper', 'poster', { x: BOX.x, y: BOX.y - 32 }, { depth: DEPTH_AIR + 1, frame: votes[0] === 'w' ? 0 : 1 });
  run.carried.add('paper');
  let [i, flying] = [0, 0];
  run.every(dt => {
    if (flying) {
      flying = Math.max(0, flying - dt);
      if (flying) return false;
      if (i === votes.length) return counted(run);
      paper.setPosition(BOX.x, BOX.y - 32).setAlpha(1);
      run.frame('paper', 'poster', votes[i] === 'w' ? 0 : 1);
    }
    const key = press();
    if (key !== 'left' && key !== 'right') return false;
    if ((key === 'left') !== (votes[i] === 'w')) {
      run.note('wrong', run.recall('wrong') + 1);
      run.world.audio.cue('error', { volume: 0.1 });
      run.say(key === 'left' ? 'mishra' : 'aunty', 'That one is mine. I know the handwriting. I know the hand.');
      return false;
    }
    i++;
    flying = 0.28;
    run.world.scene.tweens.add({ targets: paper, x: BOX.x + (key === 'left' ? -36 : 36), alpha: 0, duration: 240 });
    run.world.audio.cue('tick', { volume: 0.16, rate: 0.9 + i * 0.04 });
    run.task(`${i} of ${votes.length} counted`, i / votes.length);
    return false;
  });
}

function counted(run: Run): boolean {
  run.remove('paper');
  run.hold(false);
  run.note('tie', 1);
  tie(run);
  return true;
}

function tie(run: Run): void {
  run.decide('Cast the last vote', { x: BOX.x, y: BOX.y + 6 }, () => {
    if (run.recall('told')) return choose(run);
    run.talk([
      ['me', 'Five and five. And a shopping list, which has been folded like a vote. It says onions.'],
      ['mishra', 'Then it is a tie. Rule four: whoever has counted decides.'],
      ['aunty', 'I wrote rule four. I wrote it against him.'],
    ], () => {
      run.note('told', 1);
      choose(run);
    });
  });
}

function choose(run: Run): void {
  run.ask('aunty', 'Well? You live here. You also owe me rent. I mention the one, and not the other.', [
    { id: 'water', label: 'WATER: one hour more, every day', run: () => run.talk([
      ['mishra', 'Water. Fine. I will be clean and disorganised, like everybody else.'], ['aunty', 'Mishra. You will do the minutes. Nobody else can spell “committee”.'],
    ], () => finish(run, 'water')) },
    { id: 'parking', label: 'ORDER: lines on the ground, for the scooters', run: () => run.talk([
      ['aunty', 'Lines. You voted for lines. You, who park like a sneeze.'], ['mishra', 'I will paint them myself. Sushma, would you hold the string? You have a straight eye. I have always said so.'],
    ], () => finish(run, 'parking')) },
  ], 'Read the shopping list again');
}

const finish = (run: Run, choice: string): void => run.finish(run.recall('wrong') > 3 ? 'crooked' : 'clean', choice);

export const election: Script = {
  icon: 'mission-vote',
  dress: run => {
    POSTERS.forEach((at, i) => run.put('poster' + i, 'poster', { x: at.x, y: at.y - 14 }, { depth: at.y - 2 }));
    [lane(206, 152), lane(326, 152)].forEach((at, i) => run.put('his' + i, 'poster', { x: at.x, y: at.y - 14 }, { frame: 1, depth: at.y - 2 }));
    run.enter('aunty', 'm-aunty', AUNTY, 'Sushma aunty');
    run.enter('mishra', 'm-uncle', lane(170, 170), 'Mishra uncle');
  },
  beats: [
    { goal: 'Sushma aunty is standing for election', detail: 'At your own gate', at: GATE, begin: meet },
    { goal: 'Straighten her four posters', at: lane(240, 162), begin: posters },
    { goal: 'The loudspeaker has opinions', at: SPEAKER, begin: loudspeaker },
    { goal: 'Count the votes', at: BOX, begin: count },
  ],
};
