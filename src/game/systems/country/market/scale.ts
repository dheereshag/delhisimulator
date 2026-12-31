import { SPOTS } from '../../../art/country/plan.ts';
import { rupees } from '../../../format.ts';
import { applyEffects } from '../../../life/effects.ts';
import { CROP_IDS, did, didToday, farmOf, type CropId } from '../../../life/farm.ts';
import { openLot } from '../../../life/farm/bidding.ts';
import { canSow, counterPrice, CROPS, fairPrice, inStore, plenty, sell } from '../../../life/farm/crops.ts';
import { counterOpen, ringOpen } from '../../../life/farm/market.ts';
import type { MenuOption } from '../../../types.ts';
import { Matter, spot, type Land } from '../land.ts';
import type { Tractor } from '../tractor.ts';
import { auction } from '../work/ring.ts';

/** The thumb of the state weighs about this much of a load. */
const THUMB = 0.08;
/** Traders remember until bedtime who left them standing. */
const OFFENDED = 0.9;
const TRADERS = ['trader1', 'trader2', 'trader3'] as const;

/** Where sacks become money: one honest price until two, and three men who shout on Wednesdays. */
export class Scale extends Matter {
  constructor(land: Land, private readonly tractor: Tractor) {
    super(land);
    const { x, y } = SPOTS.scale;
    spot(land, 'scale', { x, y: y + 8 }, 34, () => this.scalePrompt(), () => this.weigh());
  }

  private scalePrompt(): string {
    const { state } = this.world;
    if (ringOpen(state)) return 'The traders’ ring';
    return counterOpen(state) ? 'The government scale' : 'Read the price board';
  }

  private board(): string { return CROP_IDS.filter(id => farmOf(this.world.state).store[id] || canSow(this.world.state.day, id)).map(id => `${CROPS[id].name} ₹${counterPrice(this.world.state.day, id)}`).join(', '); }

  private weigh(): void {
    const { state } = this.world;
    if (!counterOpen(state) && !ringOpen(state)) return this.world.speak(`${this.board()}. Government scale from 9 to 2. Traders on Wednesdays from 4.`, 5200);
    if (!inStore(state)) return this.world.speak(ringOpen(state) ? 'Three men, looking at my empty hands with great professional interest.' : 'A government scale, a government clerk, and nothing of mine to put between them.', 3800);
    if (!this.tractor.atScale) return this.world.speak('My sacks are in the shed at Yellowfield. Queenie can bring them. She likes an outing.', 3800);
    const options: MenuOption[] = CROP_IDS.filter(id => farmOf(state).store[id]).map(id => ({ id, label: this.line(id) }));
    this.world.menu({ title: ringOpen(state) ? 'The ring closes round the trolley.' : `One price for everybody. ${this.board()}.`, options }, id => ringOpen(this.world.state) ? this.haggle(id as CropId) : this.counter(id as CropId));
  }

  private line(id: CropId): string {
    const { day, minuteOfDay } = this.world.state;
    const sacks = farmOf(this.world.state).store[id]!;
    const [fair, fixed] = [fairPrice(day, id), counterPrice(day, id)].map(each => Math.round(each * plenty(sacks)));
    const price = ringOpen({ day, minuteOfDay }) ? `worth about ₹${fair} each` : `₹${fixed} each, ${rupees(sacks * fixed)}`;
    const crowd = plenty(sacks) < 1 ? ' · so much of it is cheaper' : '';
    return `${sacks} ${sacks === 1 ? 'sack' : 'sacks'} of ${CROPS[id].name.toLowerCase()} · ${price}${crowd}`;
  }

  private haggle(id: CropId): void {
    const { state } = this.world;
    const traders = TRADERS.map(who => this.folk.borrow(who));
    const home = (): void => TRADERS.forEach(who => this.folk.giveBack(who));
    const fair = Math.round(fairPrice(state.day, id) * plenty(farmOf(state).store[id]!));
    this.works.start(auction(this.world, traders, {
      sacks: farmOf(state).store[id]!, name: CROPS[id].name, fair, lot: openLot(fair, state.day * 5 + CROP_IDS.indexOf(id), didToday(state, 'walked-off') ? OFFENDED : 1),
      sold: price => {
        home();
        this.settle(id, price);
        this.world.apply(next => applyEffects(next, { fun: 6, xp: { charm: 8 } }));
      },
      left: () => {
        home();
        this.world.apply(next => did(next, 'walked-off'));
        this.world.speak('I walked away from the ring. That works once. They will bid lower for the rest of the evening.', 3800);
      },
    }));
  }

  /** The scale is honest. It is the thumb. */
  private counter(id: CropId): void {
    const sacks = farmOf(this.world.state).store[id]!;
    const price = Math.round(counterPrice(this.world.state.day, id) * plenty(sacks));
    if (didToday(this.world.state, 'thumb') || sacks < 3) return this.settle(id, price);
    this.world.apply(state => did(state, 'thumb'));
    this.world.menu({
      title: `The needle stops at ${(sacks * (1 - THUMB)).toFixed(1)} sacks. You brought ${sacks}. There is a thumb on the pan.`,
      options: [
        { id: 'petition', label: `Look at the thumb until it leaves · ${rupees(sacks * price)}` },
        { id: 'argue', label: `Ask what he charges for the thumb, by the kilo · ${rupees(sacks * price)} · +fun` },
        { id: 'cash', label: `Say nothing · ${rupees(sacks * price * (1 - THUMB))}` },
      ],
    }, choice => {
      this.settle(id, choice === 'cash' ? price * (1 - THUMB) : price);
      if (choice === 'argue') this.world.apply(state => applyEffects(state, { fun: 6, xp: { charm: 4 } }));
      this.world.speak(choice === 'cash' ? 'A heavy thumb. It must be all the stamping.' : choice === 'argue' ? 'He laughed. Then he looked round to see whether laughing was allowed.' : 'It went home. We did not discuss it.', 3600);
    }, { cancel: null });
  }

  private settle(id: CropId, price: number): void {
    const before = this.world.state.balanceInr;
    this.world.apply(state => did(sell(state, id, price), 'sold'));
    this.world.float(`+${rupees(this.world.state.balanceInr - before)}`, 'good');
    this.world.audio.cue('coin', { volume: 0.2 });
    if (!inStore(this.world.state)) this.tractor.unload();
  }
}
