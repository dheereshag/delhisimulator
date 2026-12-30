import { place } from '../../art/gali/plan.ts';
import { STAGES } from '../../places.ts';
import type { Outcome } from '../../life/kites.ts';
import { unlock } from '../../life/rooftop.ts';
import { kiteTournament } from '../terrace.ts';
import { DEPTH_CEILING } from '../depth.ts';
import type { Planner } from './party.ts';
import { puff } from './sparks.ts';
import { talk, type Line } from './talk.ts';

const POLE = place({ x: 550, y: 402 });
/** How far up the pole the cloth can go. */
const CLIMB = 62;
const [ROOF_LEFT, ROOF_TOP] = STAGES.terrace.rect;
const ROOF = { x: ROOF_LEFT + 436, y: ROOF_TOP + 208 } as const;
/** Neha, who has come up for the last of the light. */
const BESIDE = { x: ROOF.x + 26, y: ROOF.y + 6 } as const;
const EVENING = [17.5, 21.5] as const;
const PETALS = [0xf58a1f, 0xfff3d6, 0x3fae5a];

interface Taker { name: string; where: string; at: { x: number; y: number }; says: string }
const TAKERS: readonly Taker[] = [
  { name: 'Ramphal', where: 'by the buffalo', at: place({ x: 82, y: 172 }), says: 'One for me, one for the buffalo. She was born here too.' },
  { name: 'Shabnam', where: 'phone shop', at: place({ x: 475, y: 366 }), says: 'Today every phone that comes in here has a small flag on it. I am not going to repair that.' },
  { name: 'Leela', where: 'by the stairs', at: place({ x: 652, y: 366 }), says: 'I am on the night shift. Then I shall take two, one for whoever is awake.' },
  { name: 'Baldev', where: 'paper and iron', at: place({ x: 780, y: 540 }), says: 'I weigh everything. This is forty grams. It feels like more.' },
];

const DUSK: ReadonlyArray<readonly Line[]> = [
  ['The sky is full of string. If you pulled one end, the whole city would come along.', ['Neha', 'Pinky has lost nine kites. She is keeping a list of who has them. For next year.'], 'Somewhere under all these roofs somebody is going home with my kite, and he is happy. I would be.'],
  ['The same roof, and more people on it whom I know by name.', ['Neha', 'You said “our roof”. Just now. On the stairs.'], 'Did I? ...I did.'],
];
const NOTES = ['A flag that got stuck once and went on up. Everybody pretended to have something in their eye.', 'I tied the knot myself this year. It held. I looked up at it all day.', 'Every roof in the city, and I could point to mine.'];

