import { flock, stayBeside } from './moves.ts';
import type { Scenes } from './scene.ts';
import { warm } from './scene.ts';
import type { Stage } from './stage.ts';

/** He walks backwards with great dignity, and only while it is not looking. */
function backAway(stage: Stage): void {
  const { world: { player }, people: { monkey } } = stage;
  const from = { x: player.x, y: player.y };
  const way = player.x < monkey.x ? -1 : 1;
  stage.work({
    work: { verb: 'creep', seconds: 5 }, from, to: { x: from.x + way * 74, y: Math.min(stage.at.y + 10, Math.max(from.y, stage.at.y - 6)) },
    done: how => stage.end(how === 'spoilt' ? 'grabbed' : 'calm'),
  });
}

function dropBag(stage: Stage): void {
  const { monkey } = stage.people;
  stage.put('bag', { art: 'sack', x: 26, y: 4 });
  monkey.walk(stage.place({ x: 20, y: 3 }), 80, () => {
    stage.things.bag.setVisible(false);
    monkey.walk(stage.place({ x: 220, y: -4 }), 90);
  });
}

/** Left, right, left: eleven drivers do exactly what one man with raised arms says. */
function directTraffic(stage: Stage): void {
  stage.world.audio.play('whistle');
  stage.work({
    work: { verb: 'calls', count: 6 },
    done: how => {
      stage.people.cow.act = 'stand';
      stage.end(how === 'spoilt' ? 'jammed' : 'directed');
    },
  });
}

const walkOff = (stage: Stage): void => stage.people.cow.walk({ x: stage.at.x + 60, y: 424 }, 20);

/** A frightened horse goes nowhere in particular, quickly. Company at the shoulder is what slows it down. */
function calmHorse(stage: Stage): void {
  const { people: { horse }, world, at } = stage;
  const [low, high] = [at.x - 170, at.x + 190];
  let [way, scared] = [1, 0];
  stage.busy = true;
  stage.focus = horse;
  stayBeside(stage, () => ({ x: horse.x, y: horse.y + 4 }), {
    near: 17, far: 52, seconds: 7, title: 'Walk beside the horse', hint: 'Catch up, but not from behind',
  }, (dt, progress, how) => {
    if (how === 'close' && scared <= 0) {
      scared = 1.1;
      way = world.player.x < horse.x ? 1 : -1;
      world.audio.cue('grunt', { rate: 1.6 });
    }
    scared -= dt;
    if (horse.x > high) way = -1;
    if (horse.x < low) way = 1;
    horse.walk({ x: horse.x + way * 30, y: 402 }, scared > 0 ? 96 : 42 - progress * 22);
  }, () => {
    horse.stay('stand');
    stage.end('calmed');
  });
}

function bringPigeonsHome(stage: Stage): void {
  stage.work({
    work: { verb: 'catch', times: 4 },
    done: how => {
      stage.world.audio.cue('wings');
      stage.progress = how === 'spoilt' ? 0.6 : 1;
      stage.end(how === 'spoilt' ? 'some' : 'home');
    },
  });
}

/** The snake has all day. The man with the bag does not. */
function holdSack(stage: Stage): void {
  const { snake, sack } = stage.things;
  const from = { x: snake.x, y: snake.y };
  stage.work({
    work: { verb: 'balance', seconds: 6 },
    along: (progress, { t }) => {
      snake.setPosition(Math.round(from.x + (sack.x - 6 - from.x) * progress), Math.round(from.y + (sack.y - from.y) * progress)).setFrame(`snake:${Math.floor(t * 4) % 2}`).setDepth(from.y + 10);
    },
    done: how => {
      if (how === 'spoilt') snake.setPosition(from.x, from.y);
      else snake.setVisible(false);
      stage.end(how === 'spoilt' ? 'dropped' : 'held');
    },
  }, () => snake.setPosition(from.x, from.y));
}

