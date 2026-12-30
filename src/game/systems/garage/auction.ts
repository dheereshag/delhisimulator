import { rupees } from '../../format.ts';
import { did, nextKey, patchOwned, receive } from '../../life/garage.ts';
import { modelOf } from '../../life/garage/catalogue.ts';
import { beat, hammerTotal, isNearly, lotTitle, nextBid, openSale, raise, RIVALS, stillIn, type Lot, type RivalId, type Sale } from '../../life/garage/yard.ts';
import { sellSeized } from '../../life/loans.ts';
import { kerbBeside } from '../../life/garage/kerb.ts';
import { PLACES } from '../../places.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { World } from '../world.ts';

type Image = Phaser.GameObjects.Image;
interface Cast { hammer: Image; crowd: Record<RivalId, Image[]>; lots: Image[] }

/** Seconds between two breaths of the auctioneer. He is quick between other people, and takes his time over somebody’s own car. */
const BEAT = 1.15;
const QUICK = 0.6;
const SLOWLY = 1.7;
const BETWEEN = 3;

const GOING = ['', 'Going once', 'Going twice', 'Last word'];
const CHANT = [
  'Look at the tyres, do not look at the tyres.', 'It started this morning. I heard it from the gate.', 'You will tell your children. You will tell them on the way home in it.',
  'Who is breathing? Somebody is breathing at a higher number.', 'I have a wife, a mother-in-law and a whole fence of these. Help me.', 'It has four corners, sir. In this yard that is a feature.',
  'The gentleman at the back is scratching his ear. Is that an ear, or is that a bid?', 'Do not think. Thinking is on Sundays.',
];

/** Bhushan, his hammer, and four people pretending not to want something. */
export class Auction {
  private lots: Lot[] = [];
  private cast: Cast | null = null;
  private sale: Sale | null = null;
  private index = 0;
  private next = 0;
  private note = '';
  /** He has put his number up for this one. */
  private keen = false;
  private readonly prizes: string[] = [];
  private closed: () => void = () => {};

  constructor(private readonly world: World, private readonly won: (key: string) => void) {
    const keyboard = world.scene.input.keyboard!;
    for (const key of ['E', 'SPACE', 'ENTER']) keyboard.on('keydown-' + key, this.onRaise, this);
    keyboard.on('keydown-N', this.onSkip, this).on('keydown-ESC', this.onLeave, this);
  }

  get running(): boolean {
    return this.cast !== null;
  }

  start(lots: Lot[], wait: number, cast: Cast, closed: () => void): void {
    const { world } = this;
    world.occupy(true);
    const begin = (): void => {
      Object.assign(this, { lots, cast, closed, index: -1, sale: null, next: 0.4, note: 'E raises your number. N lets this one go. Esc puts the number down for good.' });
      this.prizes.length = 0;
      // The hammer falls once for every lot, also for people who close the game and come back.
      world.apply(state => did(state, 'auction'));
      world.audio.cue('bell', { volume: 0.12 });
    };
    if (wait < 1) return begin();
    world.pass(state => advanceMinutes(state, wait), begin);
  }

  update(dt: number): void {
    if (this.world.state.phase !== 'exploring') return this.close();
    this.next -= dt;
    if (this.next <= 0) this.advance();
    this.show();
  }

  private advance(): void {
    if (!this.sale || this.sale.sold) return this.bringOut();
    const before = this.sale;
    this.sale = beat(before, Math.random());
    this.next = this.pace;
    const { leader, bid, going, sold } = this.sale;
    if (sold) return this.fall();
    if (bid !== before.bid || leader !== before.leader) return this.rival(leader as RivalId);
    this.note = going === 1 ? `“${CHANT[Math.floor(Math.random() * CHANT.length)]}”` : this.tell();
    this.world.audio.cue('tick', { volume: 0.08, rate: 0.8 + going * 0.2 });
    this.nod(this.cast!.hammer);
  }

  private get pace(): number {
    const { sale } = this;
    return !sale ? BEAT : sale.lot.mine ? SLOWLY : sale.leader && !sale.going && !this.keen ? QUICK : BEAT;
  }

  private bringOut(): void {
    const lot = this.lots[++this.index];
    if (!lot) return this.end();
    this.keen = false;
    this.sale = openSale(lot, () => Math.random());
    this.next = this.pace * 2;
    const { world, cast } = this;
    world.audio.cue('whoosh');
    this.nod(cast!.lots[this.index]);
    this.note = lot.mine ? `“${modelOf(lot.model).name}. One owner. He looked after it.” You know the dent. You know what was playing when it got it.` : `“${lotTitle(lot)}! Who starts me?” In the glovebox: ${lot.glovebox}`;
  }

  private rival(id: RivalId): void {
    this.world.audio.cue('pop', { volume: 0.09, rate: 0.8 });
    this.hop(this.cast!.crowd[id]);
    this.note = `${RIVALS[id].name}: ${rupees(this.sale!.bid)}. ${this.tell()}`;
  }

  /** Something, or somebody, everybody should be looking at. */
  private nod(image: Image): void {
    this.world.scene.tweens.add({ targets: image, scale: 1.12, duration: 130, yoyo: true });
  }

