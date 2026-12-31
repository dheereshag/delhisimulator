import { place } from '../../art/gali/plan.ts';
import { dwellingOf } from '../../art/homes/plan.ts';
import { friendOf, FRIENDS, message } from '../../life/social.ts';
import { PLACES } from '../../places.ts';
import type { SimState } from '../../types.ts';
import type { Moment, Party, Planner } from './party.ts';
import { Sister } from './sister.ts';
import { talk, type Line } from './talk.ts';

const STATION = { x: PLACES.station.door.x - 58, y: PLACES.station.door.y - 6 } as const;
const ROOM = { x: 112, y: 130 } as const;
/** Once her four big scenes are over she has a desk in Delhi, and only comes across town. */
const FORTY = 4;
const lives = (state: SimState): boolean => friendOf(state, 'guddi').scenes >= FORTY;

interface Sight { id: string; at: { x: number; y: number }; near: number; lines: readonly string[] }
/** What he has, when somebody asks him what he has got here. */
const SIGHTS: ReadonlyArray<Sight & { title: string }> = [
  { id: 'tea', title: 'Guddi: tea at Two Cups', at: { x: 746, y: 338 }, near: 40, lines: ['Two cups painted on the sign, and he sells it by the glass. I have never been so happy.', 'He knew how you take it. He did not ask. You LIVE here.'] },
  { id: 'lane', title: 'Show Guddi the lane', at: place({ x: 566, y: 170 }), near: 100, lines: ['PINKY TUITION. Somebody has painted that by hand, with a ruler, and then run out of wall. I am going to cry.', 'Everybody here has asked me if you eat. What have you TOLD them?'] },
  { id: 'food', title: 'Show Guddi Food Street', at: { x: 930, y: 1300 }, near: 90, lines: ['Eleven signs. Nine fonts. One of them is only letters that fell off the others. Can we have dinner here for ever?', 'I dreamed about this street. In the dream the dumplings were bigger. No. They are exactly right.'] },
];

/** Nobody has planned these. She only needs to come past. */
const SURPRISES: readonly Sight[] = [
  { id: 'cricket', at: { x: 640, y: 1290 }, near: 90, lines: ['The wall says NO CRICKET, and they are using it as the wicket. I want to marry this city.', 'They have written the score on the board by hand. The seven is wearing a hat. Who did that? I must meet him.'] },
  { id: 'garden', at: { x: 1300, y: 1310 }, near: 110, lines: ['NO PLUCKING. It does not say what. I am going to think about that all the way home.', 'Sit down for a minute. No reason. At home you never sat down either.'] },
  { id: 'temple', at: { x: 1310, y: 1868 }, near: 80, lines: ['There are a thousand people in there, and I can hear the water. How do they do that?', 'You said on the phone that you roll the bread here. Mum has told the whole village. She has told the goat.'] },
  { id: 'bazaar', at: { x: 1240, y: 790 }, near: 80, lines: ['FIXED PRICE ISH. Ish! Somebody thought of that, and somebody else paid a painter for it.', 'Three spoons for ten rupees. What is wrong with them? ...Nothing is wrong with them. What is wrong with ME that I ask?'] },
  { id: 'park', at: { x: 960, y: 790 }, near: 70, lines: ['An elephant that you slide down. We only had the haystack, and the haystack had the goat.', 'Do you remember when you pushed me on the swing until I was sick? I do. It was a very good day.'] },
  { id: 'cars', at: { x: 400, y: 720 }, near: 70, lines: ['HAPPY FAMILY MOTORS. Which of them is the happy one? It is not the man in the door.', 'One day you will come home in one of those, and Dad will walk round it twice and say: it is quite high.'] },
  { id: 'permits', at: { x: 150, y: 1290 }, near: 90, lines: ['And this is where you stand in the line? All day? What do they DO in there? ...You do not know either.', 'Nineteen notices on one door, and the one that says OPEN is behind the others.'] },
];

