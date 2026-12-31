import { DUEL, duel, faceOff, wavering } from '../../../life/missions/verbs.ts';
import { bars, GREEN, lane, RED } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const HERE = lane(927, 588);
const CARRIER = lane(927, 536);
const IMRAN = lane(866, 560);

const HIS = ['He looks at his watch.', 'He has switched off the radio.', 'He is looking in the mirror.'] as const;

function meet(run: Run): void {
  run.spot('imran', 'Talk to Imran', IMRAN, () => run.talk([
    ['imran', 'He drove in to deliver one sack. Now he wants out, and we want in. Nobody can turn. It is a very small war.'],
    ['driver', 'I have reversed for nobody since my wedding.'],
    ['imran', 'Look at his wheels, not at his face. When the wheels turn aside, he is thinking about it. Walk at him then.'],
    ['me', 'And when they are straight, I am a man standing in front of a truck.'],
  ], () => run.next()));
}

function stand(run: Run): void {
  run.spot('stand', 'Stand in front of him', HERE, () => {
    run.world.teleport(HERE.x, HERE.y);
    run.hold(true, () => run.things.carrier.setPosition(CARRIER.x, CARRIER.y));
    stare(run);
  }, { radius: 26 });
}

/** E walks at him. The wheels say when. */
function stare(run: Run): void {
  let now = duel();
  let said = 0;
  const seed = run.world.state.day + 3;
  run.world.toast('Hold E while his wheel is turned', { text: 'Let go when it is straight again. That is him, not thinking. Up or down walks away.' });
  run.every(dt => {
    const soft = wavering(now.t, seed);
    now = faceOff(now, run.keys.e.isDown, dt, seed, run.leeway);
    const at = { x: CARRIER.x, y: HERE.y - 6 - now.gap * 0.9 };
    run.things.carrier.setPosition(at.x, Math.round(at.y)).setDepth(at.y);
    run.frame('carrier', 'carrier', soft ? 1 : 0);
    bars(run, { x: HERE.x, y: HERE.y + 8 }, [[now.his, RED], [now.mine, GREEN]], 44);
    if (now.blunder && Math.floor(now.t * 3) !== Math.floor((now.t - dt) * 3)) run.world.audio.cue('error', { volume: 0.05 });
    if (now.his < 0.75 - said * 0.25 && said < HIS.length) {
      run.world.speak(HIS[said++], 1500);
      run.world.audio.cue('clank', { volume: 0.1 });
    }
    run.task(soft ? 'His wheel has turned. Walk' : 'His wheel is straight. Stand', 1 - now.his, soft ? 'good' : 'gold');
    if (now.mine <= 0) return lose(run);
    if (now.his <= 0) return win(run);
    return false;
  });
}

function lose(run: Run): true {
  run.hold(false);
  run.draw();
  run.world.audio.play('whistle');
  run.things.carrier.setPosition(CARRIER.x, CARRIER.y);
  run.say('driver', 'You blinked. It is all right. I have big lamps.');
  return true;
}

function win(run: Run): true {
  run.hold(false);
  run.next();
  return true;
}

function ask(run: Run): void {
  run.things.carrier.setPosition(CARRIER.x, HERE.y - 6 - DUEL.gap * 0.9);
  run.talk([
    ['driver', 'Fine. Fine! I will reverse. It is four hundred metres, with onions, and I have been driving since four.'],
    ['driver', 'My wife says I give way to nobody. She says it like a complaint.'],
    ['me', 'He has won this lane every day for an hour. He looks like it.'],
  ], () => run.decide('Decide who reverses', HERE, () => choose(run)));
}

function choose(run: Run): void {
  run.ask('driver', 'So. Who goes back?', [
    { id: 'held', label: 'He does. Forty dinners are getting cold', run: () => {
      run.frame('carrier', 'carrier', 2);
      run.world.scene.tweens.add({ targets: run.things.carrier, y: CARRIER.y - 6, alpha: 0, duration: 2600, ease: 'Quad.easeIn' });
      run.world.audio.cue('clank', { volume: 0.16 });
      run.talk([['driver', 'Four hundred metres. I am going to tell people that it was five.'], ['imran', 'You did not move at all. I have seen walls with more opinions.']], () => run.finish('clean', 'held'));
    } },
    { id: 'gave', label: 'We do. Guide the riders back out, one by one', run: () => guide(run) },
  ]);
}

function guide(run: Run): void {
  run.say('imran', 'You guide, I will shout at them. Left hand down. Whose left? His left.');
  run.work({
    work: { verb: 'calls', count: 6 },
    along: progress => {
      for (const [i, key] of ['one', 'two'].entries()) run.people[key].x = lane(896 - i * 46, 0).x - progress * 34;
    },
    done: how => {
      run.talk([
        ['driver', 'For me? All of them? Nobody has ever—. Wait. Take an onion. Take the sack.'],
        ['imran', how === 'spoilt' ? 'One of them has reversed into the barber. He is having a shave while he is there.' : 'Every dinner late, and every one of them will hear why.'],
      ], () => run.finish(how === 'spoilt' ? 'crooked' : 'clean', 'gave'));
    },
  });
}

export const reverse: Script = {
  icon: 'mission-reverse',
  dress: run => {
    run.borrow('imran');
    run.enter('imran', 'm-imran', IMRAN, 'Imran');
    run.enter('one', 'rider', lane(896, 566), 'A rider', 'fret');
    run.enter('two', 'riderWoman', lane(850, 548), 'A rider', 'fret');
    run.put('carrier', 'carrier', CARRIER);
    run.voice('driver', { get x() { return run.things.carrier.x; }, get y() { return run.things.carrier.y - 14; } }, 'The driver');
  },
  beats: [
    { goal: 'Imran is stuck in the mouth of your lane', detail: 'So is a truck', at: IMRAN, begin: meet },
    { goal: 'Hold your nerve', detail: 'Stand in front of the truck', at: HERE, begin: stand },
    { goal: 'Decide who reverses', at: HERE, begin: ask },
  ],
};
