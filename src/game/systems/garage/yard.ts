import { rupees } from '../../format.ts';
import { didToday, ownedBy } from '../../life/garage.ts';
import { modelOf } from '../../life/garage/catalogue.ts';
import { LOOKS, type LookId } from '../../life/garage/faults.ts';
import { arrears, payArrears, type Loan } from '../../life/loans.ts';
import { lookAt, LOOK_IDS } from '../../life/garage/used.ts';
import { isYardDay, lotTitle, nextYardDay, YARD, yardLots, type Lot, type RivalId } from '../../life/garage/yard.ts';
import { PLACES } from '../../places.ts';
import { formatClock } from '../../simulation.ts';
import type { Point, World } from '../world.ts';
import { Auction } from './auction.ts';
import { stand, type PersonId } from './people.ts';
import { Clutter, Standing } from './props.ts';

type Image = Phaser.GameObjects.Image;
const BAYS: readonly Point[] = [[1851, 1962], [1919, 1962], [1851, 2010], [1919, 2010], [1987, 2010], [2055, 2010]].map(([x, y]) => ({ x, y }));
const SEEN_FROM = 640;
/** Where everybody stands on the day, and Bhushan above them all. */
const HAMMER = { x: 2066, y: 1936 } as const;
const CROWD: Record<RivalId, readonly (readonly [PersonId, number, number])[]> = {
  mohinder: [['mohinder', 1978, 1950]], firoz: [['firoz', 2004, 1964]], couple: [['wife', 2030, 1968], ['husband', 2044, 1970]],
};
const LOOKS_EACH = 3;

/** Behind the green fence, where things wait for somebody to pay. Every second Saturday, somebody does. */
export class Yard {
  private readonly clutter: Clutter;
  private readonly auction: Auction;
  private drawn = '';
  private lots: Lot[] = [];
  private readonly looked = new Map<string, LookId[]>();
  private shown: Image[] = [];
  private bhushan: Image | null = null;

  constructor(private readonly world: World, private readonly won: (key: string) => void) {
    this.clutter = new Clutter(world);
    this.auction = new Auction(world, won);
  }

  private get today(): boolean {
    const { day, minuteOfDay } = this.world.state;
    return isYardDay(day) && minuteOfDay >= YARD.opens && minuteOfDay < YARD.closes;
  }

  private get seized(): Loan[] {
    return this.world.state.life.loans.active.filter(({ asset, auctionDay }) => asset && auctionDay !== null && ownedBy(this.world.state, asset));
  }

  update(dt: number): void {
    if (this.auction.running) return this.auction.update(dt);
    const { player, state } = this.world;
    const { rect: [left, top, w, h] } = PLACES.yard;
    if (Math.hypot(player.x - left - w / 2, player.y - top - h / 2) > SEEN_FROM) return;
    const sign = [state.day, this.today, this.seized.map(({ asset }) => asset).join()].join('|');
    if (sign === this.drawn) return;
    this.drawn = sign;
    this.build();
  }

  private build(): void {
    this.clutter.clear();
    const { state } = this.world;
    const over = didToday(state, 'auction');
    this.lots = this.today && !over ? yardLots(state, state.day) : yardLots(state).filter(({ mine }) => mine);
    this.shown = this.lots.map((lot, i) => this.stand(lot, BAYS[i]));
    this.clutter.spot({ id: 'yard-sign', prompt: () => this.today ? null : 'Read the gate', radius: 30, at: PLACES.yard.door, use: () => this.readGate() });
    if (this.today) this.gather();
  }

  private readGate(): void {
    const { day } = this.world.state;
    const next = isYardDay(day) && this.world.state.minuteOfDay < YARD.closes ? day : nextYardDay(day + Number(isYardDay(day)));
    const when = next === day ? `Today at ${formatClock(YARD.opens)}` : `${next - day === 1 ? 'Tomorrow' : `In ${next - day} days`}, on Saturday at ${formatClock(YARD.opens)}`;
    this.world.speak(`Public auction. ${when}. Somebody has written under it: “Everything here was somebody’s good news.”`, 5600);
  }

