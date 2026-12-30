import { rupees } from '../../format.ts';
import { did, didIt, enclaveOf, isJacketDay } from '../../life/enclave.ts';
import {
  assetOf, beginSuit, buyInParts, buyPiece, copiesWorn, fit, FITTINGS, fittingToday, hasPiece, inWardrobe, LANE_SUIT, ON_LOAN, PIECES, priceOf, type PieceId,
} from '../../life/enclave/wardrobe.ts';
import { applyEffects, affords } from '../../life/effects.ts';
import { buyOnLoan, quotes } from '../../life/loans.ts';
import type { IconId } from '../../art/icons.ts';
import type { MenuOption, OutfitId, SimState } from '../../types.ts';
import type { World } from '../world.ts';
import type { Rooms } from './rooms.ts';
import { converse, wear, type Speaker } from './script.ts';
import { sewsForHim } from './stories/label.ts';
import type { Who } from './stories/types.ts';
import type { Talk } from './talk.ts';

const PODIUM = { x: 340, y: 176 } as const;
/** From the front, the left, behind, the right, and the front again. */
const VIEWS = [0, 6, 3, 9, 0] as const;
const RACK = ['linen', 'evening', 'tracksuit'] as const satisfies readonly PieceId[];

/** What is said to him once it is his. */
const SOLD: Record<PieceId, readonly string[]> = {
  suit: ['There. Now you have to learn to sit down in it.'],
  linen: ['It creases. That is how they know.', '> Who?', 'Everybody who can afford the creases.'],
  evening: ['For evenings, sir. By day it becomes a statement.'],
  tracksuit: ['It is not for running. Please do not run in it.', '> What is it for?', 'For having been running.'],
  shoes: ['They will hurt for a week. After that, sir, it is the other shoes that hurt.'],
  watch: ['Nine o’clock, sir. It is always worth hearing it from something that cost this much.'],
  perfume: ['Two drops. Three is a merger.'],
};

const PIECE_ICON: Partial<Record<PieceId, IconId>> = { shoes: 'shoe', watch: 'wristwatch', perfume: 'perfume' };

/** Each fitting has its scene. The same pins, in two very different rooms. */
const SESSIONS: Record<'shop' | 'lane', readonly (readonly string[])[]> = {
  shop: [
    ['Stand up straight. No. That is how you stand when somebody is measuring you. Stand as you stand.', 'One shoulder is lower. You carry something on the right.', '> A delivery bag.', 'We shall not hide it. We shall make it look like a decision.'],
    ['Breathe out. Not all of it.', 'You are thinking about the price. It is pulling the back.', '> How do you know?', 'Everybody has the same crease.'],
    ['Do not look at the mirror yet. Now.', 'Well?', '> He looks as if he knows where he is going.', 'That is the lining. It takes two weeks, and nobody ever sees it.'],
  ],
  lane: [
    ['Arms up. Hold these pins. If you drop one we both stay here until it is found.', 'Your father has the same shoulders. I made his wedding coat. He also asked whether it could be cheaper.'],
    ['It will look wrong today. The second fitting always looks wrong. It is like the middle of a story.', 'Shabnam says that you look like a bank. She means it kindly.'],
    ['Come, stand under the bulb. Everybody be quiet. Kanta, please, be nearly quiet.', '> It fits.', 'Naturally it fits. It was cut by somebody who has seen you run for the water.', 'Now go and be looked at. And bring it back if it rains.'],
  ],
};

const EXPERTS: readonly Who[] = ['ambika', 'watchman', 'nina', 'percival'];
const SPOTTED: Record<PieceId, string> = {
  suit: 'VALERIEN. With an E. How brave.', linen: 'What charming linen. From the front.', evening: 'One of those buttons is a drawing.', tracksuit: 'Your stripe is coming off, sir. No, leave it. It is trying to escape.',
  shoes: 'Two left feet. I had only heard the expression.', watch: 'It has just struck nine, sir. It is a quarter past two.', perfume: 'Ah. New Money. One can hear it from the door.',
};

/** Clothes that are looked at, tried on, pinned, paid for, or none of these. */
export class Shopping {
  /** What he came in with, while he has something on that is not his. */
  private own: OutfitId | null = null;

