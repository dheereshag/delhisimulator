import { place } from '../../art/gali/plan.ts';
import { soil } from '../../hygiene.ts';
import { patchFestivals, stainOn } from '../../life/festivals.ts';
import { Colours, PLAYERS } from './colours.ts';
import type { Planner } from './party.ts';

const KANTA = place({ x: 521, y: 170 });
const TAP = place({ x: 498, y: 164 });
const GROUND = { x: 640, y: 1330 } as const;
const HOURS = [8, 14] as const;
/** What a bucket and a stone can do on the first day. The rest is a matter of time. */
const SCRUBBED = 0.7;

const NOTES = ['Eight people, five yeses. In the photograph nobody can tell who is who. That was the idea.', 'The same ground, a different pink. The old man in white said no again, and I asked him again.', 'My left ear is still green from last year. I did not tell anybody.'];

export const holi: Planner = party => {
  const { world, since, today } = party;
  if (today) for (const [i, [x, y]] of [[562, 1332], [716, 1372], [640, 1262]].entries()) party.put('bucket', { x, y }, { frame: i });
  if (since >= 0) for (const [i, [x, y]] of [[180, 170], [260, 168], [340, 172], [600, 176], [500, 174], [680, 170], [800, 176]].entries()) party.put('splat', place({ x, y }), { flat: true, frame: i });
  if (today) party.invite(PLAYERS.map(({ who, x, y, yes }) => ({ who, x, y, act: yes ? 'laugh' : 'stand', hours: HOURS })));
  const crowd = party.guests.slice(-PLAYERS.length);
  if (since < 0) party.invite([{ who: 'schoolboy', x: 104, y: 330, act: 'stand', hours: [15, 20], name: 'A boy with a plan', says: ['On Sunday, wear white. I am only saying. As a friend.', 'I have forty balloons. I am not allowed to say where. They are in the water tank.'] }]);

  function play(): void {
    world.apply(state => patchFestivals(soil(state, 'colours'), { stained: { day: state.day, share: Math.max(0.35, stainOn(state)) } }));
    world.speak('Flower powder and water. The rule is the same for everybody: ask first.', 3200);
    party.play(new Colours(party, crowd, hits => {
      party.cheer();
      party.finish('colours', { fun: 26, energy: -5, mood: 'happy', stats: { colours: 1 }, friends: party.friends(30) }, {
        says: hits > 5 ? 'I came in a blue shirt. It is now everybody’s shirt.' : 'I have hardly been hit. I look like a man who went to Holi on business.',
      });
    }));
  }

  function fold(): void {
    party.hands.start({ work: { verb: 'catch', times: 5 }, done: how => party.finish('dumplings', { hp: 4, fun: 8, xp: { cooking: 25 } }, { respect: 4, says: how === 'spoilt' ? '"This one looks like your scooter. We will eat it first, so that nobody asks."' : '"Closed, and nothing comes out. Now you know more than my son-in-law."', ms: 5000 }) });
  }

  function wash(): void {
    party.hands.start({ work: { verb: 'turns', count: 16 }, done: () => {
      world.apply(state => patchFestivals(state, { stained: { day: state.day, share: stainOn(state) * SCRUBBED } }));
      world.audio.cue('splash', { volume: 0.12 });
      party.finish('wash', { hp: 3 }, { says: 'The water is purple. I am still pink. We have agreed on Wednesday.', ms: 4600 });
    } });
  }

  return {
    moments: [
      { id: 'dumplings', when: [-1, 0], hours: [16, 21], ready: () => !party.did('colours'), title: 'Sweet dumplings with Kanta', icon: 'fest-dumpling', at: KANTA, speaker: 'Kanta', prompt: 'Fold sweet dumplings for tomorrow', start: fold },
      { id: 'colours', when: [0, 0], hours: HOURS, title: 'Holi on the cricket ground', icon: 'fest-colour', needs: 'powder', at: GROUND, radius: 60, dry: true, prompt: 'Open the bags of colour', start: play },
      { id: 'wash', when: [0, 0], hours: [9, 21], after: 'colours', title: 'Wash it off at the tap', icon: 'coldwater', at: TAP, prompt: 'Scrub', start: wash },
      { id: 'sweets', when: [0, 0], hours: [13, 21], after: 'colours', title: 'Kanta has kept you a plate', icon: 'fest-dumpling', at: KANTA, speaker: 'Kanta', prompt: 'Eat sweet dumplings on Kanta’s step',
        start: () => party.finish('sweets', { hp: 10, energy: 8, fun: 8 }, { respect: 3, says: party.did('dumplings') ? '"That is the one that you folded. It is the ugly one. It is also the best one, do not ask me why."' : '"Eat. You are the colour of a bus. Eat, bus."', ms: 5200 }) },
    ],
    note: () => party.recall(NOTES, ['colours'], 'I only folded the dumplings this year. There is one pink fingerprint on the plate, and it is not mine.'),
    update() {
      if (today && party.hour >= 8 && party.hour < 14 && !party.wet) party.gather(['rohit', 'neha', 'imran', 'priya'], [{ x: 640, y: 1394 }, { x: 556, y: 1394 }, { x: 726, y: 1388 }, { x: 636, y: 1236 }], 2);
      else party.dismiss();
    },
  };
};