const release = (stage: Stage): void => {
  const snake = stage.put('snake', { art: 'snake', x: 18, y: 8 });
  stage.every(dt => {
    snake.setX(snake.x + 13 * dt).setFrame(`snake:${Math.floor(snake.x / 9) % 2}`);
    return snake.x > stage.at.x + 150;
  });
};

const catcher = { look: 'snakeCatcher', x: -24, y: 6, name: 'Snake catcher' } as const;

/** Nobody here is hurt, hit or fed anything they should not have. */
export const animals: Scenes = {
  monkey: {
    people: { monkey: { look: 'monkey', x: 0, y: 0, name: 'Monkey' } },
    hail: ['', 'That monkey is looking at my groceries. Not at me.'],
    talk: ['monkey', 'Deal with the monkey'],
    seen: true,
    asks: 'It holds out a hand. It has done this before, and you have not.',
    endings: {
      back: { label: 'Back away slowly', icon: 'walk', play: backAway },
      dropped: { label: 'Put the bag down and go', icon: 'groceries', cost: { groceries: -1 }, says: [['', 'It checked the date on the milk. It put the milk back.']], then: dropBag },
      stared: { label: 'Stare back', icon: 'eye', brings: { hp: -4, fun: 3 }, says: [['', 'I read later that staring is a declaration of war. I found out slightly earlier.']], then: stage => stage.people.monkey.walk(stage.place({ x: -200, y: -6 }), 90) },
      calm: { brings: { fun: 9, xp: { fitness: 6 } }, says: [['', 'No eye contact, no sudden moves. I leave most meetings the same way.']] },
      grabbed: { brings: { groceries: -1, fun: -2 }, says: [['', 'It has my onions. It looks disappointed in them.']], then: stage => stage.people.monkey.walk(stage.place({ x: 220, y: -6 }), 95) },
    },
  },
  monkeyGift: {
    people: { monkey: { look: 'monkey', x: 0, y: 0, name: 'Monkey' } }, things: { shades: { art: 'sunglasses', x: 16, y: 4 } },
    hail: ['', 'It has put something on the ground. Now it’s looking at the sky.'],
    talk: ['monkey', 'See what it left'],
    seen: true,
    asks: 'A pair of sunglasses, nearly new. This is either a gift or a trap.',
    endings: {
      wore: { label: 'Try them on', icon: 'sun', brings: { fun: 12 }, says: [['', 'It looked me up and down. It took them back. They suit it better.']], then: ({ things }) => { things.shades.setVisible(false); } },
      handed: { label: 'Hand them in at the station', icon: 'papers-stamp', minutes: 5, brings: warm(6, 6), says: [['', 'They asked who found them. I said a friend. I think that’s true.']], then: ({ things }) => { things.shades.setVisible(false); } },
    },
  },
  paw: {
    people: { dog: { look: 'dog-cream', x: 0, y: 0, name: 'Dog' }, lady: { look: 'sareeGreen', x: 30, y: -2, name: 'Tea lady', act: 'fret' } },
    hail: ['lady', 'She will not put that foot down. Since morning.'],
    talk: ['dog', 'Look at the paw'],
    seen: true,
    asks: 'A small cut, and a piece of kite string. She lets you look. She does not like it, but she lets you.',
    endings: {
      called: { label: 'Ring the animal ambulance and wait', icon: 'soc-phone', minutes: 15, brings: warm(9, 6, { stats: { petted: 1 } }), says: [['lady', 'They came with a blanket and called her madam.'], ['', 'It is a free number. I never knew. Now I do.']] },
      carried: { label: 'Pay for the vet', icon: 'cast', minutes: 12, cost: { cash: -90 }, brings: warm(12, 8, { stats: { petted: 1 } }), says: [['', 'She held my sleeve in her teeth the whole way. Very gently.'], ['lady', 'She does that to people she has decided on.']] },
      water: { label: 'Leave it to the tea lady', icon: 'gig-support', brings: { fun: -1 }, says: [['lady', 'I’ll ring somebody. Go, go. Everybody is late for something.']] },
    },
  },
  pawBack: {
    people: { dog: { look: 'dog-cream', x: 0, y: 0, name: 'Dog' } },
    hail: ['', 'Four legs. She’s using all four, one after another.'],
    talk: ['dog', 'Say hello'],
    seen: true,
    asks: 'A blue bandage, very clean. She sits on your foot so that you cannot leave.',
    endings: {
      sat: { label: 'Stay under the dog', icon: 'paw', minutes: 8, brings: { energy: 6, fun: 14, stats: { petted: 1 } }, says: [['', 'I had somewhere to be. I also had a dog on my foot. It was not close.']] },
      walked: { label: 'Walk to the corner together', icon: 'walk', brings: { fun: 9, stats: { petted: 1 }, xp: { fitness: 5 } }, says: [['', 'She walked me to the corner, looked both ways, and let me go.']], then: ({ people: { dog }, world: { player } }) => dog.follow(player, 26, 66) },
    },
  },
  cow: {
    people: {
      cow: { look: 'cow-white', x: 0, y: -52, name: 'Cow', act: 'rest' }, driver: { look: 'driverOld', x: 26, y: -4, name: 'Rickshaw driver', act: 'fret' },
      clerk: { look: 'clerk', x: 44, y: 0, name: 'Office worker', act: 'talk' },
    },
    hail: ['driver', 'She sat down on the white line at eight. It is a very good line.'],
    talk: ['driver', 'Do something about the cow'],
    asks: 'One of us must stand in the road and send them round. I have a bad knee and four children. You have arms.',
    begin: stage => {
      stage.clearRoad(130);
      stage.loop('moo', 9, 0.08);
    },
    endings: {
      direct: { label: 'Direct the traffic', icon: 'gym-whistle', play: directTraffic },
      sang: { label: 'Talk to the cow', icon: 'gig-grin', minutes: 5, brings: { fun: 10, xp: { charm: 4 } }, says: [['', 'I told her about my week. She got up in the middle of Tuesday.'], ['driver', 'She has heard worse.']], then: walkOff },
      waited: { label: 'Wait with everybody', icon: 'snooze', minutes: 10, brings: { energy: 5, fun: 3 }, says: [['clerk', 'Best meeting I’ve had all week.']], then: walkOff },
      directed: { brings: { fun: 13, xp: { riding: 8, charm: 4 } }, says: [['driver', 'Look at that. A lane. I had only heard about them.'], ['', 'For one minute I ran this road, and it listened.']], then: walkOff },
      jammed: { brings: { fun: 4 }, says: [['driver', 'You have invented a new jam. This one has a corner in it.'], ['clerk', 'The cow is embarrassed for you.']], then: walkOff },
    },
  },
  horse: {
    people: { horse: { look: 'horse', x: 60, y: -28, name: 'Horse' }, groom: { look: 'groom', x: -30, y: 0, name: 'Groom', act: 'fret' }, uncle: { look: 'partyUncle', x: -48, y: 3, name: 'His uncle', act: 'talk' } },
    hail: ['groom', 'My horse has changed its mind.'],
    talk: ['groom', 'Help catch the horse'],
    asks: 'It heard the word “forever” and walked off. If you chase it, it runs. Will you just walk next to it for a bit?',
    begin: stage => {
      stage.closeLane();
      const { horse } = stage.people;
      const pace = (to: number): void => { horse.walk({ x: stage.at.x + to, y: 402 }, 34, () => pace(-to)); };
      pace(130);
    },
    endings: {
      calm: { label: 'Walk beside it', icon: 'horse', play: calmHorse },
      ride: { label: 'Offer him the bus fare', icon: 'cash', cost: { cash: -20 }, brings: { fun: 10, xp: { charm: 6 } }, says: [['groom', 'A groom on the 47A.'], ['uncle', 'It stops outside the hall. The horse does not.'], ['groom', '…Exact change?']] },
      calmed: { brings: { cash: 60, fun: 14, xp: { charm: 6, fitness: 6 } }, says: [['uncle', 'What did you say to it?'], ['', 'Nothing. I think that was the point.'], ['groom', 'I needed somebody to do that for me this morning.']], then: ({ people: { horse, groom } }) => horse.follow(groom, 32, 40) },
    },
  },
  pigeons: {
    people: { keeper: { look: 'pigeonKeeper', x: -34, y: 4, name: 'Rafiq' } },
    things: { loft: { art: 'loft', x: 14, y: 0, solid: true }, flag: { art: 'flag', x: -20, y: 2 } },
    hail: ['keeper', 'They went up at six. They have opinions about coming down.'],
    talk: ['keeper', 'Help with the pigeons'],
    asks: 'You whistle when they pass over the roof. Not before, not after. A pigeon does not forgive a bad beat.',
    begin: stage => {
      flock(stage, 14, stage.things.loft);
      stage.loop('wings', 5, 0.05);
    },
    endings: {
      whistle: { label: 'Whistle them home', icon: 'gym-whistle', play: bringPigeonsHome },
      asked: { label: 'Ask why pigeons', icon: 'gig-support', minutes: 5, brings: warm(7), says: [['keeper', 'My father kept two hundred. I keep thirty.'], ['keeper', 'They can live anywhere in this city. Every evening they choose this box.']] },
      home: { brings: { fun: 13, xp: { charm: 5 } }, says: [['keeper', 'All thirty. One brought a friend.'], ['', 'The friend looks like it pays rent.']] },
      some: { brings: { fun: 5 }, says: [['keeper', 'Half. The other half are discussing your whistle.']] },
    },
  },
  snake: {
    people: {
      catcher, owner: { look: 'student', x: 54, y: 4, name: 'Owner of the scooter', act: 'fret' }, uncle: { look: 'uncleSweater', x: 78, y: 8, name: 'Expert', act: 'talk' },
      boy: { look: 'schoolboy', x: -62, y: 10, name: 'Boy', act: 'cheer' },
    },
    things: { scooter: { art: 'old-scooter', x: 14, y: 0, solid: true }, snake: { art: 'snake', x: 22, y: -10 }, sack: { art: 'sack', x: -8, y: 10 } },
    hail: ['catcher', 'Everybody back. She’s more frightened than you, and she has better reasons.'],
    talk: ['catcher', 'Offer to help'],
    asks: 'A rat snake. No poison, no bad intentions, she only wanted somewhere warm. I need two steady hands on this bag.',
    endings: {
      hold: { label: 'Hold the bag', icon: 'gig-bag', play: holdSack },
      helped: { label: 'Move the crowd back instead', icon: 'argue', minutes: 5, brings: warm(7, 6), says: [['uncle', 'In my village we had one as long as a bus.'], ['catcher', 'In your village, sir, you also stood too close.']], then: ({ things }) => { things.snake.setVisible(false); } },
      held: { brings: { fun: 12, xp: { fitness: 5, smarts: 5 } }, says: [['catcher', 'Good hands. Most people let go when it moves.'], ['', 'It moved?'], ['catcher', 'Never hit one. Never grab one. Ring me.']] },
      dropped: { brings: { fun: 3 }, says: [['catcher', 'She has gone into the handlebar. No, no. We have time. She has all day.']] },
    },
  },
  release: {
    people: { catcher }, things: { sack: { art: 'sack', x: -4, y: 9 } },
    hail: ['catcher', 'Bag man. Come and see her off.'],
    talk: ['catcher', 'See the snake off'],
    asks: 'No scooters here, plenty of rats, nobody with a stick. Would you like to open it?',
    endings: {
      opened: { label: 'Open the bag', icon: 'gig-bag', brings: { fun: 13, xp: { charm: 4 } }, says: [['', 'She did not say thank you. She did look back.'], ['catcher', 'They don’t look back. But I always say they do as well.']], then: release },
      watched: { label: 'Watch from over here', icon: 'eye', brings: { fun: 8 }, says: [['catcher', 'Four hundred and twelve, this year. Nobody bitten, nobody hit.']], then: release },
    },
  },
};
