import { rupees } from '../../format.ts';
import { did, didIt, enclaveOf, everDid, patchEnclave } from '../../life/enclave.ts';
import { vouch } from '../../life/enclave/club.ts';
import { buyback, LOTS, lotsOn, sellLot, sellsToday, winLot, type LotId } from '../../life/enclave/lots.ts';
import { dressedUp } from '../../life/enclave/wardrobe.ts';
import { affords } from '../../life/effects.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { MinigameResult } from '../../minigames/base.ts';
import { PAR } from '../../minigames/golf/course.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { World } from '../world.ts';
import { pass } from '../office/script.ts';
import { auctionNow } from './roomPlans.ts';
import { converse, feel, type Speaker } from './script.ts';
import type { Talk } from './talk.ts';

const ROUND = { price: 400, minutes: 50 } as const;
const DINNER = { price: 1800, minutes: 80, from: 720 } as const;
const SALE_MINUTES = 45;

/** Golf, a dinner and a sale: what they cost, and what he takes home. */
export class Games {
  constructor(private readonly world: World, talk: Talk) {
    const light = ({ minuteOfDay }: SimState): boolean => minuteOfDay < 1090;
    talk.offer(
      { id: 'golf', who: 'lakhan', icon: 'golf', label: state => `Three holes, ${this.green(state) ? rupees(ROUND.price) : 'free for members'}`, when: state => light(state) && !state.riding && affords(state, { cash: -this.green(state) }), run: by => this.golf(by) },
      { id: 'lend', who: 'lakhan', icon: 'golf', label: () => 'Hand Lakhan the club', when: state => everDid(state, 'par') && !everDid(state, 'lakhan') && light(state), run: by => this.lakhan(by) },
      { id: 'dinner', who: 'percival', icon: 'spoon', label: () => `The tasting menu, ${rupees(DINNER.price)}`, when: state => state.minuteOfDay >= DINNER.from && !didIt(state, 'dinner') && affords(state, { cash: -DINNER.price }), run: by => this.dinner(by) },
      { id: 'sale', who: 'gavel', icon: 'gavel', label: () => 'Take a chair for today’s sale', when: state => auctionNow(state) && !didIt(state, 'sale') && lotsOn(state).length > 0, run: by => this.sale(by) },
      { id: 'sell', who: 'nina', icon: 'cash', label: () => 'Show her what you bought', when: state => sellsToday(state) && Object.keys(enclaveOf(state).lots).length > 0, run: by => this.sell(by) },
    );
  }

  private green(state: SimState): number { return enclaveOf(state).club.member ? 0 : ROUND.price; }

  /** Time passes in the dark, and then somebody has something to say about it. */
  private after(minutes: number, then: () => void): void {
    pass(this.world, state => advanceMinutes(state, minutes), then);
  }

  // --- Golf ---

  private golf(by: Speaker): void {
    const fee = this.green(this.world.state);
    if (fee) feel(this.world, { cash: -fee });
    this.world.play('golf', {}, result => this.after(ROUND.minutes, () => this.carded(result, by)));
  }

  private carded({ finished, score }: MinigameResult, by: Speaker): void {
    if (!finished) return this.world.shout('We say that it rained, sir. Everybody does.', by.at, by.name);
    const { golf } = enclaveOf(this.world.state);
    const best = golf.best === null || score < golf.best;
    const par = score <= PAR;
    // A second round on the same day is a nice walk, and not a second lesson.
    const xp = didIt(this.world.state, 'round') ? {} : { fitness: 8, charm: par ? 8 : 3 };
    feel(this.world, { fun: par ? 16 : 10, energy: -6, xp }, state => {
      const next = patchEnclave(did(state, 'round'), { golf: { rounds: golf.rounds + 1, best: best ? score : golf.best } });
      return par ? did(next, 'par') : next;
    });
    this.world.toast(`${score} strokes, par ${PAR}`, { text: best ? 'Your best card. Lakhan has kept the pencil.' : `Your best is ${golf.best}.`, icon: 'golf', tone: par ? 'gold' : 'info' });
    converse(this.world, par ? ['Twenty-six years, and I have carried four of those.', '> Which club would you have used at the second?', 'Nobody has ever asked me that, sir.'] : ['The ball had a nice walk, sir. So did we.'], by);
  }

