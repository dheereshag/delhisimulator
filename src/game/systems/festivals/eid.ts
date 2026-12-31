import { PLACES } from '../../places.ts';
import type { Point } from '../world.ts';
import type { Planner, Standing } from './party.ts';
import { talk, type Line } from './talk.ts';

const [GARDEN_LEFT, GARDEN_TOP] = PLACES.garden.rect;
const lawn = (x: number, y: number): Point => ({ x: GARDEN_LEFT + x, y: GARDEN_TOP + y });
const POT = lawn(96, 96);
const CLOTH = lawn(66, 194);
/** Beside the pot, not behind it. */
const COOK = lawn(70, 100);
const IMRAN = lawn(128, 104);
const [MARKET_LEFT, MARKET_TOP] = PLACES.bazaar.rect;
const MARKET = { x: MARKET_LEFT + 68, y: MARKET_TOP + 88 } as const;
/** Imran, between two carts, without the list. */
const WAITING: Point = { x: MARKET.x + 12, y: MARKET.y + 8 };

const NIGHT = [17, 23.5] as const;

const LIST: readonly Line[] = [
  ['Imran', 'My mother has given me a list. I have lost the list. She has told me the list again, and I have lost that also.'],
  ['Imran', 'You listen. You are good at it. Then we walk, and you say left or right.'],
];
const WRONG: readonly Line[] = [['Imran', 'That is a lampshade. My mother asked for almonds.'], 'We went back. They had almonds.'];
const FOUND: readonly Line[] = [['Imran', 'Bangles, thread, almonds, and the moon. She has the moon already, she saw it from the kitchen.'], 'She counted it all twice, and then she put an almond in my pocket. For the way.'];

const LUNCHES: ReadonlyArray<readonly Line[]> = [
  [['Imran’s mother', 'You are Aman. You are the one who does not eat.'], 'I eat, Aunty.', ['Imran’s mother', 'We will see.'], ['Imran', 'Nobody has ever left this cloth hungry. One man left it on a stretcher, but he was happy.'], 'There were people on that cloth whom nobody knew. Somebody moved up. That was the whole procedure.'],
  [['Imran’s mother', 'Last year four plates. I have told people about you.'], ['Imran', 'She tells them that you are her son. She tells them that I am the friend.'], 'I have moved up twice today, for people I did not know. I did it without looking.'],
];
const NOTES = ['The first Eid. Three hugs, four plates and a girl with a moustache.', 'I knew where to sit this year. I sat somewhere else, so that somebody new could have it.', 'The cloth is longer every year. They sew on a piece.'];

const CHILDREN: ReadonlyArray<{ who: string; at: Point; name: string; says: string }> = [
  { who: 'girl', at: lawn(60, 156), name: 'Zara', says: 'Eid greetings! I am five. I can count to envelope.' },
  { who: 'boy', at: lawn(78, 150), name: 'Bilal', says: 'Thank you. I am saving for a goat. Or a balloon.' },
  { who: 'schoolgirl', at: lawn(108, 158), name: 'Sana', says: 'My brother got one too? Then all is well.' },
  { who: 'patkaBoy', at: lawn(126, 152), name: 'Jeet', says: 'I am from next door. Our holiday was in the smog season. We share.' },
];