  constructor(private readonly world: World, private readonly talk: Talk, private readonly rooms: Rooms) {
    const inHand = (state: SimState, maker: 'shop' | 'lane'): boolean => enclaveOf(state).suit?.maker === maker;
    talk.offer(
      { id: 'rack', who: 'ambika', label: () => 'Try something on', run: by => this.rack(by) },
      { id: 'suit', who: 'ambika', icon: 'scissors', label: state => `Have a suit made, ${rupees(priceOf(state, 'suit'))}`, when: state => !enclaveOf(state).suit && hasPiece(state, 'suit') !== 'real', run: by => this.order(by) },
      { id: 'fitting', who: 'ambika', icon: 'scissors', label: state => `Fitting ${enclaveOf(state).suit!.fitting + 1} of ${FITTINGS}`, when: state => inHand(state, 'shop') && fittingToday(state), run: by => this.fitting(by) },
      { id: 'lanesuit', who: 'qadir', icon: 'scissors', label: () => `Order a suit, ${rupees(LANE_SUIT)}`, when: state => sewsForHim(state) && !enclaveOf(state).suit && hasPiece(state, 'suit') !== 'real', run: by => this.orderAtHome(by) },
      { id: 'lanefit', who: 'qadir', icon: 'scissors', label: state => `Fitting ${enclaveOf(state).suit!.fitting + 1} of ${FITTINGS}`, when: state => inHand(state, 'lane') && fittingToday(state) && isJacketDay(state.day), run: by => this.fitting(by) },
      { id: 'shoes', who: 'shopgirl', icon: 'shoe', label: state => `Hand-stitched shoes, ${rupees(priceOf(state, 'shoes'))}`, when: state => hasPiece(state, 'shoes') !== 'real', run: by => this.price('shoes', by) },
      { id: 'watch', who: 'watchman', icon: 'wristwatch', label: state => `The Meridian, ${rupees(priceOf(state, 'watch'))}`, when: state => hasPiece(state, 'watch') !== 'real', run: by => this.price('watch', by) },
    );
    talk.first = (who, by) => this.notice(who, by);
    this.counterOfAir();
  }

  // --- Off the rack ---

  private rack(by: Speaker): void {
    const { state } = this.world;
    const options: MenuOption[] = RACK.map(id => ({ id, icon: id, label: `${PIECES[id].label}, ${hasPiece(state, id) === 'real' ? 'yours' : rupees(priceOf(state, id))}`, disabled: hasPiece(state, id) === 'real' }));
    this.world.menu({ title: 'Take whatever speaks to you. Most of it whispers.', options }, id => this.wear(id as PieceId & OutfitId, by), { from: { at: by.at, speaker: by.name } });
  }

  private wear(id: PieceId & OutfitId, by: Speaker): void {
    this.own ??= this.world.state.outfit;
    this.mount();
    wear(this.world, id);
    this.turnRound();
    this.world.audio.cue('whoosh', { volume: 0.08, rate: 1.3 });
    converse(this.world, ['> …', 'Turn round. Slowly. Yes.'], by, () => this.price(id, by));
  }

  /** Up on the little round table, where everybody looks like a cake. */
  private mount(): void {
    const { x, y } = this.rooms.spotAt(PODIUM);
    if (this.rooms.room === 'valerian') this.world.teleport(x, y);
  }

  /** Slowly, so that all of it is seen, including by him. */
  private turnRound(): void {
    const { player, scene } = this.world;
    let step = 0;
    scene.time.addEvent({ delay: 300, repeat: VIEWS.length - 1, callback: () => { player.setFrame(VIEWS[step++]); } });
  }

  /** Whatever he has on that is not his goes back on the rack. */
  undress(): void {
    const { own } = this;
    this.own = null;
    const { state } = this.world;
    if (!inWardrobe(state, state.outfit)) wear(this.world, own && inWardrobe(state, own) ? own : 'casual');
  }

  // --- Paying ---

  private price(id: PieceId, by: Speaker): void {
    const { state } = this.world;
    const price = priceOf(state, id);
    this.world.menu({ title: `${PIECES[id].label}. ${rupees(price)}, and worth every one of them.`, options: [
      { id: 'buy', label: `Buy it, ${rupees(price)}`, icon: PIECE_ICON[id] ?? 'cash', disabled: !affords(state, { cash: -price }) }, ...this.instalments(id, price),
    ] }, choice => this.pay(id, choice, by), { cancel: 'Put it back, gently', onCancel: () => this.undress(), from: { at: by.at, speaker: by.name } });
  }

  private instalments(id: PieceId, price: number): MenuOption[] {
    if (price < ON_LOAN || hasPiece(this.world.state, id) === 'real') return [];
    return quotes(this.world.state, 'goods', price).map(({ weeks, down, emi, refusal }) => ({
      id: `weeks-${weeks}`, icon: 'bank', disabled: !!refusal, label: refusal ? `${weeks} weeks. ${refusal}` : `${rupees(down)} now, ${rupees(emi)} a week for ${weeks} weeks`,
    }));
  }

