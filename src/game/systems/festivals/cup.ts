import type { Point } from '../world.ts';
import { startCupFinal } from '../cricket.ts';
import type { Planner } from './party.ts';
import { puff } from './sparks.ts';
import { talk, type Line } from './talk.ts';

const PITCH = { from: { x: 572, y: 1316 }, to: { x: 700, y: 1316 } } as const;
const CAPTAIN: Point = { x: 640, y: 1352 };
/** His window looks out on the ground, which is the whole problem. */
const KHANNA: Point = { x: 726, y: 1252 };
const HEADS = { Rohit: CAPTAIN, 'Mr Khanna': KHANNA } as const;
const HOURS = [14, 19] as const;

const WON: ReadonlyArray<readonly Line[]> = [
  [['Rohit', 'Hold it. Hold it up. No, the other way up.'], ['Mr Khanna', 'Two windows. TWO. ...It was a very good six.'], 'The whole team on one scooter, and the cup in front, wearing my helmet.'],
  [['Rohit', 'Again. AGAIN. My mother has stopped asking when I will get a job.'], ['Mr Khanna', 'I have taken out the windows myself this year. Good evening.'], 'The cup knows the way home by now.'],
];
const LOST: ReadonlyArray<readonly Line[]> = [
  [['Rohit', 'Sector 9 have the cup.'], ['Rohit', 'But they have forgotten the lid.'], 'We carried the lid home as if it were the cup. From behind nobody could tell.'],
  [['Rohit', 'They came to get their lid back. I told them: play for it.'], 'So now it is the lid that everybody wants.', ['Rohit', 'And we still have it.']],
];
const NOTES = { won: 'We won it. In the picture I am the one under everybody.', lost: 'We lost, and the whole lane carried us home anyway. Nobody has told them.' } as const;

export const cup: Planner = party => {
  const { world, since, today } = party;
  if (since >= -1 && since <= 0) for (const x of [540, 660, 740]) party.put('bunting', { x, y: 1222 }, { shadow: false, depth: 1600 });
  // On its table for as long as nobody has won it, and afterwards only if it is ours.
  const trophy = today ? party.put('cup', { x: CAPTAIN.x + 26, y: CAPTAIN.y - 4 }) : null;
  const line = party.put('crease', { x: (PITCH.from.x + PITCH.to.x) / 2, y: PITCH.from.y }, { flat: true }).setVisible(party.did('chalk'));
  if (today) party.invite([
    { who: 'uncle', x: 524, y: 1270, act: 'stand', hours: [13, 19.5], name: 'A man with a radio', says: ['I listen to the big match on the radio and watch this one. This one is better. Nobody here is in an advertisement.', 'Sector 9 have a trainer. He has a whistle. We have Golu’s mother.'] },
    { who: 'boy', x: 540, y: 1276, act: 'laugh', hours: HOURS }, { who: 'girl', x: 556, y: 1270, act: 'laugh', hours: HOURS }, { who: 'sareeGreen', x: 700, y: 1262, act: 'laugh', hours: HOURS },
    { who: 'sardar', x: 716, y: 1268, act: 'stand', hours: HOURS }, { who: 'student', x: 736, y: 1262, act: 'laugh', hours: HOURS }, { who: 'uncleSweater', x: 520, y: 1376, act: 'stand', hours: HOURS }, { who: 'salwar', x: 748, y: 1372, act: 'laugh', hours: HOURS },
  ]);

  function chalk(): void {
    const draw = (progress: number): void => {
      line.setVisible(true).setCrop(0, 0, line.width * progress, line.height);
      party.show.scatter(puff(PITCH.from.x + (PITCH.to.x - PITCH.from.x) * progress, PITCH.from.y, 0xfaf6ea, 0.3));
    };
    party.hands.start({ work: { verb: 'balance', seconds: 7 }, ...PITCH, along: draw, done: how => party.finish('chalk', { fun: 6, friends: { rohit: 30 } }, { says: how === 'spoilt' ? '"It is a line. It is on a journey, but it is a line."' : '"Straight. Somebody is going to be out by this much, and it is going to be true."' }) });
  }

  function play(): void {
    const no = startCupFinal(world, ({ finished, won, runs }) => {
      if (!finished) return;
      party.treasure(won ? 'cup' : 'lid');
      if (won) party.finish('won');
      party.finish('final', { cash: won ? 900 : 120, fun: won ? 28 : 16, mood: 'happy', xp: { charm: 20 }, friends: { rohit: 60, imran: 25 } }, { respect: won ? 8 : 5 });
      party.cheer();
      talk(party, party.yearly(won ? WON : LOST), () => {
        party.finish('home', { fun: 6 });
        world.toast(won ? 'Lane No. 9 has won the Street Cup' : 'Sector 9 has won the Street Cup', { text: `${runs} runs, and a day off for the whole lane.`, icon: 'fest-cup', tone: 'gold' });
      }, HEADS);
    });
    if (no) world.speak(no, 3600);
  }

  return {
    moments: [
      { id: 'chalk', when: [-3, -1], hours: [8, 15], title: 'Chalk the line for Sunday', icon: 'fest-chalk', needs: 'chalk', at: PITCH.from, prompt: 'Draw the line with chalk', start: chalk },
      { id: 'final', when: [0, 0], hours: HOURS, title: 'Play the Street Cup final', icon: 'fest-cup', at: CAPTAIN, radius: 40, dry: true, speaker: 'Rohit', prompt: 'Play the Street Cup final', start: play },
    ],
    update: () => { trophy?.setVisible(!party.did('final') || party.did('won')); },
    note: () => party.did('won') ? NOTES.won : NOTES.lost,
  };
};