  /** He is not allowed to. Nobody is looking. */
  private lakhan(by: Speaker): void {
    converse(this.world, ['Me? No, sir. It is in the rules. Page two.', '> Is anybody reading page two just now?', '…', 'Hold my cap.'], by, () => {
      this.world.audio.cue('bat-hit', { volume: 0.18, rate: 1.4 });
      this.world.scene.time.delayedCall(900, () => {
        this.world.audio.cue('applause', { volume: 0.12 });
        converse(this.world, ['> It went in. Lakhan. It went in.', 'It did what I have been telling it to do since 1998.', 'Give me the cap. Quickly. My hands are doing something.', '> They are clapping. At the fence. All the gardeners.'], by, () => {
          feel(this.world, { fun: 14, mood: 'happy', xp: { charm: 12 } }, state => did(state, 'lakhan'));
          this.world.toast('Lakhan, in one', { text: 'It is not in the club’s book. It is in everybody else’s.', icon: 'golf', tone: 'gold' });
        });
      });
    });
  }

  // --- Eleven spoons ---

  private dinner(by: Speaker): void {
    const { state } = this.world;
    if (!dressedUp(state) && state.outfit !== 'linen' && !didIt(state, 'jacket')) return converse(this.world, ['Sir will need a jacket. It is not I who minds. It is the chairs.', 'The secretary of the club keeps one behind his door, for emergencies of character.'], by);
    feel(this.world, { cash: -DINNER.price }, now => did(now, 'dinner'));
    this.world.play('dinner', {}, result => this.after(DINNER.minutes, () => this.digest(result, by)));
  }

  private digest({ finished, won, score }: MinigameResult, by: Speaker): void {
    const first = won && !everDid(this.world.state, 'spoons');
    feel(this.world, { hp: 6, energy: 8, fun: won ? 16 : 7, stats: { meals: 1 }, xp: { charm: won ? 8 + Math.round(score / 3) : 4 } }, state => won ? did(state, 'spoons') : state);
    if (!finished) return this.world.shout('Sir has a train. One understands. There is always a train.', by.at, by.name);
    if (first) this.world.toast('Eleven spoons', { text: 'Percival bowed. It was small, and it was real.', icon: 'spoon', tone: 'gold' });
    converse(this.world, won ? ['May I say, sir. I grew up over a laundry. I learnt them from a drawing.', '> It does not show.', 'That is the unkindest and nicest thing that has ever been said to me.'] : ['The table forgives you, sir. It was the wrong table for the soup.', '> I am still hungry.', 'Everybody is. There is a cart behind the ring road. I go on Mondays.'], by);
  }

  // --- The sale ---

  private sale(by: Speaker): void {
    const lots = lotsOn(this.world.state);
    this.world.apply(state => did(state, 'sale'));
    const sold = (id: LotId, price: number): void => this.world.apply(state => winLot(state, id, price));
    this.world.play('auction', { lots, sold }, result => {
      const bought = lots.filter(id => result.extra?.[id]);
      if (!result.finished && !bought.length) return this.world.shout('Do come back when your nose has decided.', by.at, by.name);
      this.after(SALE_MINUTES, () => this.sold(bought, by));
    });
  }

  private sold(bought: LotId[], by: Speaker): void {
    feel(this.world, { fun: 9, xp: { smarts: 5, charm: 3 } }, state => bought.length ? vouch(state, 'gavel') : state);
    if (!bought.length) return converse(this.world, ['You sat beautifully still. I have rarely earned so little from anybody.'], by);
    this.world.toast(bought.map(id => LOTS[id].name).join(', '), { text: 'Yours, for better or worse. Nina buys things back on sale days.', icon: 'gavel', tone: 'gold' });
    converse(this.world, ['A buyer. How lovely. One forgets that they have faces.', 'I shall mention you to the club. They like to hear about people who pay at once.'], by);
  }

  private sell(by: Speaker): void {
    const { lots } = enclaveOf(this.world.state);
    const options: MenuOption[] = (Object.keys(lots) as LotId[]).map(id => ({ id, icon: 'gavel', label: `${LOTS[id].name}, for which you paid ${rupees(lots[id])}` }));
    this.world.menu({ title: 'She puts on a glove. Only one.', options }, id => this.value(id as LotId, lots[id], by), { from: { at: by.at, speaker: by.name } });
  }

  private value(id: LotId, paid: number, by: Speaker): void {
    const { name } = LOTS[id];
    const worth = buyback(id);
    this.world.menu({ title: `${name}. ${rupees(worth)}. ${worth > paid ? 'You have an eye. Or an itch.' : 'You had an itch.'}`, options: [{ id: 'sell', label: `Sell it, ${rupees(worth)}`, icon: 'cash' }] }, () => {
      this.world.apply(state => sellLot(state, id));
      this.world.audio.play('cash');
      this.world.float(`+${rupees(worth)}`, 'good', by.at);
    }, { cancel: 'Keep it. It has grown on you.', from: { at: by.at, speaker: by.name } });
  }
}