export const eid: Planner = party => {
  const { world, since, today } = party;
  const pot = today ? party.put('pot', POT, { solid: 26 }) : null;
  if (today) {
    party.put('canopy', { x: POT.x, y: POT.y + 8 }, { depth: POT.y - 30, shadow: false });
    party.put('cloth', CLOTH, { flat: true });
    party.light(POT.x, POT.y - 10, 1, { tint: 0xffb070 });
    party.invite([
      { who: 'hijab', ...COOK, act: 'still', hours: [8, 20], name: 'Imran’s mother', says: ['Stir, do not beat. It is milk, not a carpet.', 'Imran sat on my kitchen floor for thirty years. Now he brings people. It is an improvement.'] },
      ...[-52, -20, 14, 46].map((dx, i) => ({ who: ['kurta', 'sareeRed', 'uncle', 'salwar'][i], x: CLOTH.x + dx, y: CLOTH.y - 12, act: 'ground' as const, hours: [12, 20] as const })),
      ...[-36, 30].map((dx, i) => ({ who: ['sardar', 'student'][i], x: CLOTH.x + dx, y: CLOTH.y + 24, act: 'ground' as const, hours: [12, 20] as const })),
      ...CHILDREN.map(({ who, at }) => ({ who, x: at.x, y: at.y, act: 'laugh' as const, hours: [9, 20] as const })),
      { who: 'kurta', x: IMRAN.x + 26, y: IMRAN.y + 4, act: 'stand', hours: [8, 20] }, { who: 'uncleSweater', x: IMRAN.x + 42, y: IMRAN.y + 10, act: 'stand', hours: [8, 20] },
    ]);
  }
  if (since === -1) {
    party.put('cart-eid', { x: MARKET.x - 46, y: MARKET.y - 12 }, { solid: 44 });
    party.put('cart-rakhi', { x: MARKET.x + 48, y: MARKET.y - 12 }, { solid: 44 });
    party.put('cart-lohri', { x: MARKET.x - 84, y: MARKET.y + 44 }, { solid: 44 });
    for (const [x, y, tint] of [[-46, -34, 0xffc060], [48, -34, 0xff9ac0], [-84, 22, 0xffd080], [40, 30, 0x9ad8ff]]) party.light(MARKET.x + x, MARKET.y + y, 1, { tint, strength: 0.42 });
    for (const [x, y] of [[-60, -52], [60, -52], [0, 0]]) party.put('bunting', { x: MARKET.x + x, y: MARKET.y + y }, { shadow: false, depth: MARKET.y + 80 });
    party.invite([
      { who: 'kurta', x: MARKET.x - 16, y: MARKET.y - 14, act: 'sell', hours: NIGHT }, { who: 'salwarPink', x: MARKET.x + 82, y: MARKET.y - 8, act: 'browse', hours: NIGHT },
      { who: 'porter', x: MARKET.x - 54, y: MARKET.y + 42, act: 'sell', hours: NIGHT }, { who: 'sareeRed', x: MARKET.x - 100, y: MARKET.y + 56, act: 'browse', hours: NIGHT }, { who: 'sardar', x: MARKET.x - 82, y: MARKET.y + 60, act: 'browse', hours: NIGHT },
      { who: 'student', x: MARKET.x + 34, y: MARKET.y + 40, act: 'laugh', hours: NIGHT }, { who: 'schoolgirl', x: MARKET.x + 50, y: MARKET.y + 44, act: 'laugh', hours: NIGHT },
      { who: 'hijab', x: MARKET.x + 62, y: MARKET.y + 6, act: 'browse', hours: NIGHT, name: 'A woman with nine bags', says: ['Every year I say: this year, early. Every year I meet everybody here at ten at night, and they have said it too.'] },
      { who: 'boy', x: MARKET.x - 34, y: MARKET.y + 10, act: 'laugh', hours: NIGHT },
    ]);
  }

  function market(): void {
    talk(party, LIST, () => party.hands.start({ work: { verb: 'calls', count: 5, memory: true }, done: how => {
      world.audio.cue('coin', { volume: 0.1 });
      talk(party, how === 'spoilt' ? [...WRONG, ...FOUND] : FOUND, () => party.finish('list', { fun: 10, friends: { imran: 35 } }));
    } }), WAITING);
  }

  function stir(): void {
    party.hands.start({
      work: { verb: 'turns', count: 14 }, along: progress => pot?.setFrame(`pot:${Math.floor(progress * 14) % 2}`),
      done: how => party.finish('noodles', { fun: 10, xp: { cooking: 30 }, friends: { imran: 25 } }, { says: how === 'spoilt' ? '"It has stuck a little. Good. Everybody fights for that part."' : '"Slow and all the way round. Who has taught you?" She has, just now. She nods. She is very good.', ms: 5000 }),
    });
  }

  function hugs(): void {
    world.speak('Three hugs each: left, right, and left again. Get the side wrong and it is a head-butt.', 3400);
    party.hands.start({ work: { verb: 'calls', count: 6 }, done: how => {
      party.cheer();
      party.finish('hugs', { fun: 12, mood: 'happy', friends: { imran: 40 } }, { says: how === 'spoilt' ? 'I have met Imran’s uncle, forehead first. He says it counts.' : 'Six hugs. I had forgotten what they are for.', ms: 4600 });
    } });
  }

  function lunch(): void {
    talk(party, party.yearly(LUNCHES), () => world.pass(state => state, () => party.finish('lunch', { hp: 18, energy: 14, fun: 14, friends: { ...party.friends(20), imran: 35 } })), { Imran: IMRAN, 'Imran’s mother': COOK });
  }

  // --- Envelopes ---

  const handed = new Set<string>();
  const envelopes = (): boolean => today && party.hour >= 9 && party.hour < 19 && !party.did('envelopes') && party.has('envelopes') && !party.busy;
  const hand = (id: string, says: string, name: string, at: Point): void => {
    handed.add(id);
    world.audio.cue('coin', { volume: 0.08 });
    world.shout(says, { x: at.x, y: at.y - 24 }, name, 3600);
  };
  let zara: Standing | undefined;
  const nextChild = () => CHILDREN.find(({ name }) => !handed.has(name));
  const lineUp: Point = { get x() { return (nextChild() ?? CHILDREN[0]).at.x; }, get y() { return (nextChild() ?? CHILDREN[0]).at.y + 14; } };
  if (today) for (const { at, name, says } of CHILDREN) party.first({ id: 'festival-eid-' + name, at: { x: at.x, y: at.y + 4 }, radius: 20, prompt: () => envelopes() && !handed.has(name) ? `Give ${name} an envelope` : null, use: () => hand(name, says, name, at) });
  const moustache = today ? party.put('moustache', CHILDREN[0].at, { depth: CHILDREN[0].at.y + 2, shadow: false }).setVisible(false) : null;
  if (today) zara = party.guests.find(({ who, x }) => who === 'girl' && x === CHILDREN[0].at.x);
  if (today) party.first({ id: 'festival-eid-fifth', at: { x: CHILDREN[0].at.x, y: CHILDREN[0].at.y + 5 }, radius: 22, speaker: 'A new gentleman', prompt: () => envelopes() && handed.size === CHILDREN.length ? 'One is left. A small gentleman with a moustache has come' : null, use: gentleman });

  function gentleman(): void {
    const options = [{ id: 'sir', label: '“Eid greetings, sir. Have we met?”', icon: 'fest-envelope' as const }, { id: 'zara', label: '“That is a very good moustache, Zara”', icon: 'eye' as const }];
    world.menu({ title: '"Good day. I am Mr Zar. I am forty. I have not had an envelope."', options }, id => {
      party.finish('envelopes', { fun: 12, xp: { charm: 20 }, friends: { imran: 20 } }, { says: id === 'sir' ? '"We have not met. I have an office." She got the last one. An office is expensive.' : '"It is my real one." She got the last one. She has earned it by hard work.', ms: 5600 });
    }, { cancel: null });
  }

  return {
    moments: [
      { id: 'list', when: [-1, -1], hours: [18, 23], title: 'Night market with Imran', icon: 'fest-moon', at: WAITING, radius: 34, speaker: 'Imran', prompt: 'Help Imran with his mother’s list', start: market },
      { id: 'noodles', when: [0, 0], hours: [8, 13], title: 'Stir the sweet noodles', icon: 'fest-noodles', needs: 'noodles', at: { x: POT.x + 6, y: POT.y + 12 }, radius: 28, speaker: 'Imran’s mother', prompt: 'Stir the sweet noodles', start: stir },
      { id: 'hugs', when: [0, 0], hours: [9, 19], title: 'Eid greetings, with hugs', icon: 'heart', at: { x: IMRAN.x + 24, y: IMRAN.y + 12 }, prompt: 'Hug everybody', start: hugs },
      { id: 'envelopes', when: [0, 0], hours: [9, 19], title: 'Envelopes for the children', icon: 'fest-envelope', needs: 'envelopes', at: lineUp, detail: () => `Next: ${nextChild()?.name ?? 'a small gentleman'}`, },
      { id: 'lunch', when: [0, 0], hours: [12, 19], title: 'Lunch on the long cloth', icon: 'plate', at: { x: CLOTH.x, y: CLOTH.y + 20 }, radius: 36, speaker: 'Imran’s mother', prompt: 'Sit down where there is a gap', start: lunch },
    ],
    note: () => party.recall(NOTES, ['hugs', 'envelopes', 'lunch'], 'I came late to Eid and left full. Imran’s mother says that this is the right way round.'),
    update() {
      const here = (today && party.hour >= 9 && party.hour < 20) || (since === -1 && party.hour >= 17.5 && party.hour < 23.3);
      if (here) party.gather(['imran', 'kavya', 'rohit'], today ? [IMRAN, { x: CLOTH.x + 74, y: CLOTH.y }, { x: CLOTH.x - 78, y: CLOTH.y + 4 }] : [WAITING], 0);
      else party.dismiss();
      moustache?.setVisible(envelopes() && handed.size === CHILDREN.length && !!zara?.figure.body.visible).setPosition(zara?.figure.body.x ?? 0, (zara?.figure.body.y ?? 0) - 9);
    },
  };
};
