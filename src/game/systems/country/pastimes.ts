import { SPOTS } from '../../art/country/plan.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import { applyEffects } from '../../life/effects.ts';
import { did, didToday, everDid, knownOf } from '../../life/farm.ts';
import { cardName, deal, givesUp, PEANUTS, ROUNDS, settle, type Deal, type Move } from '../../life/farm/cards.ts';
import { advanceMinutes } from '../../simulation.ts';
import { spot, type Land, type Part } from './land.ts';
import type { Figure } from './figure.ts';

const JUICE = 20;
/** What Pooja borrowed for the bus to the state trials. */
const FARE = 400;
const TELLS = { sky: 'He looks at the sky', toes: 'He counts his toes' } as const;
/** The well gives everything back, a little edited. */
const ECHOES = [
  ['Hello', 'Hello. Hello. Oh, it is you.'], ['Monday', 'Monday. Monday. No.'], ['Will it be all right?', 'All right. All right. Right.'], ['Promotion', 'Motion. Ocean. Shun.'], ['Rent', 'Rent. Rent. Rent. Rent.'],
] as const;

/** What he says when the cards are turned over, or are not. */
function shown(now: Deal, move: Move, won: number): string {
  const his = cardName(now.his);
  if (move === 'fold') return `I had ${his}.`;
  if (givesUp(now, move)) return 'No, no. Take it. My knees do not like this.';
  if (won === 0) return `${his}. The same. We both lose, that is friendship.`;
  if (won > 0) return `${his}. Take them. Take them all.`;
  return now.tell === 'sky' ? `${his}. I looked at the sky. What more can I do for you?` : `${his}. Sixty years, and people still believe the toes.`;
}

