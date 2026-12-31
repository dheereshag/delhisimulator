import type { Cue } from '../../audio.ts';
import { rupees } from '../../format.ts';
import { buy, currentOwned, did, didToday, nextKey, type Deal } from '../../life/garage.ts';
import { paintOf } from '../../life/garage/catalogue.ts';
import { exchangeable, slipFor, type SheetView } from '../../life/garage/desk.ts';
import { answer, beginClosing, call, gotAway, openHaggle, point, priceOf, type Haggle, type Move } from '../../life/garage/haggle.ts';
import type { Line, Mark } from '../../life/garage/sheet.ts';
import { gain } from '../../life/skills.ts';
import type { World } from '../world.ts';

export interface Offer {
  /** The same thing under the same circumstances. He goes on where he got up, tea and all. */
  id: string;
  /** Shown over the sheet. */
  title: string;
  shop: string;
  seller: string;
  lines: Line[];
  /** Rupees that are his to give away. */
  room: number;
  greeting: string;
  /** Everything about the thing except what it will cost. */
  goods: Pick<Deal, 'model' | 'paint' | 'from' | 'faults' | 'km'>;
  /** The key of what is now his, or null when he got up without signing. */
  done: (key: string | null) => void;
}

const AGAIN = 'You are back. The pen is where you left it, and so is the price.';

const refusal = (shop: string): string => `refused:${shop}`;

/** Two people and a clipboard. Holds the haggle, and the page shows it. */
export class Desk {
  private offer: Offer | null = null;
  private haggle!: Haggle;
  private stage: SheetView['stage'] = 'reading';
  private trading = false;
  private upFront = 0;
  /** Today’s conversations, by offer. */
  private readonly talks = new Map<string, Haggle>();
  private day = 0;

  constructor(private readonly world: World) {}

  /** A salesman who has been walked out on needs the night to forget it. */
  offended(shop: string): boolean {
    return didToday(this.world.state, refusal(shop));
  }

  open(offer: Offer): void {
    this.offer = offer;
    this.forgetYesterday();
    const before = this.talks.get(offer.id);
    this.haggle = before ? { ...before, said: AGAIN } : openHaggle(offer.lines, offer.room, offer.greeting);
    this.stage = this.haggle.closing ? 'closing' : 'reading';
    this.trading = false;
    this.upFront = 0;
    this.world.occupy(true);
    this.cue('whoosh', 1.3);
    this.show();
  }

  private forgetYesterday(): void {
    const { day } = this.world.state;
    if (day !== this.day) this.talks.clear();
    this.day = day;
  }

  /** Whoever faints or falls asleep over the small print has not signed it. */
  update(): void {
    if (!this.offer || this.world.state.phase === 'exploring') return;
    this.drop();
    this.world.occupy(false);
  }

  command(action: string, arg = ''): boolean {
    if (!action.startsWith('price:')) return false;
    if (this.offer) this.moves[action.slice(6)]?.(arg);
    return true;
  }

  private readonly moves: Record<string, (arg: string) => void> = {
    point: by => this.set(point(this.haggle, Number(by)), 'tick'),
    line: index => this.set({ ...this.haggle, cursor: Number(index) }, 'tick'),
    mark: mark => this.mark(mark as Mark),
    close: () => {
      this.stage = 'closing';
      this.set(beginClosing(this.haggle, Math.random()), 'tap');
    },
    move: move => this.answer(move as Move),
    slip: () => this.turnTo('paying'),
    trade: () => {
      this.trading = !this.trading;
      this.turnTo('paying');
    },
    upfront: amount => {
      this.upFront = Number(amount);
      this.show();
    },
    sign: weeks => this.sign(weeks === 'cash' ? null : Number(weeks)),
    leave: () => this.close(null),
  };

  private mark(mark: Mark): void {
    const before = this.haggle;
    const next = call(before, mark);
    if (next === before) return;
    const saved = priceOf(before) - priceOf(next);
    this.set(next, next.tea < before.tea ? 'slurp' : saved ? 'whoosh' : 'tick');
    if (saved) this.cue('coin', 1.1);
  }

  private answer(move: Move): void {
    const before = this.haggle;
    const next = answer(before, move, Math.random());
    if (next.done === 'gone') this.stage = 'gone';
    this.set(next, next.off > before.off ? 'coin' : next.done === 'gone' ? 'groan' : 'tick');
    if (next.done === 'gone') this.world.apply(state => did(state, refusal(this.offer!.shop)));
  }

  private turnTo(stage: SheetView['stage']): void {
    this.stage = stage;
    this.cue('tap');
    this.show();
  }

  private set(haggle: Haggle, cue: Cue): void {
    this.haggle = haggle;
    this.cue(cue);
    this.show();
  }

  private cue(name: Cue, rate = 1): void {
    this.world.audio.cue(name, { volume: 0.09, rate });
  }

  private show(): void {
    const { offer, haggle, stage, trading, upFront, world } = this;
    if (!offer) return;
    const { title, shop, seller, goods: { model, paint } } = offer;
    const slip = stage === 'paying' ? slipFor(world.state, model, haggle, trading, upFront) : null;
    world.hud({ type: 'pricesheet', view: { title, color: paintOf(model, paint).color, shop, seller, stage, haggle, slip } });
  }

  private sign(weeks: number | null): void {
    const { world, haggle, trading, upFront } = this;
    const { goods } = this.offer!;
    const one = trading ? exchangeable(world.state) : null;
    const key = nextKey(world.state, goods.model);
    const value = slipFor(world.state, goods.model, haggle, trading, 0).exchange?.value ?? 0;
    const before = world.state;
    world.apply(state => buy(state, { ...goods, price: priceOf(haggle), weeks, upFront, exchange: one && { key: one.key, value } }));
    if (world.state.life.garage.nextId === before.life.garage.nextId) return this.cue('error');
    this.parkNext(before.life.garage.current, key);
    const left = gotAway(haggle);
    // Whoever reads the small print gets better at reading people.
    world.apply(state => gain(state, 'charm', haggle.off || haggle.rounds ? 12 : 4));
    this.cue('stamp');
    this.close(key);
    if (left > 0) world.toast('Signed', { text: `The shop kept ${rupees(left)} it could have done without.`, icon: 'pricetag' });
    else world.toast('Signed at the honest price', { text: 'You are going to be talked about at lunch.', tone: 'gold', icon: 'pricetag' });
  }

  /** The one he came on stays with the shop, so the one he uses now stands where he left it. The new one waits for its key. */
  private parkNext(before: string, bought: string): void {
    const { key, at, heading } = currentOwned(this.world.state);
    if (key !== before && key !== bought) this.world.park(at.x, at.y, heading);
  }

  private close(key: string | null): void {
    const { offer, world } = this;
    if (key) this.talks.delete(offer!.id);
    else if (offer) this.talks.set(offer.id, this.haggle);
    this.offer = null;
    world.hud({ type: 'pricesheet', view: null });
    world.occupy(false);
    offer?.done(key);
  }

  /** The scene is going away. */
  drop(): void {
    if (this.offer) this.world.hud({ type: 'pricesheet', view: null });
    this.offer = null;
  }
}
