import { floorSprite, patternOf } from '../../art/festivals/floor.ts';
import { place } from '../../art/gali/plan.ts';
import type { IconId } from '../../art/icons.ts';
import { patchFestivals } from '../../life/festivals.ts';
import { registerSprite } from '../../textures.ts';
import type { MenuOption } from '../../types.ts';
import { DEPTH_CEILING } from '../depth.ts';
import type { Point } from '../world.ts';
import { Fireworks } from './fireworks.ts';
import { Lamps, Lighting } from './lamps.ts';
import type { Moment, Party, Planner } from './party.ts';
import { talk } from './talk.ts';

/** Beside the gate and not in it, or E would take him in to bed. */
const BESIDE = place({ x: 141, y: 166 });
const FLOOR = place({ x: 192, y: 167 });
const GROUND: Point = { x: 640, y: 1364 };
const MATES = [{ x: 560, y: 1356 }, { x: 588, y: 1366 }, { x: 694, y: 1366 }, { x: 722, y: 1356 }] as const;

// --- Sweets ---

const BOXES = { nuts: 'The one with everything', plain: 'The one without nuts', bitter: 'The one without sugar' } as const;
type BoxId = keyof typeof BOXES;
interface House { id: string; name: string; at: Point; wants: BoxId; hint: string; right: string; wrong: string }

/** Three boxes, three houses, and nobody says it straight. */
const HOUSES: readonly House[] = [
  { id: 'qadir', name: 'Qadir', at: place({ x: 204, y: 166 }), wants: 'plain', hint: 'The last time I ate a nut, I sewed one sleeve to the other and went to hospital.', right: 'No nuts? You listened. Nobody listens to a tailor, they only stand still for him.', wrong: 'Very kind. My wife will eat them, and I will watch from a distance.' },
  { id: 'kanta', name: 'Kanta', at: place({ x: 521, y: 366 }), wants: 'nuts', hint: 'If there is a box with cashews in it, I am not saying anything. I am only standing here.', right: 'Cashews. Sit. No, sit. Now you are eating half of them.', wrong: 'Healthy. In this house we celebrate with butter, but thank you.' },
  { id: 'harbans', name: 'Harbans', at: place({ x: 598, y: 400 }), wants: 'bitter', hint: 'My doctor has said one sweet a year. I have used up all of them until 2061.', right: 'Without sugar! Thirty years I drove a bus, and this is the first time that somebody has stopped for me.', wrong: 'I will only look at them. Looking is free, until 2061.' },
];

function giveBox(party: Party, house: House): void {
  const { world } = party;
  const options: MenuOption[] = (Object.keys(BOXES) as BoxId[]).map(id => ({ id, label: BOXES[id], icon: 'fest-box' as IconId }));
  world.menu({ title: `"${house.hint}"`, options }, id => {
    const right = id === house.wants;
    party.finish('box-' + house.id, { fun: 4 }, { respect: right ? 4 : 2, says: `"${right ? house.right : house.wrong}"`, ms: 5200 });
    world.audio.cue(right ? 'quest' : 'pop', { volume: 0.1 });
  }, { cancel: 'In a minute', from: { at: { x: house.at.x, y: house.at.y - 30 }, speaker: house.name } });
}

const boxes: readonly Moment[] = HOUSES.map((house): Moment => ({
  id: 'box-' + house.id, when: [0, 0], hours: [10, 21], title: `Sweets for ${house.name}`, icon: 'fest-box', needs: 'sweets', at: house.at, radius: 22, speaker: house.name,
  prompt: `Give ${house.name} a box of sweets`, start: party => giveBox(party, house),
}));

function boxComesBack(party: Party): void {
  const { world } = party;
  world.audio.cue('phone', { volume: 0.01 });
  party.finish('back', { hp: 6, fun: 10, groceries: 1 });
  world.speak(party.yearly([
    'I know this dent. I gave this box away this afternoon. It has been to six houses, and now it has come home to me. Everybody has added one sweet.',
    'The same box. Last year’s dent, and a new one. We are going to grow old together.',
  ]), 7000);
}

// --- The floor ---

function paintFloor(party: Party, show: () => void): void {
  const { world, occasion } = party;
  const pattern = patternOf(occasion.year);
  const save = (colors: string): void => world.apply(state => patchFestivals(state, { floor: { day: state.day, pattern, colors } }));
  world.play('rangoli', { pattern, year: occasion.year, save }, ({ finished }) => {
    if (!finished) return;
    party.finish('floor', { fun: 14, xp: { smarts: 10 } }, { respect: 4, says: party.yearly(['"Finished. Now nobody may use this lane until Tuesday." She means it.', '"Better than last year. Last year a goat walked through it, and that was an improvement."']) });
    show();
  });
}