/** What people do here when nothing has to be done, which is most of what there is to do. */
export function pastimes(land: Land): Part {
  const { world, talk, hands } = land;
  let hand = 0;

  /** Full worth once a day, and a little after that. */
  const treat = (id: string, minutes: number, effects: Parameters<typeof applyEffects>[1]): void => {
    const again = didToday(world.state, id);
    world.apply(state => did(applyEffects(advanceMinutes(state, minutes), again ? { fun: 1, cash: effects.cash } : effects), id));
  };

  // --- Cards, for peanuts ---

  const together = (): boolean => world.state.minuteOfDay >= 15 * 60 + 30 && world.state.minuteOfDay < 20 * 60;
  talk.offer({ who: 'dharampal', icon: 'next', label: 'Play cards for peanuts · 25 min', when: together, run: by => round(by, world.state.day * 31 + hand++, 0, PEANUTS, 'Everybody puts in peanuts. Highest card eats.') });

  function round(by: Figure, seed: number, n: number, peanuts: number, last: string): void {
    if (n === ROUNDS || peanuts <= 0) return count(by, peanuts);
    const now = deal(seed, n);
    talk.ask(by, `${last} ${TELLS[now.tell]}. You hold: ${cardName(now.mine)}. Peanuts: ${peanuts}`, [
      { id: 'stay', label: 'Stay · 3 peanuts', icon: 'next' }, { id: 'raise', label: 'Double it, and look bored · 6 peanuts', icon: 'walk' }, { id: 'fold', label: 'Throw it away · lose 1', icon: 'no' },
    ], id => {
      const won = settle(now, id as Move);
      round(by, seed, n + 1, peanuts + won, shown(now, id as Move, won));
    }, 'Get up and go');
  }

  function count(by: Figure, peanuts: number): void {
    const won = peanuts > PEANUTS;
    treat('cards', 25, { fun: won ? 14 : 10, hp: won ? 2 : 0, xp: { charm: 8 } });
    talk.say(by, won ? `${peanuts} peanuts. You came with nothing and you leave with our lunch. Come tomorrow, we want it back.` : peanuts > 0 ? `${peanuts} left. You may eat those. The rest goes back into the tin, as it has since 1988.` : 'Not one peanut. Here, take two. Nobody walks home from this tree without peanuts.');
  }

  // --- Water ---

  spot(land, 'well', { x: SPOTS.well.x, y: SPOTS.well.y + 12 }, 24, 'Look into the well', () => {
    world.menu({ title: 'Cool air, a round piece of sky, and me in the middle of it. What do I shout?', options: ECHOES.map(([word], i) => ({ id: String(i), label: word, icon: 'next' as const })) }, id => {
      treat('well', 3, { fun: 7 });
      const [, answer] = ECHOES[Number(id)];
      world.shout(answer, { x: world.player.x, y: world.player.y - 6 }, 'The well', 3800);
    }, { cancel: 'Nothing. Only look' });
  });

  spot(land, 'hand-pump', { x: SPOTS.handPump.x, y: SPOTS.handPump.y + 6 }, 22, 'Pump some water', () => hands.start({
    work: { verb: 'turns', count: 8 },
    along: progress => { if (Math.floor(progress * 8) % 3 === 0) world.audio.cue('pour', { volume: 0.05 }); },
    done: () => {
      treat('pump', 4, { hp: 3, energy: 5, fun: 3 });
      world.speak('It coughs, it thinks, and then it is colder than any refrigerator I have ever paid for.', 3600);
    },
  }));

  // --- Sugar cane ---

  spot(land, 'press', { x: SPOTS.press.x, y: SPOTS.press.y + 10 }, 28, () => didToday(world.state, 'press') ? `A glass of cane juice · ₹${JUICE}` : 'Turn the press · a glass for every turner', () => {
    if (didToday(world.state, 'press')) return buyJuice();
    hands.start({ work: { verb: 'turns', count: 14 }, done: () => {
      treat('press', 12, { energy: 12, hp: 3, fun: 7, xp: { fitness: 8 } });
      world.audio.cue('slurp', { volume: 0.15 });
      world.speak('Fourteen turns, one glass. Usually a bullock does this. He is on leave, and he gets the same pay.', 4000);
    } });
  });

  function buyJuice(): void {
    if (world.state.balanceInr < JUICE) return world.speak('Twenty rupees. The bullock drinks free, but I am not the bullock.', 2800);
    world.apply(state => applyEffects(state, { cash: -JUICE, energy: 6, fun: 1 }));
    world.audio.cue('slurp', { volume: 0.15 });
  }

  // --- The pit ---

  let trainer: Figure | null = null;

  talk.offer({ who: 'pooja', first: true, icon: 'cash', label: `Take the ₹${FARE}`, says: 'Stand still, everybody look. This is the man who paid for my bus. Second in the state, and he did not even know the rules. Four hundred. Count it. Louder.',
    when: state => everDid(state, 'lent-fare') && !everDid(state, 'repaid-fare') && knownOf(state, 'pooja').chapter >= 3, run: by => {
      world.apply(state => did(applyEffects(state, { cash: FARE, fun: 8 }), 'repaid-fare'));
      world.audio.cue('applause', { volume: 0.14 });
      talk.say(by, 'I said that you would be embarrassed.');
    } });

  talk.offer({ who: 'pooja', icon: 'walk', label: 'Train with her · 40 min · +fitness', when: state => !didToday(state, 'pit') && (state.minuteOfDay < 540 || state.minuteOfDay >= 960), run: by => {
    if (world.state.life.needs.energy < 15) return talk.say(by, 'You are tired already. I would only be throwing laundry.');
    by.stand(POSE.bend);
    trainer = by;
    talk.say(by, 'Stay on your feet. That is the whole sport.');
    hands.start({ work: { verb: 'balance', seconds: 13 }, done: how => {
      straighten();
      treat('pit', 40, { energy: -12, hp: -2, fun: how === 'clean' ? 14 : 9, xp: { fitness: how === 'spoilt' ? 18 : 30 } });
      talk.say(by, how === 'clean' ? 'Hm. You are still standing. I will have to stop being polite.' : how === 'done' ? 'Good. You fell like somebody who intends to get up.' : 'That was the earth. You will meet it often. It is very fair.');
    } });
  } });

  function straighten(): void {
    trainer?.stand(null);
    trainer = null;
  }

  return {
    // He walked off in the middle, and she is not going to stay bent for the principle of it.
    update() {
      if (trainer && !hands.busy) straighten();
    },
  };
}
