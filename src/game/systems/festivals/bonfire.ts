import { place } from '../../art/gali/plan.ts';
import { fireside } from '../../comfort.ts';
import { postAt } from '../gali/routine.ts';
import type { Point } from '../world.ts';
import { Dance } from './dance.ts';
import type { Guest, Moment, Party, Planner } from './party.ts';
import { ember } from './sparks.ts';
import { talk, type Line } from './talk.ts';
import { Throws } from './throws.ts';

/** On the bald patch of the cricket ground, which is bald because of this. */
const FIRE: Point = { x: 600, y: 1352 };
const HOURS = [19, 22.5] as const;
/** How far a word of goodbye carries. */
const NEARBY = 110;

const HARBANS: Point = { x: 660, y: 1354 };
/** Just outside the circle, with the drum on his belly. */
const DRUMMER: Point = { x: 678, y: 1376 };

const OWNERS = { harbans: 'Harbans', baldev: 'Baldev', ashok: 'Ashok' } as const;
interface Plank { id: string; frame: string; at: Point; title: string; name: string; owner: keyof typeof OWNERS; says: string }
/** What the lane is willing to burn this year. */
const WOOD: readonly Plank[] = [
  { id: 'chair', frame: 'wood-chair', at: place({ x: 566, y: 366 }), title: 'Firewood: an old chair', name: 'the three-legged chair', owner: 'harbans', says: 'It has thrown me off four times. Tell it that I said goodbye.' },
  { id: 'door', frame: 'wood-door', at: place({ x: 748, y: 530 }), title: 'Firewood: a spare door', name: 'the door without a house', owner: 'baldev', says: 'Nobody has ever come to ask for it. A door like that has had its chance.' },
  { id: 'crate', frame: 'wood-crate', at: place({ x: 300, y: 158 }), title: 'Firewood: a mango crate', name: 'the mango crate', owner: 'ashok', says: 'My brother says that it is his crate. So burn it well.' },
];

const CIRCLE: readonly Guest[] = [
  { who: 'sardar', x: 540, y: 1352, act: 'laugh' }, { who: 'sareeGreen', x: 552, y: 1372, act: 'stand' }, { who: 'patkaBoy', x: 574, y: 1384, act: 'laugh' },
  { who: 'harbans', ...HARBANS, act: 'stand' }, { who: 'salwarPink', x: 640, y: 1392, act: 'laugh' }, { who: 'girl', x: 562, y: 1334, act: 'laugh' },
];

const STORIES: ReadonlyArray<readonly Line[]> = [
  [['Harbans', 'My first winter in this city I slept in the bus. Not on a journey. In the depot.'], ['Harbans', 'There was a fire like this one. Seven drivers, one blanket. Everybody put in a piece of wood, and nobody asked where you were from.'],
    'What happened to the others?', ['Harbans', 'One of them married my sister. One of them owes me fifty rupees. The rest are in that fire, every year. Sit nearer. You are blue.']],
  [['Harbans', 'You sat there last year. The same place.'], 'It was the warmest one.', ['Harbans', 'It was my place. For thirty-one years.'], ['Harbans', 'No. Stay. I like this side. From here I can see who is cold.']],
];

const NOTES = ['It was four degrees. My face was at sixty and my back was in the mountains. Best evening of the winter.', 'I danced the wrong step again, on purpose. Everybody followed me. This is how a tradition starts, says Harbans.', 'We burned a chair this year that I had only just begun to like.'];

/** Whoever is at home says goodbye to it himself. The others have left a note. */
function goodbye({ world }: Party, { owner, at, says }: Plank): void {
  const post = postAt(owner, world.state.day, world.state.minuteOfDay);
  const home = post && place(post);
  if (home && Math.hypot(home.x - at.x, home.y - at.y) < NEARBY) return world.shout(says, { x: home.x, y: home.y - 26 }, OWNERS[owner], 4600);
  world.speak(`There is a note on it, from ${OWNERS[owner]}: “${says}”`, 5200);
}

function carryWood(party: Party, plank: Plank, gone: () => void): void {
  const { world } = party;
  party.hands.start({
    work: { verb: 'balance', seconds: 5 }, done: () => {
      gone();
      party.finish('wood-' + plank.id, { fun: 4 }, { respect: 3 });
      goodbye(party, plank);
      world.toast('Onto the pile', { text: `${plank.name[0].toUpperCase()}${plank.name.slice(1)} goes to the cricket ground on somebody’s shoulder.`, icon: 'fest-wood', tone: 'good' });
    },
  });
}

