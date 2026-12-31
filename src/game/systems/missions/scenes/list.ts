import { inView, lookout } from '../../../life/missions/verbs.ts';
import type { Look } from '../../encounters/actor.ts';
import { onFoot, RED } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const PRIYA = { x: 1556, y: 1044 };
const SHOP = { x: 1240, y: 1022 };
const WINDOW = { x: 1232, y: 1034 };
const HEDGES = [1506, 1436, 1350] as const;
/** Three people with nothing against him, who must not see him all the same. */
const LOOKOUTS: ReadonlyArray<{ key: string; look: Look; name: string; x: number; y: number; period: number; offset: number; caught: string }> = [
  { key: 'guard', look: 'm-guard', name: 'The gate guard', x: 1474, y: 1038, period: 3.2, offset: 0, caught: 'Sir! Pass, please. And why are you walking like a crab?' },
  { key: 'hr', look: 'secretary', name: 'Human Resources', x: 1396, y: 1026, period: 2.7, offset: 1.1, caught: 'Oh, hello! Lovely evening. Is there something that you would like to talk about?' },
  { key: 'peon', look: 'peon', name: 'The messenger', x: 1310, y: 1048, period: 3.7, offset: 2.4, caught: 'You are not on this footpath. I mean the list. I mean good evening.' },
];
const REACH = 72;
/** Seconds in somebody's eye before they have seen him. */
const NOTICED = 0.75;
/** The road goes round all three of them, but a man on foot in the traffic is looked at by everybody. */
const ROAD = { from: 1262, to: 1530, y: 1058 } as const;

function meet(run: Run): void {
  run.spot('priya', 'Talk to Priya', run.people.priya, () => run.talk([
    ['priya', 'Do not look. The shop with the red cloth. They print it there at eight, and then it is official.'],
    ['priya', 'Three people know both of us. When one of them turns her back, you walk. There are hedges. I never thought I would say that sentence.'],
    ['priya', 'The messenger is the last of them, and has no hedge behind him. Stop right at his shoulder. Nobody looks at his own shoulder.'],
    ['me', 'I have been sneaking past managers for years. Never towards something.'],
  ], () => run.next()));
}

const hidden = ({ world: { player } }: Run): boolean => HEDGES.some(x => Math.abs(player.x - x) < 21 && player.y > 1026 && player.y < 1046);

const inTraffic = ({ world: { player } }: Run): boolean => player.y > ROAD.y && player.x > ROAD.from && player.x < ROAD.to;

/** So close behind the messenger that he looks past him, both ways. */
const atShoulder = ({ world: { player } }: Run): boolean => Math.abs(player.x - LOOKOUTS[2].x) < 14 && Math.abs(player.y - LOOKOUTS[2].y) < 26;

function told(watched: boolean, road: boolean, covered: boolean, shoulder: boolean): string {
  if (shoulder && !watched) return 'At his shoulder. Go on when he turns back the way you came';
  if (road) return 'Nobody walks in the road. Everybody looks';
  return covered ? 'Behind the hedge. Nobody sees you' : watched ? 'Somebody is looking' : 'Walk while they look away';
}

function sneak(run: Run): void {
  let [t, seen] = [0, 0];
  onFoot(run, { x: 1400, y: 1044 }, 190, 'Nobody has ever sneaked on a scooter. It has a horn.');
  run.every(dt => {
    t += dt;
    const { player } = run.world;
    const covered = hidden(run);
    const pen = run.draw(2.7);
    const road = inTraffic(run);
    let watcher: typeof LOOKOUTS[number] | null = road ? LOOKOUTS[0] : null;
    for (const one of LOOKOUTS) {
      const { side, warned } = lookout(t, one.period, one.offset);
      const eye = { x: one.x, y: one.y - 4 };
      run.people[one.key].body.setFrame(run.people[one.key].body.frame.name.replace(/:\d+$/, ':' + (warned ? 0 : side > 0 ? 9 : 6)));
      const spotted = !covered && inView(eye, side, REACH, player);
      pen.fillStyle(spotted ? RED : 0xffe9a0, warned ? 0.14 : 0.38).fillTriangle(eye.x, eye.y, eye.x + side * REACH, eye.y - 6 - REACH * 0.42, eye.x + side * REACH, eye.y + 6 + REACH * 0.42);
      if (spotted) watcher = one;
    }
    seen = Math.max(0, watcher ? seen + dt / run.leeway : seen - dt * 0.7);
    run.task(told(!!watcher, road, covered, atShoulder(run)), seen / NOTICED, seen ? 'bad' : 'good');
    if (watcher && seen > NOTICED) {
      caught(run, watcher);
      seen = 0;
    }
    return Math.hypot(player.x - WINDOW.x, player.y - WINDOW.y) < 20 && arrived(run);
  });
}

