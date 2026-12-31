import { PROPS_ATLAS } from '../../art/encounters.ts';
import { pieces } from '../../art/landmarks/index.ts';
import { DEPTH_GLOW } from '../depth.ts';
import { hop, stayBeside } from './moves.ts';
import type { Scenes } from './scene.ts';
import { warm } from './scene.ts';
import type { Stage } from './stage.ts';

/** How far above the footpath the two sides of the market road are. */
const NEAR_LANE = -34;

// --- The wedding procession ---

/** An aunt calls the steps. Forty people are watching, and eleven drivers. */
function dance(stage: Stage): void {
  const { world: { player, audio } } = stage;
  let steps = 0;
  stage.work({
    work: { verb: 'calls', count: 8 },
    along: (progress, { slips }) => {
      const now = Math.round(progress * 8) + slips;
      if (now === steps) return;
      steps = now;
      hop(stage, 5);
      player.setFrame(steps % 2 ? 6 : 9);
      audio.cue('dhol', { volume: 0.12 });
    },
    done: how => {
      player.setFrame(0);
      stage.end(how === 'spoilt' ? 'tried' : 'danced');
    },
  });
}

/** Three hundred metres an hour, with rests. */
function moveOn(stage: Stage): void {
  for (const actor of Object.values(stage.people)) actor.walk({ x: actor.x + 420, y: actor.y }, 24);
}

const lamps = ({ people: { lampA, lampB, drumA, drumB } }: Stage): void => {
  for (const bearer of [lampA, lampB]) bearer.hold(PROPS_ATLAS, 'lamp-pole:0', 6, -4);
  for (const drummer of [drumA, drumB]) drummer.hold(PROPS_ATLAS, 'drum:0', 0, -4);
};

function lightProcession(stage: Stage): void {
  const { scene } = stage.world;
  stage.closeLane();
  lamps(stage);
  stage.loop('dhol', 1.9, 0.14);
  for (const key of ['lampA', 'lampB'] as const) {
    const halo = stage.things[key + 'Glow'] = scene.add.image(0, 0, 'glow').setBlendMode('ADD').setTint(0xffc070).setScale(0.9).setAlpha(0.45).setDepth(DEPTH_GLOW);
    stage.every(() => {
      const { x, y } = stage.people[key];
      halo.setPosition(x + 6, y - 32);
    });
  }
}

// --- The leaking tanker ---

/** It drips along at walking pace, and everybody with a bucket walks behind it. */
function rollTanker(stage: Stage): void {
  const { at, people } = stage;
  stage.closeLane();
  const y = at.y + NEAR_LANE;
  const tanker = stage.large('tanker', pieces.tanker, { x: at.x - 60, y });
  const leak = stage.put('leak', { art: 'leak', x: 0, y: 0 });
  stage.cordon(() => tanker, -100, 62);
  let age = 0;
  stage.every(dt => {
    age += dt;
    if (tanker.x < at.x + 260) tanker.x += (stage.ended ? 30 : 15) * dt;
    leak.setPosition(Math.round(tanker.x) - 45, y + 1).setDepth(y + 2).setFrame(`leak:${Math.floor(age * 9) % 3}`);
  });
  for (const [i, person] of Object.values(people).entries()) person.follow({ get x() { return tanker.x - 62 - i * 15; }, get y() { return y + 6 + i % 2 * 6; } }, 4, 40);
}

function catchWater(stage: Stage): void {
  const { world: { scene, player }, things: { leak } } = stage;
  const bucket = stage.put('bucket', { art: 'bucket', x: 0, y: 0 });
  stage.busy = true;
  stage.focus = leak;
  stayBeside(stage, () => ({ x: leak.x - 3, y: leak.y + 5 }), { near: 0, far: 15, seconds: 5, title: 'Keep the bucket under the leak', hint: 'It is moving. So are you' }, (_, progress) => {
    bucket.setPosition(Math.round(player.x) + 7, Math.round(player.y) + 1).setDepth(player.y + 1).setFrame(`bucket:${Number(progress > 0.4)}`);
  }, () => {
    stage.world.audio.cue('splash');
    scene.tweens.add({ targets: bucket, alpha: 0, delay: 4000, duration: 600 });
    stage.end('filled');
  });
}

// --- The bus in the fog ---

/** He walks faster than it crawls, so he has to stop and wait for it. */
const BUS = { pace: 30, behind: 78, sees: 135 } as const;

function parkBus(stage: Stage): void {
  const { world: { scene }, at } = stage;
  stage.closeLane();
  const y = at.y + NEAR_LANE + 6;
  stage.vehicle('bus', 'bus-0', { x: at.x - 62, y }, 0);
  stage.cordon(() => stage.things.bus, -60, 50);
  for (const [i, side] of [-6, 6].entries()) stage.things['beam' + i] = scene.add.image(at.x - 62 + 52, y + side, 'beam').setOrigin(0, 0.5).setBlendMode('ADD').setAlpha(0.4).setDepth(DEPTH_GLOW);
}