  private hop(people: Image[]): void {
    this.world.scene.tweens.add({ targets: people, y: '-=5', duration: 110, yoyo: true });
  }

  /** What their hands say. Whoever has gone quiet is one step from the door. */
  private tell(): string {
    const { sale } = this;
    const keen = stillIn(sale!);
    if (!keen.length) return sale!.leader === 'you' ? 'Nobody is looking at you. Everybody is looking at you.' : 'Nobody else moves.';
    return keen.slice(0, 2).map(id => {
      const { name, eager, nearly } = RIVALS[id];
      return `${name} ${isNearly(sale!, id) ? nearly : eager}.`;
    }).join(' ');
  }

  private onRaise(event: KeyboardEvent): void {
    const { sale, world } = this;
    if (!this.cast || !sale || event.repeat || sale.sold || sale.leader === 'you') return;
    if (world.state.balanceInr < hammerTotal(nextBid(sale))) {
      this.note = 'Your pocket shakes its head. The next number is more than you have.';
      return world.audio.cue('error');
    }
    this.sale = raise(sale);
    this.keen = true;
    this.next = this.pace;
    world.audio.cue('pop', { volume: 0.12, rate: 1.25 });
    this.hop([world.player]);
    this.note = this.sale.nerve > sale.nerve ? 'On the last word. The young couple look at each other. That cost them something.' : 'Your number is up. It weighs nothing, and you can feel all of it.';
  }

  /** Whoever does not want this one looks at the next, and the others settle it between them. */
  private onSkip(event: KeyboardEvent): void {
    if (!this.cast || !this.sale || event.repeat || this.sale.sold || this.sale.leader === 'you') return;
    while (!this.sale.sold) this.sale = beat(this.sale, Math.random());
    this.fall();
  }

  private onLeave(): void {
    if (this.cast && this.sale?.leader !== 'you') this.end();
  }

  private fall(): void {
    const { world, sale } = this;
    const { lot, leader, bid } = sale!;
    world.audio.cue('stamp', { volume: 0.2 });
    world.scene.cameras.main.shake(90, 0.003);
    this.next = BETWEEN;
    const image = this.cast!.lots[this.index];
    if (leader) world.scene.tweens.add({ targets: image, alpha: 0, duration: 700, onComplete: () => image.setVisible(false) });
    if (lot.mine && leader) world.apply(state => sellSeized(state, lot.mine!, bid));
    if (leader === 'you') return this.take(lot, bid);
    this.note = leader ? `Sold to ${RIVALS[leader].name.replace(/^The/, 'the')} for ${rupees(bid)}. ${leader === 'couple' ? '“It is ours? It is ours!”' : '“Put it with the others.”'}` : 'No sale. It goes back to the fence.';
  }

  private take(lot: Lot, bid: number): void {
    const { world } = this;
    const key = nextKey(world.state, lot.model);
    const { heading, ...at } = kerbBeside(PLACES.yard, this.prizes.length);
    world.apply(state => patchOwned(receive({ ...state, balanceInr: state.balanceInr - hammerTotal(bid) }, { ...lot, price: bid, from: 'yard' }), key, { at, heading }));
    this.prizes.push(key);
    world.audio.cue('cheer', { volume: 0.12 });
    this.note = `Yours, for ${rupees(hammerTotal(bid))} with the yard’s share and the papers. ${lot.mine ? 'Welcome back.' : ''}`;
  }

  private show(): void {
    const { sale, world, note } = this;
    if (!this.cast) return;
    const shout = !sale ? undefined : sale.sold ? sale.leader === 'you' ? 'YOURS' : 'SOLD' : GOING[sale.going] || undefined;
    world.hud({ type: 'minigame', view: {
      title: sale ? `Lot ${this.index + 1} of ${this.lots.length}: ${modelOf(sale.lot.model).name}` : 'The yard',
      stats: sale ? [[sale.leader === 'you' ? 'You' : sale.leader ? RIVALS[sale.leader].name.split(/,| from/)[0] : 'Opens at', rupees(sale.bid)], ['E bids', rupees(nextBid(sale))], ['N', 'Next lot'], ['In your pocket', rupees(world.state.balanceInr)]] : [],
      shout, tone: sale?.leader === 'you' ? 'good' : 'gold', hint: note,
    } });
  }

  private close(): void {
    const { closed, world } = this;
    this.cast = this.sale = null;
    world.hud({ type: 'minigame', view: null });
    world.occupy(false);
    closed();
  }

  private end(): void {
    const { world, prizes } = this;
    world.apply(state => advanceMinutes(state, 20));
    this.close();
    const prize = prizes.splice(0).at(-1);
    if (prize) this.won(prize);
    else world.speak('Everybody folds their numbers. Somebody’s mirror still has a flower on it.', 4200);
  }

  destroy(): void {
    const { keyboard } = this.world.scene.input;
    for (const key of ['E', 'SPACE', 'ENTER']) keyboard?.off('keydown-' + key, this.onRaise, this);
    keyboard?.off('keydown-N', this.onSkip, this).off('keydown-ESC', this.onLeave, this);
    if (this.cast) this.world.hud({ type: 'minigame', view: null });
  }
}
