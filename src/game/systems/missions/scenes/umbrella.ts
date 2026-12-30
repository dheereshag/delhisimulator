import { NODES, route } from '../../../city/paths.ts';
import { skyAt } from '../../../weather.ts';
import type { Point } from '../../world.ts';
import { bars, BLUE, onFoot, RED } from '../kit.ts';
import { away, type Run, type Script } from '../run.ts';

const SHELTER = { x: 1174, y: 1036 };
const STATION = { x: 1004, y: 556 };
/** Under it with her, and no closer than people are who met just now. */
const [COVER, POLITE] = [27, 9];
/** How fast she goes, by how the last minute has been. */
const PACES = [46, 58, 34, 52, 26, 50] as const;
const TALK: ReadonlyArray<readonly [who: string, words: string]> = [
  ['her', 'You are walking on the wet side so that I am not. Is there a word for that?'],
  ['me', 'Tilting. It is a very small umbrella.'],
  ['her', 'I teach swimming. I am aware that it is funny.'],
  ['her', 'Sorry, I slow down when I think. I was thinking about shoes.'],
  ['me', 'I once waited two hours for this road to dry. It was August.'],
  ['her', 'I had a speech for somebody today. He did not come. So I have a speech left over.'],
  ['her', 'Do not be nice about it. The evening is already being nice about it.'],
];

const raining = (run: Run): boolean => skyAt(run.world.state.day, run.world.state.minuteOfDay).rain > 0;

function meet(run: Run): void {
  run.spot('her', 'Offer half an umbrella', run.people.her, () => run.talk([
    ['me', 'Farida sent me. She says that you need an umbrella, and that I have one. It is a one-person umbrella. It has never been tested.'],
    ['her', raining(run) ? 'I am only going to the metro. I am also only going to be wet once.' : 'It has only just stopped. It is thinking about it. I am going to the metro, and I do not trust it.'],
    ['her', 'You may have the side with the wind.'],
  ], () => run.next()));
}

function step(run: Run, under: boolean, crowding: boolean): string {
  if (crowding) return 'Too close. Leave her some air';
  if (under) return 'In step, and mostly dry';
  return raining(run) ? 'She is getting wet. Catch up' : 'Catch up. The trees are still dripping';
}

/** Over both of them while they are near enough, and otherwise over him alone. */
function shelter(run: Run, under: boolean): void {
  const { people: { her }, world: { player } } = run;
  const middle = under ? { x: (her.x + player.x) / 2, y: (her.y + player.y) / 2 } : player;
  run.things.brolly.setPosition(Math.round(middle.x), Math.round(middle.y - 9)).setDepth(Math.max(her.y, player.y) + 0.5);
}

function walk(run: Run): void {
  const { her } = run.people;
  onFoot(run, her, 130, 'An umbrella on a scooter is a parachute.');
  const way: Point[] = route('bench', 'stairs').map(id => NODES[id]);
  const { player } = run.world;
  run.put('brolly', 'brolly', player);
  run.carried.add('brolly');
  let [dry, t, said, wait] = [run.recall('dry', 100) / 100, 0, 0, 3];
  let waiting = true;
  const stride = (): void => {
    if (!way.length) return run.next();
    her.walk(way[0], PACES[Math.floor(t / 4) % PACES.length], () => {
      way.shift();
      stride();
    });
  };
  run.every(dt => {
    t += dt;
    const gap = away(her, player);
    const under = gap < COVER;
    const crowding = gap < POLITE;
    dry = Math.max(0, Math.min(1, dry + dt * (under && !crowding ? 0.03 : -0.045 / run.leeway)));
    shelter(run, under);
    bars(run, { x: her.x, y: her.y + 4 }, [[dry, dry < 0.35 ? RED : BLUE]], 26);
    run.task(step(run, under, crowding), dry, under && !crowding ? 'good' : 'bad');
    // She waits for whoever is carrying the roof.
    if (gap > 120 && !waiting) {
      waiting = true;
      her.stay();
    } else if (gap < 60 && waiting) {
      waiting = false;
      stride();
    }
    if ((wait -= dt) <= 0 && said < TALK.length && under) {
      run.say(...TALK[said++]);
      wait = 6.5;
    }
    run.note('dry', Math.round(dry * 10) * 10);
  });
}

function goodbye(run: Run): void {
  run.decide('Say goodnight', STATION, () => run.ask('her', 'This is me. You are wet on one side. It is a very exact line.', [
    { id: 'listened', label: 'Ask for the speech that was left over · 5 min', run: () => run.spend(5, () => run.talk([
      ['her', 'It started, “I am not angry.” That was the weakest part.'],
      ['her', 'It is better with somebody listening. It is also shorter. Thank you. You did not mend it. I noticed that you did not.'],
      ['her', 'Hang the umbrella in the shelter, will you? Somebody else will have forgotten theirs.'],
    ], () => finish(run, 'listened')), { fun: 6 }) },
    { id: 'goodnight', label: 'Goodnight, and mind the step', run: () => run.talk([
      ['her', 'Goodnight. That was exactly the right amount of company.'],
      ['me', 'I hang the umbrella on the hook in the shelter. I am already half used to the rain.'],
    ], () => finish(run, 'goodnight')) },
  ], 'Shake the umbrella out'));
}

const finish = (run: Run, choice: string): void => run.finish(run.recall('dry', 100) < 30 ? 'crooked' : 'clean', choice);

export const umbrella: Script = {
  icon: 'mission-umbrella',
  dress: run => void run.enter('her', 'traveller', run.index > 1 ? { x: STATION.x + 16, y: STATION.y } : SHELTER, 'The swimming teacher'),
  beats: [
    { goal: 'Somebody is at the bus shelter without an umbrella', detail: 'On the main road, east side', at: SHELTER, begin: meet },
    { goal: 'Walk her to the metro under one umbrella', at: run => run.people.her, begin: walk },
    { goal: 'The metro gate', at: STATION, begin: goodbye },
  ],
};
