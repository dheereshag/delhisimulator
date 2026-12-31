import type { Card } from '../../bridge.ts';
import { rupees } from '../../format.ts';
import { OPENING, pitchOf, PRACTICE } from '../../life/stall/gear.ts';
import { beginRush, canOpen, openStall, practised, rushedToday, settleRush } from '../../life/stall/owner.ts';
import { FETCH, fetch, inTheTin, stallOf } from '../../life/stall/trade.ts';
import { stat } from '../../life/stats.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { Spot, World } from '../world.ts';
import { formatClock } from '../../simulation.ts';
import type { Apron } from './apron.ts';
import type { Cart } from './cart.ts';
import { outcomeOf, ownRush } from './shift.ts';
import { COUNTER, siteOf } from './sites.ts';

const TIRED = 12;
const ADMIRE = 2000;
const OPENED: Card = {
  title: 'Your own stall', kicker: 'Open for business', icon: 'stall-cart', tone: 'gold', button: 'Light the stove',
  lines: [
    'One cart, one stove, one blue sheet against the sky. It’s mine, including the wheel that squeaks.',
    'It sells while you stand at it. A helper sells while you are at the office. Milk comes every morning and lasts one day.',
    'P opens the phone. The Stall app has the price, the milk order, helpers and everything you can buy for it.',
  ],
};
const AFTER = [
  'My stall, my kettle, my puddle.', 'Not bad. The person in charge should get a raise. I will ask me.',
  'All those cups, and nobody asked for my manager.', 'For a minute and a half I knew exactly what I was doing. It should be bottled.',
] as const;

/** Why nobody can pour there now, or null. */
export function whyClosed(state: SimState, open: boolean): string | null {
  const stall = stallOf(state);
  const { from, to } = pitchOf(stall);
  if (!open) return `Open from ${formatClock(from * 60)} to ${formatClock(to * 60)}`;
  if (state.life.needs.energy < TIRED) return 'Too tired to pour';
  return stall.milk < 1 ? 'No milk left' : stall.tea < 1 ? 'No tea left' : null;
}

/** E at the stall: buying it, and later everything that is done standing up. The rest is in the phone. */
export class Counter {
  private readonly world: World;
  private readonly cart: Cart;
  private readonly apron: Apron;
  private spot: Spot | null = null;
  private place = '';

  constructor(world: World, cart: Cart, apron: Apron) {
    [this.world, this.cart, this.apron] = [world, cart, apron];
    this.sync();
  }

  /** The spot goes where the stall goes. */
  sync(): void {
    const stall = stallOf(this.world.state);
    if (this.place === stall.spot + stall.owned) return;
    this.place = stall.spot + stall.owned;
    if (this.spot) this.world.removeSpot(this.spot);
    const { at } = siteOf(stall);
    this.spot = this.world.addSpot({
      id: stall.owned ? 'stall-own' : 'stall-pitch', radius: 25, at: { x: at.x + COUNTER.x, y: at.y + COUNTER.y },
      prompt: stall.owned ? 'Work at your stall' : 'Read the board', use: () => stallOf(this.world.state).owned ? this.work() : this.offer(),
    });
  }

  // --- Taking it over ---

  private offer(): void {
    const { state } = this.world;
    const missing = !practised(state) ? `needs ${PRACTICE - stat(state, 'rushes')} more rushes at Raghu’s` : canOpen(state) ? '' : `you have ${rupees(Math.max(0, state.balanceInr))}`;
    const label = `Take it, cart and all · ${rupees(OPENING)}`;
    this.world.menu({
      title: 'Pitch to let. Cart, stove and kettle included. Ask for Raghu’s cousin, or just start pouring.',
      options: [{ id: 'take', label: missing ? `${label} · ${missing}` : label, icon: 'stall-cart', disabled: Boolean(missing) }],
    }, () => this.take(), { cancel: 'Think about it' });
  }

  private take(): void {
    const { world } = this;
    world.pass(openStall, () => {
      if (!stallOf(world.state).owned) return;
      world.audio.play('cash');
      world.audio.cue('applause', { volume: 0.16 });
      // The card waits until he has seen the thing itself.
      world.occupy(true);
      world.scene.time.delayedCall(ADMIRE, () => {
        world.occupy(false);
        world.hud({ type: 'card', card: OPENED });
      });
    });
  }

  // --- Working there ---

  private work(): void {
    const { state } = this.world;
    const stall = stallOf(state);
    const closed = whyClosed(state, this.cart.open);
    const lines: MenuOption[] = [
      { id: 'rush', label: rushedToday(state) ? 'Another rush, for practice · 40 min' : 'Work the rush · tips · 40 min', icon: 'tea', disabled: Boolean(closed) },
      { id: 'stand', label: 'Stand at the counter · 1 h or more', icon: 'stall-cart', disabled: Boolean(closed) },
    ];
    for (const id of ['milk', 'tea'] as const) {
      if (this.cart.open && stall[id] < 20) lines.push({ id, label: `Send for ${id} · ${rupees(FETCH[id])}`, icon: `stall-${id}`, disabled: state.balanceInr < FETCH[id] });
    }
    lines.push({ id: 'phone', label: 'Price, stock and helper', icon: 'stall-price' });
    const cups = Math.round(stall.till.cups);
    const title = closed ?? (cups ? `${cups} ${cups === 1 ? 'cup' : 'cups'} so far, ${rupees(inTheTin(stall))} in the tin. Milk for ${Math.floor(stall.milk)} more.` : `Nothing sold yet. Milk for ${Math.floor(stall.milk)} cups.`);
    this.world.menu({ title, options: lines }, id => this.choose(id), { cancel: 'Leave it' });
  }

  private choose(id: string): void {
    const { world } = this;
    if (id === 'rush') this.rush();
    else if (id === 'phone') world.hud({ type: 'phone', app: 'stall' });
    else if (id === 'milk' || id === 'tea') {
      world.audio.play('cash');
      world.apply(state => fetch(state, id));
    } else this.apron.tieOn();
  }

  private rush(): void {
    const { world } = this;
    const first = !rushedToday(world.state);
    const setup = ownRush(world.state);
    if (first) world.apply(beginRush);
    world.play('rush', { ...setup }, (result) => {
      const outcome = outcomeOf(result);
      const before = stallOf(world.state).till.cups;
      world.apply(state => settleRush(state, outcome, first));
      if (!outcome.finished) return world.speak('I put the lid on and wiped my hands. The queue went on without me.', 3200);
      const more = Math.round(stallOf(world.state).till.cups - before);
      if (first) {
        world.audio.play('cash');
        world.float(`+${rupees(outcome.tips)} tips${more > 0 ? ` · ${more} more cups in the tin` : ''}`, 'good');
      }
      world.speak(AFTER[outcome.stars], 3600);
    });
  }
}