/** He walks in front with a torch, and forty-one people come after him at walking pace. */
function leadBus(stage: Stage): void {
  const { world: { player, audio }, things, at } = stage;
  const goal = { x: at.x + 230, y: at.y - 12 };
  stage.busy = true;
  stage.focus = things.bus;
  let honk = 0;
  stage.every(dt => {
    const wanted = Math.min(player.x - BUS.behind, goal.x - BUS.behind + 20);
    const step = Math.max(0, Math.min(BUS.pace * dt, wanted - things.bus.x));
    for (const part of ['bus', 'beam0', 'beam1']) things[part].x += step;
    const lost = player.x - things.bus.x > BUS.sees;
    if ((honk -= dt) < 0 && lost) {
      honk = 3;
      audio.playHonk(0.8, 0.07);
    }
    stage.task('Walk in front of the bus', lost ? 'He has lost you. Stop and wait' : 'Stay where his lights reach you', (things.bus.x - at.x + 62) / 212, goal);
    if (player.x < goal.x || lost) return false;
    stage.end('led');
    return true;
  });
}

// --- The hole ---

function shovel(stage: Stage): void {
  stage.work({
    work: { verb: 'turns', count: 14 },
    along: (_, { beat }) => { if (beat === 'good') stage.world.audio.cue('crunch', { volume: 0.07 }); },
    done: () => {
      stage.things.hole.setFrame('crater:1');
      stage.end('mended');
    },
  });
}

const doubled = ({ people }: Stage): void => { for (const id of Object.keys(people)) people[id].act = 'cheer'; };

const SIGNS = ['signA', 'signB', 'signC', 'signD'] as const;
const raiseSigns = (stage: Stage): void => SIGNS.forEach((id, i) => stage.people[id].hold(PROPS_ATLAS, `placard:${i}`, 0, -14));
const protesters = {
  signA: { look: 'sareeGreen', x: 0, y: 0, name: 'Mrs Pillai' }, signB: { look: 'uncle', x: -52, y: 3, name: 'Mr Rao', act: 'talk' },
  signC: { look: 'student', x: 52, y: 3, name: 'Asha' }, signD: { look: 'sardarElder', x: 104, y: 0, name: 'Mr Gill' },
} as const;