  private stand(lot: Lot, at: Point): Image {
    const { clutter, world } = this;
    const image = clutter.image(new Standing(world, lot.model, lot.paint, at, Math.PI * 0.12).image);
    const wide = modelOf(lot.model).wheels === 4 ? 44 : 20;
    clutter.wall(at.x - wide / 2, at.y - 7, wide, 12);
    const { name } = modelOf(lot.model);
    clutter.spot({ id: `lot-${lot.id}`, prompt: lot.mine ? `Your ${name}` : `Lot ${this.lots.indexOf(lot) + 1}, ${name}`, radius: wide / 2 + 16, at, use: () => lot.mine ? this.visit(lot) : this.look(lot, `${lotTitle(lot)}. ${lot.owners === 1 ? 'One owner' : `${lot.owners} owners`}. Sold as it stands, for as long as it stands.`) });
    return image;
  }

  // --- His own, behind a rope ---

  private visit(lot: Lot): void {
    const { world } = this;
    const loan = this.seized.find(({ asset }) => asset === lot.mine);
    if (!loan) return;
    const owed = arrears(loan);
    world.menu({
      title: `It is parked straighter than you ever parked it. There is a number on the windscreen in chalk. ${lot.glovebox}`,
      options: [{ id: 'pay', label: `Pay what is overdue and drive it home, ${rupees(owed)}`, icon: 'bank', disabled: world.state.balanceInr < owed }],
    }, () => {
      world.apply(state => payArrears(state, loan.id));
      world.audio.cue('stamp');
      this.won(lot.mine!);
    }, { cancel: 'Put a hand on the roof, and go' });
  }

  // --- The day itself ---

  private look(lot: Lot, title: string): void {
    const seen = this.looked.get(lot.id) ?? [];
    const options = seen.length < LOOKS_EACH ? LOOK_IDS.filter(id => !seen.includes(id)).map(id => ({ id, label: LOOKS[id], icon: id === 'paint' ? 'magnet' as const : 'spanner' as const })) : [];
    if (!options.length) return this.world.speak(`${title} In the glovebox: ${lot.glovebox}`, 6500);
    this.world.menu({ title, options }, id => {
      this.looked.set(lot.id, [...seen, id as LookId]);
      const { words, faults } = lookAt(lot, id as LookId);
      this.world.audio.cue(faults.length ? 'clank' : 'tick', { volume: 0.07 });
      this.look(lot, words);
    }, { cancel: 'Next one' });
  }

  private gather(): void {
    const { clutter, world } = this;
    this.bhushan = clutter.image(stand(world, 'bhushan', HAMMER));
    this.bhushan.setDepth(HAMMER.y + 30);
    const crowd = Object.fromEntries(Object.entries(CROWD).map(([id, people]) => [id, people.map(([person, x, y]) => clutter.image(stand(world, person, { x, y })).setFrame(9))])) as Record<RivalId, Image[]>;
    clutter.spot({ id: 'bhushan', prompt: 'Take a number', radius: 44, at: { x: HAMMER.x - 10, y: HAMMER.y + 34 }, speaker: 'Bhushan', use: () => this.register(crowd) });
  }

  private register(crowd: Record<RivalId, Image[]>): void {
    const { world } = this;
    const { balanceInr, minuteOfDay } = world.state;
    if (didToday(world.state, 'auction')) return world.speak('"All sold, sir. Two Saturdays. Bring sadness, bring cash."', 3600);
    const early = Math.max(0, YARD.hammer - minuteOfDay);
    const poor = balanceInr < YARD.deposit;
    world.menu({
      title: `"${rupees(YARD.deposit)} to hold a number, back in your hand when you leave. ${early ? `We start at ${formatClock(YARD.hammer)}. Look under things first.` : 'We are starting.'} The hammer is final. My wife also says I am final."`,
      options: [{ id: 'sit', label: poor ? `Needs ${rupees(YARD.deposit)} in your pocket` : early ? `Hold a number and wait ${Math.ceil(early)} min` : 'Hold a number', icon: 'gavel', disabled: poor }],
    }, () => this.auction.start(this.lots, early, { hammer: this.bhushan!, crowd, lots: this.shown }, () => { this.drawn = ''; }));
  }

  destroy(): void {
    this.auction.destroy();
    this.clutter.clear();
  }
}
