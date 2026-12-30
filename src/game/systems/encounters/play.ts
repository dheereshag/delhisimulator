import { POSITIONS } from '../../art/encounters/street.ts';
import { PRICES } from '../../art/encounters/happenings.ts';
import { PROPS_ATLAS } from '../../art/encounters.ts';
import { dayRoll } from '../../weather.ts';
import { surfaceAt } from '../../surface.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { Actor } from './actor.ts';
import { bringTo, chaseBalloon, chasePapers, flyAway, keepGoal } from './moves.ts';
import type { Finish, Scenes } from './scene.ts';
import { warm } from './scene.ts';
import { cupTable, reveal, shuffle } from './shells.ts';
import type { Point } from '../world.ts';
import type { Stage } from './stage.ts';

// --- The balloon ---

function helpWithBalloon(stage: Stage): void {
  const { girl } = stage.people;
  stage.busy = true;
  girl.act = 'cheer';
  chaseBalloon(stage, caught => {
    if (caught) {
      stage.things.balloon.setVisible(false);
      girl.hold(PROPS_ATLAS, 'balloon:0', 9, -8);
    } else flyAway(stage, stage.things.balloon);
    stage.end(caught ? 'caught' : 'flew');
  });
}

// --- Goalkeeping ---

const goalmouth = { goal: { art: 'goal', x: 0, y: 52 }, ball: { art: 'ball', x: -20, y: -46 } } as const;

const inGoal = (seconds: number, strikers: readonly string[], needed: number, good: string, bad: string) => (stage: Stage): void => {
  // He stands in front of the net, and so everybody else is above him.
  keepGoal(stage, { shots: 5, seconds, strikers }, saved => stage.end(saved >= needed ? good : bad));
};

// --- Cups ---

function playCups(quickness: number) {
  return (stage: Stage): void => {
    shuffle(stage, quickness, egg => {
      const { world, people: { magician } } = stage;
      const options = (['left', 'middle', 'right'] as const).map(id => ({ id, label: { left: 'Left', middle: 'Middle', right: 'Right' }[id] }));
      // He asks from beside the table, so that all three cups stay in sight.
      const beside = stage.place({ x: 44, y: 0 });
      world.menu({ title: 'Where is the egg?', options }, id => {
        reveal(stage, egg);
        world.audio.cue(id === egg ? 'applause' : 'groan');
        stage.end(id === egg ? 'won' : 'fooled');
      }, { cancel: null, from: { at: beside, speaker: magician.name } });
    });
  };
}

// --- Chess ---

/** The good move and two that look good, for each of the positions. */
const PUZZLES = [
  { best: 'Rook to a8', others: ['Rook to a7', 'King to f1'] },
  { best: 'Queen to f8', others: ['Queen takes c4', 'King to f7'] },
  { best: 'Queen to g7', others: ['Queen takes h7', 'Queen takes f8'] },
] as const;

function think(stage: Stage): void {
  const { world, people: { man } } = stage;
  const which = world.state.day % POSITIONS.length;
  const { best, others } = PUZZLES[which];
  const view = stage.put('view', { art: 'chess-view', frame: which, x: 0, y: 0 });
  view.setPosition(Math.round(world.scene.cameras.main.midPoint.x) - 100, stage.at.y + 62).setDepth(DEPTH_AIR);
  const moves = [best, ...others].sort((a, b) => dayRoll(world.state.day, a.length) - dayRoll(world.state.day, b.length) || a.localeCompare(b));
  world.menu({ title: 'White to move. One move is very good. Two are only confident.', options: moves.map(move => ({ id: move, label: move })) }, move => {
    view.setVisible(false);
    world.audio.cue('tick');
    stage.end(move === best ? 'solved' : 'missed');
  }, { cancel: null, from: { at: man, speaker: man.name } });
}

// --- The auction ---