  private pay(id: PieceId, choice: string, by: Speaker): void {
    const before = this.world.state;
    this.world.apply(state => choice === 'buy' ? buyPiece(state, id) : buyInParts(state, id, Number(choice.slice(6))));
    if (this.world.state === before) return this.undress();
    this.own = null;
    this.world.audio.play('cash');
    this.world.toast(PIECES[id].label, { text: PIECES[id].wear === 'outfit' ? 'Yours. It hangs at home with the others.' : 'Yours. You wear it from now on.', icon: PIECE_ICON[id] ?? 'orchid', tone: 'gold' });
    converse(this.world, SOLD[id], by);
  }

  // --- Three fittings ---

  private order(by: Speaker): void {
    const { state } = this.world;
    const price = priceOf(state, 'suit');
    this.world.menu({ title: 'Three fittings, on three days. One negotiates with a suit.', options: [
      { id: 'buy', label: `Pay ${rupees(price)}`, icon: 'cash', disabled: !affords(state, { cash: -price }) }, ...this.instalments('suit', price),
    ] }, choice => this.commission(choice, price, by), { from: { at: by.at, speaker: by.name } });
  }

  private commission(choice: string, price: number, by: Speaker): void {
    const paid = (state: SimState): SimState => choice === 'buy'
      ? applyEffects(state, { cash: -price })
      : buyOnLoan(state, { kind: 'goods', price, weeks: Number(choice.slice(6)), label: PIECES.suit.label, asset: assetOf('suit') });
    const before = this.world.state;
    this.world.apply(state => {
      const next = paid(state);
      return next === state ? state : beginSuit(next, 'shop');
    });
    if (this.world.state !== before) this.fitting(by);
  }

  private orderAtHome(by: Speaker): void {
    if (!affords(this.world.state, { cash: -LANE_SUIT })) return converse(this.world, ['Bring half when you have half. No. Bring all of it when you have all of it. Half makes me sad.'], by);
    this.world.audio.play('cash');
    this.world.apply(state => beginSuit(applyEffects(state, { cash: -LANE_SUIT }), 'lane'));
    this.fitting(by);
  }

  fitting(by: Speaker): void {
    const { suit } = enclaveOf(this.world.state);
    if (!suit) return;
    const [first, ...rest] = SESSIONS[suit.maker][suit.fitting];
    const last = suit.fitting + 1 === FITTINGS;
    this.mount();
    converse(this.world, [first], by, () => this.talk.hands.start({
      work: { verb: 'balance', seconds: 4 + suit.fitting }, done: how => converse(this.world, [...(how === 'spoilt' ? ['That was a pin. Now you know where it was.'] : []), ...rest], by, () => this.stitched(last)),
    }));
  }

  private stitched(last: boolean): void {
    this.world.audio.cue('whoosh', { volume: 0.08, rate: 1.3 });
    if (last) this.reveal();
    else this.world.apply(fit);
    if (last) this.world.toast('The suit', { text: 'Made for you, over three days. It hangs differently because you do.', icon: 'scissors', tone: 'gold' });
    else this.world.toast('Chalk and pins', { text: 'The next fitting is tomorrow, or whenever the cloth has calmed down.', icon: 'scissors' });
  }

  private reveal(): void {
    wear(this.world, 'suit', fit);
    this.turnRound();
    this.world.audio.cue('level-up', { volume: 0.1 });
  }

  // --- The third counter ---

  private counterOfAir(): void {
    const at = { x: 430, y: 152 };
    this.rooms.add(
      { room: 'arcade', id: 'scent', at, prompt: state => hasPiece(state, 'perfume') === 'real' ? null : `Perfume, Old Money, ${rupees(priceOf(state, 'perfume'))}`, use: () => this.price('perfume', this.sign(at)) },
      { room: 'arcade', id: 'sample', at: { x: 462, y: 154 }, radius: 16, prompt: state => didIt(state, 'sample') ? null : 'Try the sample, which is free', use: () => this.sample() },
    );
  }

  /** The counter has no girl on it. It has a card that talks like one. */
  private sign({ x, y }: { x: number; y: number }): Speaker {
    return { name: 'The card on the counter', at: this.rooms.spotAt({ x, y: y - 24 }) };
  }

  private sample(): void {
    this.world.audio.cue('pop', { volume: 0.08, rate: 1.6 });
    this.world.apply(state => did(applyEffects(state, { fun: 3 }), 'sample'));
    this.world.speak('I smell like somebody’s uncle who won a court case.', 3600);
  }

  // --- Those who can tell ---

  /** Four people in the city know a copy when they see one. They mention it once a day, and never twice. */
  private notice(who: Who, by: Speaker): boolean {
    const [copy] = copiesWorn(this.world.state);
    if (!copy || !EXPERTS.includes(who) || didIt(this.world.state, 'spotted')) return false;
    this.world.apply(state => did(state, 'spotted'));
    this.world.shout(SPOTTED[copy], by.at, by.name, 4200);
    return true;
  }
}