function floorDrawer(party: Party): () => void {
  let shown = '';
  return () => {
    const { floor } = party.world.state.life.festivals;
    if (!floor || party.world.state.day - floor.day > 1 || shown === floor.colors) return;
    shown = floor.colors;
    const key = `festival-floor-${floor.pattern}-${floor.colors}`;
    registerSprite(party.world.scene, key, floorSprite(floor));
    party.images.push(party.world.scene.add.image(FLOOR.x, FLOOR.y, key).setDepth(1.8));
  };
}

// --- After dark ---

const FROM_HOME = [
  [['Mum', 'Hello? HELLO? He has picked up. Everybody, he has picked up.'], ['Mum', 'We have put a lamp in your window. Yes, I know that you are not in it. That is what the lamp is for.'],
    'I lit twenty-one of them, Mum. In a row.', ['Mum', 'Twenty-one.'], ['Mum', 'Your father has gone out to look at the stars. In the kitchen. With his handkerchief.'], 'Tell him that I can hear the same rockets.'],
  [['Mum', 'You are late. I have been holding the telephone since six.'], 'It is ten past six, Mum.', ['Mum', 'Yes. Ten minutes. Do you know what a telephone weighs?'],
    ['Mum', 'The lamp is in your window again. The neighbours asked who lives in that room. I said: he does.'], 'Next year I am coming to blow it out myself.', ['Mum', 'You will not blow it out. You will sit next to it.']],
] as const;

function lightLamps(party: Party, lamps: Lamps): void {
  party.world.speak(party.yearly(['Kanta gives me the taper. “One flame for the whole lane. Do not run with it.”', 'Kanta gives me the taper. “This year without the running.”']), 3600);
  party.play(new Lighting(party, lamps, () => {
    party.world.audio.cue('bell', { volume: 0.14 });
    party.finish('lamps', { fun: 16, mood: 'happy' }, { respect: 6, says: 'Every step has a lamp on it. The lane looks like the sky would, if we could see it.', ms: 5600 });
  }));
}

function comfort(party: Party): void {
  const { world, show } = party;
  let bangs = 0;
  world.speak('She is flat against the wall. She is trying to be the wall.', 3000);
  party.hands.start({
    work: { verb: 'hold', seconds: 9 },
    along: progress => {
      if (progress < (bangs + 1) * 0.24) return;
      bangs++;
      show.open('peony', { x: world.player.x + 60 * (bangs % 2 ? 1 : -1), y: world.player.y - 120 }, 0xffc85a, { scale: 0.45 });
      world.speak(['That was only the sky. It does this once a year.', 'I know. I do not like it either.', 'There. That one was far away.', 'You are the bravest wall in this lane.'][bangs - 1], 2300);
    },
    done: () => party.finish('dog', { fun: 8, stats: { petted: 1 } }, { says: 'She has put her chin on my foot. I am going to be standing here for a while.', ms: 4600 }),
  });
}

function fireworks(party: Party): void {
  const { world } = party;
  world.speak(party.came.size ? '"Light it and RUN!" "Do not run!" "Light it and walk FAST!"' : 'Light it, step back, look up. In that order.', 3200);
  party.play(new Fireworks(party, together => {
    party.cheer();
    party.finish('rockets', { fun: 24, mood: 'happy', stats: { fireworks: 9 }, friends: party.friends(30) }, {
      says: together > 2 ? 'Nobody says anything for a moment. Then everybody does.' : 'One after the other, like a queue at the bank. A very beautiful bank.', ms: 4600,
    });
  }));
}

const NOTES = [
  'My first Diwali in Delhi. Twenty-one lamps, one box of sweets that came back, and a dog on my foot.',
  'The second one. I knew where the lamps were kept. Nobody had to tell me, and somebody asked me.',
  'Every year I say that I will take a better photograph. Every year somebody waves.',
] as const;