/** The price falls until somebody speaks. The other buyer has a number in his head too. */
function bid(stage: Stage): void {
  const { world, things: { price }, people: { rival, auctioneer } } = stage;
  const rivals = 35 + Math.floor(dayRoll(world.state.day, 977) * 4) * 5;
  let [step, left, called] = [0, 1.2, false];
  auctioneer.act = 'wave';
  // Nobody pays the first price, and nobody does by pressing E once too often.
  const spot = stage.offer({ id: 'encounter-bid', radius: 60, at: stage.at, prompt: () => step ? `Shout “Mine” at ₹${PRICES[step]}` : null, use: () => { called = true; } });
  stage.every(dt => {
    const now = PRICES[step];
    stage.task('Five kilos of tomatoes', 'The price is falling. E to shout', undefined, stage.at);
    if (!called && (left -= dt) > 0) return false;
    if (!called && now > rivals) {
      step++;
      left = 0.95;
      price.setFrame(`price-board:${step}`);
      world.audio.cue('tick', { rate: 1.5 - step * 0.05 });
      return false;
    }
    stage.withdraw(spot);
    world.audio.cue('bell');
    if (!called) rival.act = 'cheer';
    const poor = called && world.state.balanceInr < now;
    if (!called || poor) stage.end('late');
    else stage.end(now <= 55 ? 'bargain' : 'dear', { cash: -now });
    return true;
  });
}

// --- Papers, volcanoes and small boys ---

const gather = (stage: Stage): void => {
  stage.busy = true;
  stage.people.man.act = 'fret';
  chasePapers(stage, caught => stage.end(caught >= 6 ? 'all' : caught >= 3 ? 'most' : 'few'));
};

/** Across the bricks with a mountain over his head. */
function carryVolcano(stage: Stage): void {
  const { world: { player }, things: { volcano }, at, people: { girl } } = stage;
  const side = player.x < at.x ? -1 : 1;
  const from = { x: at.x + side * 66, y: at.y - 4 };
  const to = { x: at.x - side * 66, y: at.y - 4 };
  const start = { x: volcano.x, y: volcano.y };
  const waits = { x: girl.x, y: girl.y };
  volcano.setDepth(DEPTH_AIR);
  girl.walk({ x: from.x + side * 14, y: from.y - 6 }, 60);
  stage.work({
    work: { verb: 'balance', seconds: 7 }, from, to,
    along: (_, { at: lean }) => volcano.setPosition(Math.round(player.x + lean * 4), Math.round(player.y) - 24),
    done: how => {
      volcano.setPosition(to.x, to.y + 6).setDepth(to.y + 6);
      girl.walk({ x: to.x - side * 14, y: to.y + 4 }, 70);
      if (how === 'spoilt') stage.world.audio.cue('splash');
      stage.end(how === 'spoilt' ? 'damp' : 'dry');
    },
  }, () => {
    volcano.setPosition(start.x, start.y).setDepth(start.y);
    girl.walk(waits, 60);
  });
}

/** Far enough to be a search, and never in the road: he has a child with him. */
export const hidingPlace = (at: Point, side: number): number =>
  [250, -250, 200, -200, 150, -150, 100, -100].map(far => far * side).find(x => [-26, 0, 26].every(step => surfaceAt(at.x + x + step, at.y + 8) !== 'road')) ?? 0;

/** Somewhere a woman is calling a name. He follows the voice and the boy follows him. */
function findMother(stage: Stage): void {
  const { boy } = stage.people;
  const side = stage.world.player.x < stage.at.x ? 1 : -1;
  const away = hidingPlace(stage.at, side);
  const mother = stage.enter('mother', { look: 'mother', x: away, y: 8, name: 'His mother', act: 'fret' });
  stage.busy = true;
  const pace = (to: number): void => mother.walk({ x: stage.at.x + away + to, y: stage.at.y + 8 }, 24, () => pace(-to));
  pace(26);
  bringTo(stage, boy, mother, 'Find his mother', () => {
    mother.stay('cheer');
    stage.world.audio.cue('cheer', { volume: 0.06 });
    stage.end('found');
  });
}

/** Nothing. For four seconds. It is harder than it sounds. */
function standStill(stage: Stage): void {
  const { world: { player, audio, scene } } = stage;
  const spot = { x: stage.at.x, y: stage.at.y + 30 };
  let left = 4;
  let posing = false;
  stage.every(dt => {
    if (!posing) {
      stage.task('Stand in front of the camera', 'Then do not move', undefined, spot);
      if (Math.hypot(player.x - spot.x, player.y - spot.y) > 16 || player.body!.velocity.x || player.body!.velocity.y) return false;
      posing = true;
      stage.say('man', 'Chin up. Do not breathe. Do not think.');
    }
    left -= dt;
    stage.task('Do not move', 'Not even a little', 1 - left / 4);
    const moved = Math.hypot(player.body!.velocity.x, player.body!.velocity.y) > 1;
    if (left > 0 && !moved) return false;
    audio.cue('shutter');
    scene.cameras.main.flash(180, 255, 250, 235);
    stage.end(moved ? 'moved' : 'still');
    return true;
  });
}