export const flag: Planner = party => {
  const { world, since, today } = party;
  if (since >= -1 && since <= 0) party.put('pole', POLE, { solid: 6 });
  const hung = party.did('raise');
  const cloth = today ? party.put('flag', { x: POLE.x + 17, y: POLE.y - 24 - (hung ? CLIMB : 0) }, { shadow: false, depth: POLE.y + 1 }).setVisible(hung) : null;
  const strings = [466, 566, 676].map(x => party.put('bunting', place({ x, y: 330 }), { shadow: false, depth: DEPTH_CEILING + 1 }).setVisible(party.did('hang')));
  const furled = today && !hung ? party.put('furled', { x: POLE.x + 6, y: POLE.y - 3 }) : null;
  if (today) party.invite([
    { who: 'schoolgirl', x: place({ x: 566, y: 0 }).x, y: place({ x: 0, y: 390 }).y, act: 'still', hours: [7.5, 9] }, { who: 'schoolboy', x: place({ x: 580, y: 0 }).x, y: place({ x: 0, y: 392 }).y, act: 'still', hours: [7.5, 9] },
    { who: 'sareeCardigan', x: place({ x: 528, y: 0 }).x, y: place({ x: 0, y: 374 }).y, act: 'still', hours: [7.5, 11], name: 'The oldest aunt', says: ['I was six. We stood on a roof, and nobody slept. My father did not say anything. He only held my hand very hard.', 'Stand straight. Not for me. For the ones who could not stand here.'] },
  ]);
  let clock = 0;

  function hang(): void {
    party.hands.start({ work: { verb: 'turns', count: 12 }, along: progress => strings.forEach((image, i) => image.setVisible(progress > (i + 0.6) / 3)), done: () => party.finish('hang', { fun: 6 }, { respect: 4, says: '"A little higher on the left." It is always a little higher on the left.' }) });
  }

  function raise(): void {
    cloth?.setVisible(true);
    furled?.setVisible(false);
    world.speak('Hand over hand. Not fast. The whole lane is holding its breath.', 3200);
    party.hands.start({
      work: { verb: 'turns', count: 18 }, along: progress => cloth?.setY(POLE.y - 24 - CLIMB * progress),
      done: () => {
        party.show.scatter(...Array.from({ length: 90 }, (_, i) => ({ ...puff(POLE.x + 16, POLE.y - 86, PETALS[i % 3], 1.3), life: 2.6, gravity: 18 })));
        world.audio.cue('applause', { volume: 0.12 });
        party.finish('raise', { fun: 10, mood: 'happy' }, { respect: 6, says: 'It got stuck once, halfway. Then the wind took it, and nobody said anything for as long as a song lasts.', ms: 6000 });
      },
    });
  }

  // --- Sweets for the whole lane ---

  const tray = party.put('tray', place({ x: 600, y: 362 }), { shadow: false });
  const served = new Set<string>();
  const nextTaker = (): Taker => TAKERS.find(({ name }) => !served.has(name)) ?? TAKERS[0];
  const round = { get x() { return nextTaker().at.x; }, get y() { return nextTaker().at.y + 12; } };
  const serving = (): boolean => today && party.has('laddoos') && !party.did('sweets') && !party.busy && party.hour >= 8 && party.hour < 20;
  if (today) for (const { name, at, says } of TAKERS) party.first({
    id: 'festival-sweet-' + name, at, radius: 19, prompt: () => serving() && !served.has(name) ? `Offer ${name} a round sweet` : null,
    use: () => {
      served.add(name);
      world.audio.cue('pop', { volume: 0.08 });
      world.shout(says, { x: at.x, y: at.y - 28 }, name, 4200);
      if (served.size < TAKERS.length) return;
      party.finish('sweets', { hp: 4, fun: 10 }, { respect: 6 });
    },
  });

  /** Flown from here or from the tin trunk: the cup is the cup. */
  function flown({ won, cuts }: Outcome): void {
    if (won) party.treasure('spool');
    party.finish('kites', { fun: won ? 16 : 8, friends: { neha: 30 } }, { respect: won ? 5 : 2, says: won ? `${cuts} kites. Every roof in this street has shouted at me, and it was wonderful.` : '', ms: 5000 });
  }
  if (today) world.scene.events.on('terrace:cup', flown);

  function fly(): void {
    if (!world.state.life.terrace.open) world.apply(unlock);
    const no = kiteTournament(world, () => {});
    if (no) world.speak(no, 3200);
  }

  return {
    moments: [
      { id: 'hang', when: [-3, 0], hours: [8, 20], title: 'Paper flags for the lane', icon: 'fest-flag', needs: 'flags', at: place({ x: 566, y: 372 }), prompt: 'Hang up the paper flags', start: hang },
      { id: 'raise', when: [0, 0], hours: [7.5, 12], title: 'Raise the flag in the lane', icon: 'fest-flag', at: { x: POLE.x - 6, y: POLE.y - 2 }, prompt: 'Raise the flag', start: raise },
      { id: 'sweets', when: [0, 0], hours: [8, 20], title: 'Round sweets for the lane', detail: () => `Next: ${nextTaker().name}, ${nextTaker().where}`, icon: 'fest-box', needs: 'laddoos', at: round },
      { id: 'kites', when: [0, 0], hours: [11, 18.8], title: 'The kite cup, on the roof', icon: 'kite', at: ROOF, radius: 40, dry: true, prompt: 'Fly in the Independence Day cup', start: fly },
      { id: 'dusk', when: [0, 0], hours: [18, 21.5], title: 'The last kites, on the roof', icon: 'sunset', at: { x: ROOF.x + 4, y: ROOF.y }, radius: 40, prompt: 'Watch the last kites come down', start: () => talk(party, party.yearly(DUSK), () => party.finish('dusk', { fun: 10, friends: { neha: 20 } }), { Neha: BESIDE }) },
    ],
    note: () => party.recall(NOTES, ['raise'], 'I missed the flag going up. It was up there all day, so I looked at it later, for longer.'),
    update(dt) {
      clock += dt;
      if (today && party.hour >= EVENING[0] && party.hour < EVENING[1]) party.gather(['neha'], [BESIDE], 0);
      else party.dismiss();
      tray.setVisible(serving());
      if (cloth?.visible) cloth.setFrame(`flag:${Math.floor(clock * 6) % 4}`);
    },
    destroy: () => world.scene.events.off('terrace:cup', flown),
  };
};
