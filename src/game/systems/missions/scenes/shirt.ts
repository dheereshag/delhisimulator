import type { Point } from '../../world.ts';
import { apply, openingProblem, openings } from '../../../career.ts';
import { onFoot } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const STOP = { x: 1204, y: 1046 };
const DESK = { x: 1516, y: 1026 };
const PUDDLES = [1276, 1344, 1412, 1474] as const;
const KERB = 1062;
/** How far the water goes, for something small and for something with a horn. */
const REACH = { small: [24, 44], large: [34, 64] } as const;
const MODELS = [['auto-0', 'small'], ['truck-0', 'large'], ['rickshaw-0', 'small'], ['truck-0', 'large'], ['auto-0', 'small']] as const;
const SPEED = 150;
const WHERE = ['On the sleeve. Sleeves can be rolled.', 'On the pocket. It looks like a map of somewhere.', 'On the collar. Not the collar.', 'I am now a brown shirt with clean parts.'];

function meet(run: Run): void {
  run.spot('dsouza', 'Talk to Ms. D’Souza', run.people.dsouza, () => run.talk([
    ['dsouza', 'You are the wall from the lane. I hear things. The panel is by the tech park gate, and it is in a good mood until noon.'],
    ['dsouza', 'Between here and there are four puddles and the whole of the traffic. Everybody I send is excellent, and arrives brown.'],
    ['me', 'Stand between the puddles when something comes. Walk when nothing does. It is most of what I know about the city.'],
  ], () => run.next()));
}

interface Splash { key: string; x: number; size: 'small' | 'large'; hit: Set<number> }

/** Everything on wheels goes through every puddle. */
function dash(run: Run): void {
  let [next, count] = [0.8, 0];
  const cars: Splash[] = [];
  onFoot(run, { x: 1370, y: 1044 }, 190, 'On the scooter I would only be the thing that splashes. On foot, then.');
  run.every(dt => {
    if ((next -= dt) <= 0) {
      next = 2.5 * run.leeway + Math.random() * 1.1;
      cars.push(send(run, count++));
    }
    for (const car of [...cars]) {
      car.x += SPEED * dt;
      run.things[car.key].setPosition(car.x, KERB + 14);
      for (const puddle of PUDDLES) if (car.x > puddle && !car.hit.has(puddle)) splash(run, car, puddle);
      if (car.x < 1700) continue;
      run.remove(car.key);
      cars.splice(cars.indexOf(car), 1);
    }
    const stains = run.recall('stains');
    run.task(stains ? `${stains} ${stains === 1 ? 'stain' : 'stains'} so far` : 'Still clean', 1 - stains / 4, stains > 1 ? 'bad' : 'good');
  });
  run.arrive(DESK, 30, () => run.next());
}

function send(run: Run, count: number): Splash {
  const [model, size] = MODELS[count % MODELS.length];
  const car: Splash = { key: 'car' + count, x: 1110, size, hit: new Set() };
  run.vehicle(car.key, model, { x: car.x, y: KERB + 14 }, 0);
  run.carried.add(car.key);
  run.world.audio.cue('whoosh', { volume: 0.08, rate: size === 'large' ? 0.7 : 1.2 });
  return car;
}

function splash(run: Run, car: Splash, puddle: number): void {
  car.hit.add(puddle);
  const [across, up] = REACH[car.size];
  const key = 'spray' + puddle;
  run.put(key, 'spray', { x: puddle, y: KERB }, { over: true }).setScale(car.size === 'large' ? 1.5 : 1);
  run.carried.add(key);
  [1, 2].forEach(frame => run.after(frame * 0.12, () => { if (run.things[key]) run.frame(key, 'spray', frame); }));
  run.after(0.4, () => run.remove(key));
  const { player, audio } = run.world;
  const near = Math.abs(player.x - puddle) < across && player.y > KERB - up;
  audio.cue('splash', { volume: near ? 0.2 : 0.05 });
  if (!near) return;
  const stains = run.recall('stains');
  run.note('stains', stains + 1);
  run.world.speak(WHERE[Math.min(WHERE.length - 1, stains)], 1700);
}

function interview(run: Run): void {
  run.decide('Sit down opposite the panel', DESK, () => {
    if (run.recall('asked')) return answer(run);
    run.talk([
      ['panel', 'Good morning. Please s—.'],
      ['panel', 'I know you. You stood in front of my truck. I drive in the mornings and hire in the afternoons. It is the same work.'],
      ['panel', run.recall('stains') ? 'That is a very interesting shirt.' : 'That is a very clean shirt. On this road. How?'],
    ], () => {
      run.note('asked', 1);
      answer(run);
    });
  });
}

function answer(run: Run): void {
  const clean = !run.recall('stains');
  run.ask('panel', 'So tell us about yourself, beginning with the shirt.', [
    { id: 'honest', label: clean ? 'I waited between the puddles. It took longer' : 'That was the truck at the third puddle. I counted wrong', run: () => end(run, 'honest', 'Somebody who counts. And says so. Write that down, and not in pencil.') },
    { id: 'joked', label: clean ? 'I am wearing three of them' : 'It was ironed. The road disagreed', run: () => end(run, 'joked', 'Ha. My brother-in-law makes jokes. He is also looking for work. Next question.') },
    { id: 'bluffed', label: 'It is Italian', run: () => end(run, 'bluffed', 'Italian. I see. The Italians have done a lot for buttons.') },
  ], 'Straighten your collar');
}

function end(run: Run, choice: string, words: string): void {
  run.talk([['panel', words], ['dsouza', 'You are on my board now. It is not a promise. It is cork.']], () => {
    invite(run);
    run.finish(run.recall('stains') > 2 ? 'crooked' : 'clean', choice);
  });
}

/** A real one, with a date, wherever they would like to see him next. */
function invite(run: Run): void {
  const { state } = run.world;
  const opening = openings(state).find(one => !openingProblem(state, one));
  if (!opening) return;
  run.world.apply(now => apply(now, opening, 'recruiter', 0));
  run.world.toast('An interview, from Ms. D’Souza', { text: 'The date is in the Work app.', icon: 'mail' });
}

const seat = (x: number): Point => ({ x, y: 1022 });

export const shirt: Script = {
  icon: 'mission-shirt',
  dress: run => {
    PUDDLES.forEach((x, i) => run.put('puddle' + i, 'puddle', { x, y: KERB + 8 }, { flat: true, frame: i % 2 }));
    run.enter('dsouza', 'dsouza', run.index ? { x: DESK.x + 38, y: 1032 } : { x: STOP.x + 14, y: 1040 }, 'Ms. D’Souza');
    run.put('table', 'buffet', { x: DESK.x, y: 1018 });
    run.enter('panel', 'carrier', seat(DESK.x - 10), 'The panel');
    run.enter('second', 'secretary', seat(DESK.x + 14), 'The other half of the panel');
  },
  beats: [
    { goal: 'Ms. D’Souza is at the bus stop', detail: 'A clean shirt. She will look at it first', at: STOP, begin: meet },
    { goal: 'Get to the panel in a clean shirt', at: DESK, begin: run => {
      run.people.dsouza.walk({ x: DESK.x + 38, y: 1012 }, 95);
      dash(run);
    } },
    { goal: 'The interview', at: DESK, begin: interview },
  ],
};