export const diwali: Planner = party => {
  const { world, since, today } = party;
  const drawFloor = floorDrawer(party);
  drawFloor();
  const lamps = today ? new Lamps(party, party.did('lamps')) : null;
  const string = party.put('string', place({ x: 118, y: 120 }), { depth: DEPTH_CEILING + 1, shadow: false }).setVisible(false);
  const halos = [[97, 0xffb04a], [118, 0xff70a0], [139, 0x7ab8ff]].map(([x, tint]) => party.light(place({ x, y: 0 }).x, place({ x: 0, y: 114 }).y, 0.42, { tint, strength: 0.75, burning: false }));
  const litter = since === 1 && !party.did('sweep') ? [[214, 170], [246, 164], [280, 172]].map(([x, y]) => party.put('burnt', place({ x, y }), { flat: true })) : [];
  if (since >= -2) for (const x of [192, 516]) party.put('marigolds', place({ x, y: x < 400 ? 122 : 318 }), { depth: DEPTH_CEILING + 1, shadow: false });
  if (today) party.invite([
    { who: 'girl', x: 560, y: 1376, act: 'laugh', hours: [19.5, 22.5] }, { who: 'boy', x: 576, y: 1380, act: 'laugh', hours: [19.5, 22.5] }, { who: 'sareeRed', x: 662, y: 1382, act: 'stand', hours: [19.5, 22.5] },
    { who: 'uncle', x: 612, y: 1380, act: 'stand', hours: [19.5, 22.5], name: 'A man with a bucket', says: ['I am the fire brigade. This is the fire brigade’s bucket.', 'In 1994 one of them went into my trousers. I am not going to say which one.'] },
    { who: 'patkaBoy', x: 736, y: 1378, act: 'laugh', hours: [19.5, 22.5] },
  ]);
  const crate = today ? party.put('crate', { x: GROUND.x + 30, y: GROUND.y + 6 }) : null;
  const box = today ? party.put('sweet-box', { x: BESIDE.x, y: BESIDE.y - 10 }, { shadow: false }) : null;
  const boxIsBack = (): boolean => party.hour >= 18 && !party.did('back') && boxes.every(({ id }) => party.did(id));
  let clock = 0;

  function switchOn(): void {
    string.setVisible(true);
    for (const halo of halos) halo.burning = true;
    party.relight();
  }

  function hangLights(): void {
    party.hands.start({
      work: { verb: 'catch', times: 4 },
      along: progress => string.setVisible(true).setFrame(`string:${progress > 0.7 ? 1 : 0}`),
      done: how => {
        switchOn();
        world.audio.cue('quest', { volume: 0.1 });
        party.finish('lights', { fun: 10 }, { respect: 3, says: how === 'spoilt' ? 'Thirty-eight of the forty are on. The other two are having their own Diwali.' : 'It was bulb number twenty-three. It is always number twenty-three.' });
      },
    });
  }

  function sweep(): void {
    party.hands.start({ work: { verb: 'turns', count: 14 }, along: progress => litter.forEach((image, i) => image.setAlpha(progress > (i + 1) / 3 ? 0 : 1)), done: () => party.finish('sweep', { fun: 5 }, { respect: 4, says: 'The air is the colour of old tea this morning. At least the ground is clean.' }) });
  }

  const moments: readonly Moment[] = [
    { id: 'lights', when: [-3, 0], hours: [8, 23], title: 'Hang lights over your gate', icon: 'festival-lamp', needs: 'string', at: BESIDE, prompt: 'Hang the lights: find the dead bulb', start: hangLights },
    { id: 'floor', when: [0, 0], hours: [8, 18], title: 'Paint the lane with Lovely', icon: 'fest-floor', at: { x: FLOOR.x + 26, y: FLOOR.y }, radius: 28, speaker: 'Lovely', prompt: 'Paint a pattern on the ground with Lovely', start: () => paintFloor(party, drawFloor) },
    ...boxes,
    { id: 'lamps', when: [0, 0], hours: [17.5, 21], title: 'Light the lamps in the lane', icon: 'festival-lamp', at: { x: BESIDE.x + 22, y: BESIDE.y + 6 }, prompt: 'Take a flame, and light the lamps', start: () => lightLamps(party, lamps!) },
    { id: 'back', when: [0, 0], hours: [18, 24], after: 'box-kanta', ready: boxIsBack, title: 'A box at your gate', icon: 'fest-box', at: BESIDE, prompt: 'Open the box on your step', start: boxComesBack },
    { id: 'call', when: [0, 0], hours: [18, 23], title: 'Ring home', icon: 'soc-phone', at: place({ x: 284, y: 168 }), radius: 22, prompt: 'Ring home', start: () => talk(party, party.yearly(FROM_HOME), () => party.finish('call', { fun: 10, friends: { mom: 40, guddi: 15 } })) },
    { id: 'rockets', when: [0, 0], hours: [20, 22], title: 'Fireworks, cricket ground', icon: 'fest-rocket', needs: 'crackers', at: GROUND, radius: 44, prompt: 'Open the box of green crackers', start: () => fireworks(party) },
    { id: 'dog', when: [0, 0], hours: [20, 23.5], title: 'The dog is frightened', icon: 'fest-dog', at: place({ x: 100, y: 172 }), radius: 26, prompt: 'Sit with the dog until it is quieter', start: comfort },
    { id: 'sweep', when: [1, 1], hours: [6, 13], title: 'Sweep up after Diwali', icon: 'fest-broom', at: place({ x: 246, y: 168 }), radius: 30, prompt: 'Sweep up the burnt paper', start: sweep },
  ];
  if (party.did('lights')) switchOn();

  return {
    moments,
    note: () => party.recall(NOTES, ['lamps', 'back', 'dog'], 'I was late for half of Diwali, and nobody minded. They had kept the other half burning.'),
    update(dt) {
      clock += dt;
      if (halos[0].burning) string.setFrame(`string:${1 + Math.floor(clock * 1.6) % 2}`);
      box?.setVisible(boxIsBack());
      crate?.setVisible(party.hour >= 19.4 && party.hour < 22.5);
      if (!party.act) lamps?.update(dt);
      if (today && party.hour >= 19.4 && party.hour < 22.5) party.gather(['rohit', 'priya', 'neha', 'imran'], MATES, 2);
      else party.dismiss();
    },
  };
};