const HELLO = {
  train: [['Guddi', 'YOU HAVE GOT THIN. You have got tall. No. You have got shoes that match.'], ['Guddi', 'The train was four hours late and I have read every sign between home and here. Twice.'], 'She has brought a suitcase, an umbrella and a jar of pickle. The pickle had its own seat.'],
  metro: [['Guddi', 'I came all the way from the other side of the river. Forty minutes. With one change. I am a woman of the world.'], ['Guddi', 'I have brought you something from home. I went home to get it. Do not make a face.'], 'She holds the metro card as if she had printed it herself. This year she perhaps has.'],
} as const satisfies Record<string, readonly Line[]>;

const TIED: ReadonlyArray<readonly Line[]> = [
  [['Guddi', 'Hold still. Hold STILL. It is a knot, not an operation.'], ['Guddi', 'There. So. Now you have to look after me for a year. It is in the small print.'], 'I know what is in the small print. I have been reading it since you were four.', ['Guddi', '...That was nearly nice. Give me my present.']],
  [['Guddi', 'Other hand. No, that one. You always forget.'], ['Guddi', 'This year I have made it myself. It is kerned.'], 'It is a red thread with a very small letter A on it. The spacing is perfect. There is only one letter.'],
];
/** She does not need anybody to find a train. That is not why he takes her there. */
const ALONE = 'i have taken the late train. dont worry, a grandmother is guarding me. you fell asleep standing up, it was very impressive. the pickle is behind the rice';
const BYE: ReadonlyArray<readonly Line[]> = [
  [['Guddi', 'So. The room is terrible, the lane is wonderful, and you have got people. I am going to tell Mum in that order.'], ['Guddi', 'Do not wave. If you wave, I shall have to.'], 'She waved first. I have a witness. The whole platform.'],
  [['Guddi', 'I will text when I am there. I will text from the train too. And now. I am texting you now.'], 'My phone rings. It says: turn round. She is still standing there.'],
];
const NOTES = ['She counted the fonts on the way from the station. Forty-one. In the picture she is pointing at one of them.', 'The second thread is next to the first. I have not taken the first one off.', 'Every year she says that the room is terrible. Every year she stays longer.'];

/** She looks at what is there, and at what is not. */
function judge({ life: { flat: { owned } } }: SimState): string {
  const has = (id: string): boolean => owned.some(item => item === id);
  if (has('photos')) return 'You have hung up photographs. And I am in one. I am in ONE. We will talk about that. ...It is a good room.';
  if (has('guitar')) return 'A guitar. Can you play it? Do not play it. Eight out of ten.';
  if (has('plant')) return 'You have got a plant, and it is alive. Then you can probably keep yourself alive too. Seven out of ten.';
  if (has('rug') || has('tv')) return 'It looks as if somebody lives here on purpose. Six out of ten. One point off for the wall.';
  return 'One bed, one stove, one brother. Three out of ten. ...I am sleeping on the bed, by the way.';
}