const sheetsLoose = (stage: Stage): void => {
  for (let i = 0; i < 6; i++) stage.put('sheet' + i, { art: 'sheet', frame: i % 3, x: (i - 2.5) * 16, y: 6 - i % 3 * 9 });
};

const cartwheel = (who: string) => ({ people }: Stage): void => { people[who].act = 'dance'; };
const askWay = (stage: Stage): Actor => stage.enter('mother', { look: 'mother', x: 190, y: 4, name: 'His mother', act: 'fret' });
const motherComes: Finish['first'] = stage => askWay(stage).walk(stage.place({ x: 12, y: 4 }), 86);

/** Things that are done with the feet, the eyes and the timing rather than with an answer. */
export const play: Scenes = {
  balloon: {
    people: { girl: { look: 'girl', x: -14, y: 2, name: 'Mini', act: 'fret' } }, things: { balloon: { art: 'balloon', x: 10, y: -26, over: true } },
    hail: ['girl', 'It’s escaping! IT IS ESCAPING!'],
    talk: ['girl', 'Help catch the balloon'],
    use: helpWithBalloon,
    begin: stage => {
      let age = 0;
      stage.every(dt => {
        if (stage.busy) return true;
        age += dt;
        stage.things.balloon.setPosition(Math.round(stage.at.x + 10 + Math.sin(age) * 14), Math.round(stage.at.y - 26 + Math.sin(age * 2) * 2));
      });
    },
    endings: {
      caught: { brings: { fun: 14, xp: { fitness: 6, charm: 6 } }, says: [['girl', 'You FLEW.'], ['girl', 'I’m not crying. Tell my brother I wasn’t crying.'], ['', 'First thing I’ve caught in this city that wasn’t a cold.']], then: cartwheel('girl') },
      flew: { brings: { fun: 8, xp: { charm: 6 } }, says: [['girl', 'It wanted to see the metro from the top.'], ['', 'It’ll tell the other balloons about you.'], ['girl', '…It will, won’t it.']] },
    },
  },
  salute: {
    people: { girl: { look: 'girl', x: 0, y: 0, name: 'Mini', act: 'salute' } },
    hail: ['girl', 'SIR.'],
    talk: ['girl', 'Return the salute'],
    asks: 'I drew you on the pavement by the lane. You’re the one with the long arms.',
    endings: {
      saluted: { label: 'Salute', icon: 'gig-grin', brings: warm(9), says: [['girl', 'At ease.']] },
      chalk: { label: 'Buy her more chalk', icon: 'cash', cost: { cash: -10 }, brings: warm(12, 6), says: [['girl', 'Next I will draw your scooter. In the drawing it starts.']] },
      arms: { label: 'Ask about the arms', icon: 'gig-support', brings: { fun: 7 }, says: [['girl', 'They were long in real life also. For one second.']] },
    },
  },
  window: {
    people: {
      captain: { look: 'striker', x: 0, y: 2, name: 'Captain', act: 'fret' }, small: { look: 'boy', x: 18, y: 8, name: 'Bowler', act: 'talk' }, third: { look: 'patkaBoy', x: -20, y: 8, name: 'Fielder', act: 'away' },
    },
    things: { ball: { art: 'ball', x: 8, y: 12 } },
    hail: ['captain', 'It was a six. It was also a window.'],
    talk: ['captain', 'Hear what happened'],
    asks: 'It is Mrs Khanna’s window. It is always Mrs Khanna’s window. She listens to tall people.',
    endings: {
      paid: { label: 'Pay for the glass', icon: 'cash', cost: { cash: -60 }, brings: warm(9, 8), says: [['small', 'He paid. Like it was nothing.'], ['', 'It was not nothing. It was lunch.']] },
      owned: { label: 'Go and say sorry with them', icon: 'walk', minutes: 6, brings: warm(11, 10), says: [['captain', 'She shouted at you more than at us.'], ['captain', 'Thank you for being taller.']] },
      swept: { label: 'Bring a broom and sweep it up', icon: 'clear', minutes: 8, cost: { energy: -3 }, brings: warm(9, 8), says: [['', 'She watched the whole time. Then she gave the ball back, washed.']] },
      ran: { label: 'Run with them', icon: 'boot', cost: { energy: -4 }, brings: { fun: 12, xp: { fitness: 10 } }, says: [['', 'I’m an adult with a job. I was second.']] },
    },
  },
  umpire: {
    people: { khanna: { look: 'khanna', x: 0, y: 0, name: 'Mrs Khanna' }, captain: { look: 'striker', x: 26, y: 8, name: 'Captain', act: 'cheer' }, small: { look: 'boy', x: -28, y: 10, name: 'Bowler', act: 'clap' } },
    hail: ['khanna', 'You. Come here. I have a complaint about the bowling.'],
    talk: ['khanna', 'Face Mrs Khanna'],
    asks: 'If they must break my windows, they will do it with a straight bat. I opened for my college, 1971. Will you field?',
    endings: {
      fielded: { label: 'Field for an over', icon: 'gift-ball', minutes: 10, cost: { energy: -5 }, brings: { fun: 16, xp: { fitness: 10 } }, says: [['captain', 'She hit it over the tea stall. The far tea stall.'], ['khanna', 'I have ordered plastic for the windows.']] },
      asked: { label: 'Ask about 1971', icon: 'gig-heart', minutes: 6, brings: warm(10, 8), says: [['khanna', 'Forty-four not out. The newspaper wrote “Mr Khanna”.'], ['khanna', 'I still have the cutting. I have corrected it in pen.']] },
    },
  },
  goal: {
    people: {
      captain: { look: 'striker', x: -26, y: -50, name: 'Striker' }, other: { look: 'schoolboy', x: 4, y: -56, name: 'Winger' }, third: { look: 'patkaBoy', x: 30, y: -50, name: 'Midfield' },
      girl: { look: 'goalGirl', x: 62, y: 46, name: 'Goalkeeper', act: 'clap' },
    },
    things: goalmouth,
    hail: ['girl', 'Hey, tall one. I have a loose tooth. Can you do goal?'],
    talk: ['girl', 'Offer to help'],
    asks: 'Five shots. The one in red always looks at the corner he is not going to use.',
    endings: {
      keep: { label: 'Go in goal', icon: 'gift-ball', cost: { energy: -4 }, play: inGoal(1.15, ['captain', 'other', 'third'], 3, 'saved', 'beaten') },
      cheered: { label: 'Cheer from here', icon: 'gig-grin', minutes: 5, brings: { fun: 6 }, says: [['girl', 'We lost. But you were loud.']] },
      saved: { brings: { fun: 16, xp: { fitness: 12 } }, says: [['captain', 'He read my eyes. He READ my EYES.'], ['girl', 'I told him about your eyes.']], then: cartwheel('girl') },
      beaten: { brings: { fun: 9, xp: { fitness: 8 } }, says: [['girl', 'It’s fine. I also let those in, but I dive.'], ['', 'I dived. Inside, I dived.']] },
    },
  },
  final: {
    people: {
      captain: { look: 'striker', x: -30, y: -50, name: 'Striker' }, other: { look: 'schoolboy', x: 0, y: -56, name: 'Winger' }, third: { look: 'schoolgirl', x: 32, y: -52, name: 'New signing' },
      girl: { look: 'goalGirl', x: 62, y: 46, name: 'Goalkeeper', act: 'cheer' }, khanna: { look: 'khanna', x: -66, y: 44, name: 'Mrs Khanna', act: 'clap' }, dad: { look: 'uncleSweater', x: -82, y: 50, name: 'Somebody’s father', act: 'cheer' },
    },
    things: goalmouth,
    hail: ['girl', 'It’s the final. It’s against Block C. My tooth came out!'],
    talk: ['girl', 'Offer to help'],
    asks: 'I’ll do the second half. You do the first. The new one hits it very hard and says sorry.',
    endings: {
      keep: { label: 'Go in goal', icon: 'gift-ball', cost: { energy: -4 }, play: inGoal(0.95, ['third', 'captain', 'other'], 3, 'champions', 'runnersUp') },
      coached: { label: 'Give her the whole match', icon: 'gig-heart', minutes: 10, brings: warm(14, 10), says: [['girl', 'I saved four. FOUR. Did you see the third one?'], ['', 'I saw all of them.']] },
      champions: { brings: { fun: 20, xp: { fitness: 14 }, groceries: 1 }, says: [['khanna', 'In my day we also won. We won in saris.'], ['girl', 'The cup is a steel glass. You can drink from it first.']], then: cartwheel('girl') },
      runnersUp: { brings: { fun: 12, xp: { fitness: 10 } }, says: [['girl', 'Second is a real place.'], ['', 'There’s a photograph and I’m in it. I look eleven.']] },
    },
  },
  magician: {
    people: { magician: { look: 'magician', x: 0, y: -10, name: 'The Great Bose' }, fan: { look: 'schoolgirl', x: 42, y: 8, name: 'Fan', act: 'clap' }, dad: { look: 'clerk', x: 56, y: 6, name: 'Her father', act: 'stand' } },
    things: cupTable,
    hail: ['magician', 'One egg! Three cups! Sixty-one years of practice!'],
    talk: ['magician', 'Watch the cups'],
    asks: 'I take no bets. When a man plays this for money there is no egg, only friends of his who keep winning. With me, there is an egg.',
    endings: {
      watch: { label: 'Follow the egg', icon: 'eye', play: playCups(1) },
      tipped: { label: 'Put a coin in the hat', icon: 'cash', cost: { cash: -10 }, brings: { fun: 7 }, says: [['magician', 'Look in your pocket.'], ['', 'There’s an egg in my pocket.']] },
      won: { brings: { fun: 14, xp: { smarts: 8 } }, says: [['magician', 'He watched the egg. Everybody else watches me.'], ['magician', 'I’m a little hurt. Well done.']] },
      fooled: { brings: { fun: 8, xp: { smarts: 4 } }, says: [['magician', 'You blinked. It is not a crime.'], ['fan', 'It’s always where you stopped looking.']] },
    },
  },
  chess: {
    people: { man: { look: 'chessMan', x: -18, y: 0, name: 'Professor Iyer', act: 'sit' } },
    things: { table: { art: 'chess-table', x: 6, y: 4, solid: true }, chair: { art: 'plastic-chair', frame: 1, x: 32, y: 3 } },
    hail: ['man', 'Sit. I play for tea and for the truth.'],
    talk: ['man', 'Look at the board'],
    asks: 'I do not play whole games with strangers. I show them one move. It tells me everything.',
    endings: {
      play: { label: 'Look for the move', icon: 'crates', play: think },
      chatted: { label: 'Only sit for a while', icon: 'tea', minutes: 10, brings: { energy: 6, fun: 6 }, says: [['man', 'My wife played black for thirty-six years. I still set up both sides.']] },
      solved: { brings: { fun: 12, xp: { smarts: 14 } }, says: [['man', 'Mate. Either you are good, or I am tired. Come back and we will find out.']] },
      missed: { brings: { fun: 5, xp: { smarts: 8 } }, says: [['man', 'A brave move. I have seen many brave moves. They are all in that box.'], ['man', 'The king has nowhere to go. Always look at the king first.']] },
    },
  },
  rematch: {
    people: { girl: { look: 'chessGirl', x: -18, y: 0, name: 'Ila, nine', act: 'sit' }, man: { look: 'chessMan', x: -40, y: -4, name: 'Professor Iyer', act: 'clap' } },
    things: { table: { art: 'chess-table', x: 6, y: 4, solid: true }, chair: { art: 'plastic-chair', frame: 1, x: 32, y: 3 } },
    hail: ['man', 'I have retired. This is my granddaughter.'],
    talk: ['girl', 'Sit down opposite Ila'],
    asks: 'Grandpa says you’re quite good. He says that about people before they lose.',
    endings: {
      played: { label: 'Play a real game', icon: 'crates', minutes: 15, brings: { fun: 13, xp: { smarts: 16 } }, says: [['girl', 'Mate in four. Do you want to know now or later?'], ['', 'Later.'], ['girl', 'Mate.']] },
      taught: { label: 'Ask her to teach you', icon: 'study', minutes: 10, brings: { fun: 9, xp: { smarts: 18 } }, says: [['girl', 'You move too fast. The pieces aren’t going anywhere.'], ['man', 'She got that from my wife.']] },
    },
  },
  auction: {
    people: {
      auctioneer: { look: 'auctioneer', x: 38, y: -3, name: 'Auctioneer', act: 'talk' }, rival: { look: 'buyer', x: 62, y: 12, name: 'The other buyer' }, third: { look: 'sareeRed', x: 80, y: 8, name: 'Shopkeeper', act: 'talk' },
    },
    things: { crates: { art: 'crates', x: -4, y: 0, solid: true }, price: { art: 'price-board', x: -52, y: 0, solid: true } },
    hail: ['auctioneer', 'Tomatoes! They were on a plant at midnight!'],
    talk: ['auctioneer', 'Join the auction'],
    asks: 'The price starts silly and falls. First one to shout, pays. Wait too long, and he shouts. He always shouts.',
    endings: {
      bid: { label: 'Bid for five kilos', icon: 'gavel', play: bid },
      watched: { label: 'Only watch', icon: 'eye', minutes: 5, brings: { fun: 5, xp: { smarts: 4 } }, says: [['', 'I scratched my nose. I now own a sack of ginger, in theory.']] },
      bargain: { brings: { groceries: 3, fun: 12, xp: { smarts: 6 } }, says: [['rival', 'He waited. Look at him. He waited.'], ['auctioneer', 'Sold, to the man with nerves.']] },
      dear: { brings: { groceries: 3, fun: 4 }, says: [['auctioneer', 'Sold! Very sold!'], ['rival', 'At that price they should introduce themselves.']] },
      late: { brings: { fun: 5, xp: { smarts: 4 } }, says: [['rival', 'Mine.'], ['', 'I was going to say that. I was about to be brave.']] },
    },
  },
  papers: {
    people: { man: { look: 'nervous', x: -36, y: 2, name: 'Nitin', act: 'fret' } },
    hail: ['man', 'My interview is in twenty minutes and my life is on the grass.'],
    talk: ['man', 'Help him'],
    begin: sheetsLoose,
    asks: 'Six pages. Degree, marks, a letter, and three copies of a photograph where I look like a criminal.',
    endings: {
      chase: { label: 'Chase the papers', icon: 'papers-folder', play: gather },
      photo: { label: 'Tell him they only read page one', icon: 'gig-support', brings: { fun: 3, xp: { charm: 5 } }, says: [['man', 'Really? Only page one?'], ['man', 'Page one is in that tree.']] },
      all: { brings: { fun: 14, xp: { fitness: 8, charm: 6 } }, says: [['man', 'Six. That’s six. That’s everybody.'], ['', 'Breathe out first. Then go in.']] },
      most: { brings: { fun: 9, xp: { fitness: 6, charm: 6 } }, says: [['man', 'The rest is only school. Nobody asks about school.'], ['', 'I hope you get it.']] },
      few: { brings: { fun: 4, xp: { charm: 4 } }, says: [['man', 'I’ll tell them it is a very active life.']] },
    },
  },
  hired: {
    people: { man: { look: 'nervous', x: 0, y: 0, name: 'Nitin', act: 'dance' } },
    hail: ['man', 'I start on Monday!'],
    talk: ['man', 'Hear about it'],
    asks: 'They asked for my biggest strength. I said, I know a man who can catch paper. Let me buy you something.',
    endings: {
      ate: { label: 'Let him buy you momos', icon: 'gig-momos', minutes: 15, cost: { hp: 14 }, brings: warm(12, 6), says: [['man', 'I had sent ninety-one applications.'], ['', 'Ninety-one.'], ['man', 'My mother kept count. She cried at “Dear Nitin”.']] },
      danced: { label: 'Dance with him', icon: 'gig-star', brings: { fun: 14, xp: { charm: 5 } }, says: [['', 'Two grown men, no music. Nobody even looked. I love this city.']] },
    },
  },
  flooded: {
    people: { girl: { look: 'scientist', x: 84, y: 4, name: 'Tara', act: 'fret' } }, things: { water: { art: 'flood', x: 0, y: 14, flat: true }, volcano: { art: 'volcano', x: 98, y: 8 } },
    hail: ['girl', 'It’s a volcano. It must not get wet. That is the whole idea of a volcano.'],
    talk: ['girl', 'Help Tara across'],
    asks: 'The science fair is over there. The bricks wobble. I’ve done the numbers and I need somebody with longer legs.',
    endings: {
      carry: { label: 'Carry the volcano across', icon: 'boot', play: carryVolcano },
      held: { label: 'Hold your jacket over it instead', icon: 'raincoat', minutes: 5, cost: { hp: -2 }, brings: warm(8, 6), says: [['girl', 'You’re very wet.'], ['', 'The volcano is dry.'], ['girl', 'You have understood the project.']] },
      dry: { brings: { fun: 15, xp: { charm: 6, fitness: 6 } }, says: [['girl', 'Not one drop. I’ll put you in the acknowledgements.']] },
      damp: { brings: { fun: 7, xp: { charm: 6 } }, says: [['girl', 'It’s a wet volcano now.'], ['', 'There are islands like that. Famous ones.'], ['girl', '…I’ll need a new label.']] },
    },
  },
  lost: {
    people: { boy: { look: 'lostBoy', x: 0, y: 0, name: 'Kabir', act: 'stand' }, seller: { look: 'porter', x: -28, y: 0, name: 'Balloon seller', act: 'wave' } },
    hail: ['seller', 'Whose is this? He says he is not lost. He says his mother is.'],
    talk: ['boy', 'Talk to the boy'],
    asks: 'I’m here. I’m exactly here. She’s the one who is missing. She has an orange dress.',
    begin: ({ people: { seller: man } }) => man.hold(PROPS_ATLAS, 'balloon:0', 9, -8),
    endings: {
      search: { label: 'Look for her together', icon: 'walk', play: findMother },
      called: { label: 'Stay put and have them announce it', icon: 'stall-speaker', minutes: 5, brings: warm(9, 8), first: motherComes, says: [['boy', 'They said my name on the big speaker. They said it wrong.'], ['mother', 'There you are! I told you to stay where you were!'], ['boy', 'I did.']] },
      found: { brings: warm(16, 10), says: [['mother', 'Two minutes. I looked at onions for two minutes.'], ['boy', 'I told you she was lost.'], ['mother', '…Thank you. I can’t… thank you.']] },
    },
  },
  found: {
    people: { boy: { look: 'lostBoy', x: 0, y: 0, name: 'Kabir', act: 'wave' }, mother: { look: 'mother', x: 22, y: 4, name: 'His mother' } },
    hail: ['boy', 'You’re lost again. Stay there, I’ll call my mother.'],
    talk: ['boy', 'Be found'],
    asks: 'If you’re lost you stand still and ask a lady with children. I know this now. Do you know your phone number?',
    endings: {
      recited: { label: 'Say your phone number', icon: 'soc-phone', brings: warm(12, 6), says: [['boy', 'Good. Now without looking.'], ['', 'I got two digits wrong. He was very patient with me.']] },
      handed: { label: 'Hold his hand to the corner', icon: 'walk', minutes: 5, brings: warm(14, 8), says: [['mother', 'He practises on everybody now. The postman has been found twice.']] },
    },
  },
  portrait: {
    people: { man: { look: 'photographer', x: 18, y: 0, name: 'Photographer' } },
    things: { camera: { art: 'box-camera', x: 0, y: 2, solid: true }, board: { art: 'portraits', x: -38, y: 0, solid: true } },
    hail: ['man', 'A photograph, sir. Made of wood, glass and patience.'],
    talk: ['man', 'Ask about the camera'],
    asks: 'My grandfather built it. ₹30, and you have to stand still for four seconds. Nobody can, any more.',
    endings: {
      pose: { label: 'Have your photograph taken', icon: 'papers-camera', cost: { cash: -30 }, play: standStill },
      looked: { label: 'Look under the black cloth', icon: 'eye', minutes: 5, brings: { fun: 9 }, says: [['', 'Everybody is upside down in there, and in no hurry.']] },
      still: { brings: { fun: 14 }, says: [['man', 'Look at that. A man who can wait.'], ['man', 'May I put you on my board? In the middle, next to the wrestler.']] },
      moved: { brings: { fun: 10 }, says: [['man', 'You have three heads. It is your best side.'], ['man', 'I’m putting it on my board. As art.']] },
    },
  },
};