export const bonfire: Planner = party => {
  const { world, since, today } = party;
  const throws = new Throws(world.scene);
  const gathered = (): number => WOOD.filter(({ id }) => party.did('wood-' + id)).length;
  const fire = today ? party.put('bonfire', { x: FIRE.x, y: FIRE.y + 2 }, { shadow: false, depth: FIRE.y + 1 }).setVisible(false) : null;
  const pile = since <= 0 ? party.put('woodpile', FIRE, { frame: gathered(), solid: 46 }) : party.put('burnt', FIRE, { flat: true }).setScale(3);
  const glows = today ? [party.light(FIRE.x, FIRE.y - 14, 2.1, { tint: 0xff9a3a, strength: 0.6, burning: false }), party.light(FIRE.x, FIRE.y, 4.4, { tint: 0xff6a22, strength: 0.24, burning: false })] : [];
  if (today) party.invite(CIRCLE.map(guest => ({ ...guest, hours: HOURS })));
  if (today) party.invite([{ who: 'sardarElder', ...DRUMMER, act: 'stand', hours: HOURS, name: 'The drummer', says: ['My hands are asleep until the third song. Then I am asleep, and my hands are not.', 'Winter is afraid of three things: fire, peanuts and my cousin’s singing.'] }]);
  const drummer = today ? party.guests.at(-1) : undefined;
  const dhol = today ? party.put('dhol', { x: DRUMMER.x, y: DRUMMER.y - 5 }, { shadow: false, depth: DRUMMER.y + 0.2 }) : null;
  if (since < 0) party.invite([{ who: 'patkaBoy', x: FIRE.x + 40, y: FIRE.y + 6, act: 'stand', hours: [10, 19], name: 'The guard of the wood', says: ['I am guarding it. From who? From everybody. Have you brought any?', 'Last year somebody put in a cupboard, and his mother was still using it.'] }]);
  let clock = 0;

  function plankMoment(plank: Plank): Moment {
    const image = since < 0 && !party.did('wood-' + plank.id) ? party.put(plank.frame, plank.at) : null;
    return {
      id: 'wood-' + plank.id, when: [-3, -1], hours: [8, 21], title: plank.title, icon: 'fest-wood', at: { x: plank.at.x, y: plank.at.y + 6 }, prompt: `Carry off ${plank.name}`,
      start: () => carryWood(party, plank, () => {
        image?.setVisible(false);
        pile.setFrame(`woodpile:${gathered() + 1}`);
      }),
    };
  }

  function feed(): void {
    let hits = 0;
    world.speak('One handful for the fire, and one for me. That is the whole ceremony.', 3000);
    const crackle = (): void => {
      party.show.glow(...Array.from({ length: 34 }, () => ember(FIRE.x, FIRE.y - 16, 1.5)));
      world.audio.cue('crunch', { volume: 0.12, rate: 1.2 });
    };
    party.hands.start({
      work: { verb: 'catch', times: 6 },
      along: (_, { beat }) => {
        if (beat === 'none') return;
        const from = { x: world.player.x, y: world.player.y - 14 };
        const good = beat === 'good';
        const to = good ? { x: FIRE.x + (hits++ % 3 - 1) * 9, y: FIRE.y - 14 } : { x: 648, y: 1360 };
        throws.send('peanut:0', from, to, good ? crackle : () => world.shout('That was my ear.', { x: 648, y: 1346 }, 'Somebody’s cousin', 1800));
      },
      done: () => {
        party.cheer();
        party.finish('peanuts', { hp: 4, fun: 14, friends: party.friends(15) }, { says: 'The fire says thank you. It says it in peanuts.' });
      },
    });
  }

  function dance(): void {
    const circle = party.guests.filter(guest => guest !== drummer);
    party.play(new Dance(party, circle, drummer, clean => {
      party.cheer();
      party.finish('dance', { fun: 20, energy: -6, mood: 'happy', xp: { fitness: 15, charm: 15 }, friends: party.friends(25) }, { says: clean ? '"Who taught you that?" You did. Eight seconds ago.' : 'I have invented three new steps, and they are already traditional.' });
    }));
  }

  function warm(): void {
    talk(party, party.yearly(STORIES), () => {
      world.apply(fireside);
      party.finish('warm', { hp: 5, energy: 6, friends: party.friends(15) }, { respect: 4 });
    }, HARBANS);
  }

  const front = { x: 600, y: 1374 };
  return {
    moments: [
      ...WOOD.map(plankMoment),
      { id: 'peanuts', when: [0, 0], hours: HOURS, title: 'Peanuts for the bonfire', icon: 'fest-peanuts', needs: 'peanuts', at: front, radius: 34, prompt: 'Throw peanuts into the fire', start: feed },
      { id: 'dance', when: [0, 0], hours: HOURS, after: 'peanuts', title: 'Dance round the bonfire', icon: 'fest-drum', at: { x: 622, y: 1376 }, radius: 40, prompt: 'Dance to the drum', start: dance },
      { id: 'warm', when: [0, 0], hours: HOURS, after: 'dance', title: 'Get warm by the fire', icon: 'fest-fire', at: { x: 644, y: 1362 }, radius: 40, speaker: 'Harbans', prompt: 'Sit down next to Harbans', start: warm },
    ],
    note: () => party.recall(NOTES, ['dance'], 'I did not dance. I held everybody’s peanuts, which is also a position of trust.'),
    update(dt) {
      clock += dt;
      throws.update(dt);
      const burning = today && party.hour >= HOURS[0] - 0.4 && party.hour < 23.5;
      if (!fire) return;
      if (fire.visible !== burning) {
        fire.setVisible(burning);
        for (const glow of glows) glow.burning = burning;
        party.relight();
      }
      dhol?.setVisible(!!drummer?.figure.body.visible).setY(DRUMMER.y - 5 - (drummer?.jump ? 2 : 0));
      party.bed('bonfire', burning ? 0.16 : 0, FIRE);
      if (!burning) return party.dismiss();
      fire.setFrame(`bonfire:${Math.floor(clock * 9) % 8}`);
      glows[0].image.setScale(2.1 + Math.sin(clock * 8) * 0.08);
      if (Math.random() < dt * 9) party.show.glow(ember(FIRE.x, FIRE.y - 24, 0.9));
      party.gather(['rohit', 'priya', 'imran'], [{ x: 530, y: 1368 }, { x: 664, y: 1392 }, { x: 606, y: 1392 }], 3);
    },
  };
};