function arrived(run: Run): true {
  run.next();
  return true;
}

/** Nobody is angry. He is only walked back to where he started, with company. */
function caught(run: Run, { key, caught: words }: typeof LOOKOUTS[number]): void {
  run.note('caught', run.recall('caught') + 1);
  run.world.audio.play('whistle');
  run.say(key, words);
  run.world.teleport(PRIYA.x + 16, PRIYA.y + 4);
  if (key === 'peon') run.after(3.4, () => run.say('priya', 'So close! Next time stop right beside the messenger, and wait until he looks back at the hedges.'));
}

function read(run: Run): void {
  run.spot('read', 'Read it upside down', WINDOW, () => run.work({ work: { verb: 'creep', seconds: 4 }, done: () => run.talk([
    ['printer', 'Bound or stapled? People prefer bound. It feels less like a list.'],
    ['me', 'Forty names, by alphabet. I find mine first, because I am like that. It is not there.'],
    ['me', 'Then I read down to P. It is a short word for so much paper.'],
  ], () => run.next()) }));
}

function back(run: Run): void {
  run.spot('priya', 'Talk to Priya', run.people.priya, () => run.ask('priya', 'You have a face like a printed page. So?', [
    { id: 'told', label: 'Tell her: her name is on it', run: () => run.talk([
      ['priya', '…'],
      ['priya', 'All right. Good. No, not good. But they will only say it on Friday, and until then I know, and they do not know that I know.'],
      ['priya', 'Take my plant. I am not leaving them the plant.'],
    ], () => end(run, 'told')) },
    { id: 'silent', label: 'Say that you could not read it', run: () => run.talk([
      ['priya', 'You read contracts upside down for fun. I have seen you.'],
      ['priya', 'All right. Then I will not ask you again. Will you water my plant this week? I forget it when I worry.'],
    ], () => end(run, 'silent')) },
  ], 'Say nothing yet'));
}

const end = (run: Run, choice: string): void => run.finish(run.recall('caught') > 2 ? 'crooked' : 'clean', choice);

export const list: Script = {
  icon: 'mission-eye',
  dress: run => {
    run.borrow('priya');
    run.enter('priya', 'm-priya', PRIYA, 'Priya');
    run.put('shop', 'printshop', SHOP, { solid: true });
    run.enter('printer', 'uncle', { x: SHOP.x + 36, y: SHOP.y + 6 }, 'The printer');
    HEDGES.forEach((x, i) => run.put('hedge' + i, 'hedgeBox', { x, y: 1048 }));
    for (const { key, look, name, x, y } of LOOKOUTS) run.enter(key, look, { x, y }, name);
  },
  beats: [
    { goal: 'Priya is at the tech park gate', detail: 'She says that you should walk as if you were not meeting her', at: PRIYA, begin: meet },
    { goal: 'Reach the print shop unseen', at: WINDOW, begin: sneak },
    { goal: 'Read the list', detail: 'Hold E, but not while the printer looks up', at: WINDOW, begin: read },
    { goal: 'Go back to Priya', detail: 'She is pretending to read a bus timetable', at: PRIYA, begin: back },
  ],
};