/** What happens on the tarmac, and on the narrow strip beside it. */
export const road: Scenes = {
  procession: {
    people: {
      aunt: { look: 'partyAunt', x: 10, y: -14, name: 'The groom’s aunt', act: 'dance' }, uncle: { look: 'partyUncle', x: 34, y: -30, name: 'An uncle', act: 'dance' },
      cousin: { look: 'partyGirl', x: 56, y: -16, name: 'A cousin', act: 'cheer' }, friend: { look: 'sardar', x: -10, y: -34, name: 'A friend', act: 'dance' },
      drumA: { look: 'bandsman', x: 84, y: -40, name: 'Band' }, drumB: { look: 'bandsman', x: 88, y: -18, name: 'Band' },
      lampA: { look: 'porter', x: -34, y: -56, name: 'Lamp bearer' }, lampB: { look: 'porter', x: 62, y: -58, name: 'Lamp bearer' },
      horse: { look: 'horse', x: -66, y: -34, name: 'Horse' }, groom: { look: 'groom', x: -40, y: -16, name: 'Groom', act: 'clap' },
    },
    begin: lightProcession,
    hail: ['aunt', 'You there, in the footpath clothes! Why are you not dancing?'],
    talk: ['aunt', 'Join the wedding procession'],
    asks: 'Nobody checks which side you are from. Everybody thinks you are from the other one. I call the steps, you do them.',
    endings: {
      dance: { label: 'Dance through it', icon: 'fest-drum', cost: { energy: -4 }, play: dance },
      carried: { label: 'Carry a lamp for a while', icon: 'lamp', minutes: 10, brings: warm(10, 8), says: [['groom', 'Thank you. Is it too late to walk into a different procession?'], ['', 'He was joking. His knees were not.']], then: moveOn },
      shouted: { label: 'Ask them to clear the road', icon: 'argue', brings: { fun: -1 }, says: [['uncle', 'Son, one day you will have a wedding. The road will remember this.']], then: moveOn },
      danced: { brings: { fun: 20, xp: { charm: 8, fitness: 6 } }, says: [['aunt', 'WHOSE SON IS THIS? Somebody marry him!'], ['groom', 'You’re coming to dinner. Tomorrow evening. That’s not a question.']], then: moveOn },
      tried: { brings: { fun: 12, xp: { charm: 5 } }, says: [['aunt', 'He dances like a man changing a light bulb.'], ['aunt', 'I love him. Bring him to the dinner tomorrow.']], then: moveOn },
    },
  },
  leak: {
    people: { woman: { look: 'sareeRed', x: -70, y: -14, name: 'Woman with a bucket' }, man: { look: 'porter', x: -90, y: -12, name: 'Man with a pot' }, boy: { look: 'boy', x: -110, y: -10, name: 'Boy with a mug' } },
    begin: rollTanker,
    hail: ['woman', 'It’s leaking! Quick, before somebody repairs it!'],
    talk: ['woman', 'Ask for a bucket'],
    asks: 'The driver knows. The driver says it is lighter this way. Take the spare one and walk with us.',
    endings: {
      fill: { label: 'Take a bucket', icon: 'gym-water', play: catchWater },
      told: { label: 'Show the driver how to close the valve', icon: 'spanner', brings: warm(6, 6), says: [['man', 'Ten minutes, he closes it. Now we say eight.'], ['woman', 'Fair is fair. The next lane is also waiting.']] },
      filled: { brings: { fun: 13, xp: { fitness: 8 } }, says: [['woman', 'Full! Take half for your plants.'], ['', 'I don’t have plants. I have a floor, and today it gets washed.']] },
    },
  },
  fogBus: {
    people: { driver: { look: 'busDriver', x: 4, y: -2, name: 'Bus driver', act: 'fret' }, passenger: { look: 'clerk', x: -22, y: 2, name: 'Passenger', act: 'talk' } },
    begin: parkBus,
    hail: ['driver', 'Is that a person? Stay there. You are the first thing I have seen since seven.'],
    talk: ['driver', 'Help the bus'],
    asks: 'I can see my own wipers. Will you walk in front with this torch as far as the next lamp post? Slowly.',
    endings: {
      lead: { label: 'Walk in front of the bus', icon: 'lamp', play: leadBus },
      waited: { label: 'Wait with them until it lifts', icon: 'tea', minutes: 15, brings: { energy: 5, fun: 7, xp: { charm: 5 } }, says: [['passenger', 'I have told my office I am in a cloud. They asked for proof.']] },
      led: { brings: { fun: 16, xp: { charm: 6, riding: 5 } }, says: [['driver', 'Forty-one people, and nobody spilled their tea.'], ['', 'For five minutes I was a lighthouse.']] },
    },
  },
  pothole: {
    people: { chair: { look: 'mason', x: 40, y: -2, name: 'Chairman of the hole', act: 'bend' }, aunt: { look: 'sareeCardigan', x: -36, y: 0, name: 'Treasurer', act: 'talk' }, uncle: { look: 'uncle', x: -54, y: 3, name: 'Adviser', act: 'talk' } },
    things: { hole: { art: 'crater', x: 0, y: -21, flat: true }, heap: { art: 'gravel', x: 66, y: -4, solid: true } },
    begin: stage => {
      stage.clearRoad(120);
      stage.cordon(() => stage.things.hole, -26, 26);
    },
    hail: ['aunt', 'This hole is four years old today. We have brought it gravel.'],
    talk: ['aunt', 'Ask about the hole'],
    asks: 'We wrote to three offices. They each sent us to the next one, and it is a circle. So today we do it ourselves.',
    endings: {
      shovel: { label: 'Take the shovel', icon: 'spanner', cost: { energy: -5 }, play: shovel },
      gave: { label: 'Give towards the cement', icon: 'cash', cost: { cash: -30 }, brings: warm(6, 6), says: [['aunt', 'Written down, with your name. The offices could not do that.']] },
      mended: { brings: warm(16, 8, { xp: { charm: 6, fitness: 10 } }), says: [['chair', 'Flat. Put your foot on it. FLAT.'], ['uncle', 'I advised from the beginning.'], ['', 'It’s the best road in Delhi. It’s one metre long.']], then: doubled },
    },
  },
  protest: {
    people: protesters, begin: raiseSigns,
    hail: ['signA', 'What do we want? A bump! When do we want it? Before school closes!'],
    talk: ['signA', 'Ask about the signs'],
    asks: 'Cars come through here like it is a runway. We want one speed bump. One. Will you stand with us?',
    endings: {
      joined: { label: 'Stand with them', icon: 'gig-support', minutes: 10, cost: { energy: -3 }, brings: warm(10, 8), says: [['signC', 'You shouted “what do we want” twice. We had already told you.'], ['signD', 'Eleven of us now. Yesterday there were four.']] },
      phoned: { label: 'Fill in the city’s form for them', icon: 'gig-page', minutes: 8, brings: { fun: 7, xp: { smarts: 10 } }, says: [['', 'Attach photograph of absence of speed bump. All right.'], ['signA', 'You found the form. We thought the form was a rumour.']] },
      honked: { label: 'Wish them luck', icon: 'walk', brings: { fun: 2 }, says: [['signB', 'Luck we have. What we need is concrete.']] },
    },
  },
  hump: {
    people: protesters, begin: raiseSigns,
    hail: ['signA', 'We got it. It is too tall.'],
    talk: ['signA', 'Ask about the speed bump'],
    asks: 'It arrived at night. My husband’s car cannot cross it. We are now protesting for a slightly shorter one.',
    endings: {
      joined: { label: 'Stand with them again', icon: 'gig-support', minutes: 10, cost: { energy: -3 }, brings: warm(12, 8), says: [['signD', 'Same signs. We only turned them round.'], ['signC', 'But nobody has been hit since Tuesday. Nobody at all.']] },
      crossed: { label: 'Watch the cars bow to it', icon: 'eye', brings: { fun: 10 }, says: [['signB', 'Look. Even the big black one bows to it.']] },
    },
  },
};