export const sisters: Planner = party => {
  const { world, today } = party;
  const sister = today ? new Sister(world, STATION) : null;
  const suitcase = today && !party.did('meet') ? party.put('suitcase', { x: STATION.x + 13, y: STATION.y + 1 }, { shadow: false }) : null;
  const met = (): boolean => party.did('meet');
  /** She has come, and has not gone yet. */
  const around = (): boolean => met() && !party.did('bye');
  const seen = (from: readonly Sight[]): number => from.filter(({ id }) => party.did('see-' + id)).length;
  if (party.since < 0) party.invite([{ who: 'girl', x: 104, y: 330, act: 'stand', hours: [9, 20], name: 'A girl with four brothers', says: ['Four threads, four presents. It is the only day on which there are enough of them.', 'My brother says that he will always protect me. He is seven. I carry him over puddles.'] }]);
  if (sister && around()) {
    sister.here = true;
    sister.follow();
  }

  const unseen = (): Sight => SURPRISES.find(({ id }) => !party.did('see-' + id)) ?? SURPRISES[0];
  const nextSurprise = { get x() { return unseen().at.x; }, get y() { return unseen().at.y; } };

  /** Nothing to press: see `point` below. */
  const show = ({ id, title, at }: typeof SIGHTS[number]): Moment => ({ id: 'see-' + id, when: [0, 0], hours: [8, 21], ready: around, title, icon: 'eye', at });

  function meet(): void {
    talk(party, HELLO[lives(world.state) ? 'metro' : 'train'], () => {
      sister?.follow();
      party.finish('meet', { fun: 12, mood: 'happy', friends: { guddi: 40 } });
      world.toast('Guddi is with you today', { text: 'Show her what you have here. She rides on the back, and comments on it.', icon: 'fest-suitcase', tone: 'gold' });
    }, STATION);
  }

  function thread(): void {
    party.hands.start({ work: { verb: 'hold', seconds: 4 }, done: () => {
      party.treasure('thread');
      talk(party, party.yearly(TIED), () => party.finish('thread', { fun: 16, mood: 'happy', friends: { guddi: 80, mom: 30 } }), sister);
    } });
  }

  return {
    moments: [
      { id: 'meet', when: [0, 0], hours: [9, 17], title: 'Meet Guddi at the station', icon: 'fest-suitcase', at: STATION, radius: 26, speaker: 'Guddi', prompt: 'Say hello to Guddi', start: meet },
      ...SIGHTS.map(show),
      { id: 'room', when: [0, 0], hours: [9, 21], after: 'meet', ready: () => seen([...SIGHTS, ...SURPRISES]) >= 2, title: 'Let Guddi see the room', icon: 'furniture', at: dwellingOf(world.state.life.property.home)?.middle ?? ROOM, radius: 46, prompt: 'Ask what she thinks of the room', start: () => { sister?.say(judge(world.state), 6000); party.finish('room', { fun: 8, friends: { guddi: 25 } }); } },
      { id: 'thread', when: [0, 0], hours: [9, 21.5], after: 'room', title: 'A thread for your wrist', icon: 'fest-thread', needs: 'letters', at: dwellingOf(world.state.life.property.home)?.middle ?? ROOM, radius: 46, prompt: 'Hold out your wrist', start: thread },
      { id: 'wander', when: [0, 0], hours: [9, 22], after: 'thread', ready: () => around() && seen(SURPRISES) < SURPRISES.length, title: 'Show Guddi around', detail: () => `${seen(SURPRISES)} surprises so far`, icon: 'eye', at: nextSurprise },
      { id: 'bye', when: [0, 0], hours: [15, 23], after: 'thread', title: 'Guddi back to the station', icon: 'fest-suitcase', at: STATION, radius: 26, prompt: 'Say goodbye', start: () => talk(party, party.yearly(BYE), () => { if (sister) sister.here = false; party.finish('bye', { friends: { guddi: 40 } }); }, sister) },
    ],
    note: () => party.recall(NOTES, ['thread'], 'She was here. The thread is still in her bag. She says that it can wait, and that I cannot.'),
    over: state => around() ? message(state, FRIENDS.guddi, ALONE) : state,
    update(dt) {
      if (!sister) return;
      if (!met()) sister.here = party.hour >= 9 && party.hour < 17;
      suitcase?.setVisible(sister.here && !met());
      sister.update(dt);
      if (around() && !party.act && world.free) point(party);
    },
    destroy: () => sister?.destroy(),
  };
};

/** She does not wait to be shown. Being near enough is enough, on foot or from the back seat. */
function point(party: Party): void {
  const { player } = party.world;
  const sight = [...SIGHTS, ...SURPRISES].find(({ id, at, near }) => !party.did('see-' + id) && Math.hypot(player.x - at.x, player.y - at.y) < near);
  if (!sight) return;
  party.finish('see-' + sight.id, { fun: 8, friends: { guddi: 25 } });
  party.world.shout(party.yearly(sight.lines), { x: player.x - 12, y: player.y - 34 }, 'Guddi', 6000);
}
