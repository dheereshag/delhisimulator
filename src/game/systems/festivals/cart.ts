import type { FestivalId } from '../../calendar.ts';
import { rupees } from '../../format.ts';
import type { IconId } from '../../art/icons.ts';
import { carries, keepsake, pack, pay, settleTab } from '../../life/festivals.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { Party } from './party.ts';

/** On the pavement, between the tuition centre and the masks, where the lane meets the road. */
export const CART = { x: 237, y: 326 } as const;
const HOURS = [8, 21.5] as const;

interface Ware {
  /** Goes into "First I need …" as it is. */
  label: string;
  /** The same in a word, for the list. */
  goods?: string;
  price: number;
  icon: IconId;
  says: string;
  /** Only on these days, counted from the festival. */
  when?: readonly [from: number, to: number];
  /** How many there are in it, when it is more than one. */
  count?: number;
  /** Kept for good, and sold once. */
  keep?: boolean;
}

/** What a festival needs, sold by the same man with a different canopy every week. */
const WARES = {
  string: { label: 'a string of lights', goods: 'lights', price: 120, icon: 'festival-lamp', says: '"Forty bulbs. Thirty-nine of them guaranteed."', when: [-3, 0] },
  steel: { label: 'a steel spoon', price: 90, icon: 'fest-steel', says: '"Today everybody buys metal, for luck. A car is also metal. But a spoon is luckier, per kilo."', when: [-2, -2], keep: true },
  sweets: { label: 'three boxes of sweets', goods: 'sweets', price: 240, icon: 'fest-box', says: '"Three boxes. Whatever you give away today comes back by nine. That is not magic, that is this street."', when: [-1, 0], count: 3 },
  crackers: { label: 'a box of green crackers', goods: 'crackers', price: 150, icon: 'fest-rocket', says: '"Green ones, licensed. Less smoke, less noise, and I sleep better."', when: [-1, 0] },
  flour: { label: 'a sack of flour', goods: 'flour', price: 80, icon: 'fest-bread', says: '"For the big kitchen? Then it is the good flour. Same price."' },
  peanuts: { label: 'a bag of peanuts', goods: 'peanuts', price: 40, icon: 'fest-peanuts', says: '"Half for the fire, half for you. Do not mix up which half is hot."' },
  powder: { label: 'four bags of colour powder', goods: 'colours', price: 60, icon: 'fest-colour', says: '"From flowers. You can eat it. I have. By accident. For ten years."' },
  cap: { label: 'a Lane No. 9 cap', price: 90, icon: 'fest-cup', says: '"One size fits nobody. Very popular."', keep: true },
  chalk: { label: 'a bag of chalk', goods: 'chalk', price: 20, icon: 'fest-chalk', says: '"For the line? Make it straight this year. Last year both umpires fell off it."', when: [-3, -1] },
  noodles: { label: 'fine noodles for the pot', goods: 'noodles', price: 70, icon: 'fest-noodles', says: '"For Imran’s mother? She will say they are the wrong ones. They are the ones she asked for."' },
  envelopes: { label: 'five green envelopes', goods: 'envelopes', price: 100, icon: 'fest-envelope', says: '"With a new ten-rupee note in each. I ironed them."', when: [-1, 0] },
  letters: { label: 'a box of tin letters', goods: 'a present', price: 180, icon: 'fest-thread', says: '"All twenty-six, for a sister? Check the box. Somebody has bought one Q."' },
  flags: { label: 'a bundle of paper flags', goods: 'flags', price: 30, icon: 'fest-flag', says: '"Paper, not plastic. And afterwards you pick them up. All of them. That is the patriotic part."' },
  laddoos: { label: 'a tray of round sweets', goods: 'sweets', price: 110, icon: 'fest-box', says: '"Forty pieces. Thirty-eight. I had breakfast."', when: [-1, 0] },
} as const satisfies Record<string, Ware>;
export type WareId = keyof typeof WARES;

const SHELVES: Record<FestivalId, readonly WareId[]> = {
  diwali: ['string', 'steel', 'sweets', 'crackers'], gurpurab: ['flour'], lohri: ['peanuts'], holi: ['powder'],
  league: ['chalk', 'cap'], eid: ['noodles', 'envelopes'], rakhi: ['letters'], independence: ['flags', 'laddoos'],
};

export const wareOf = (id: string): Ware => WARES[id as WareId];

const owns = (state: SimState, id: WareId): boolean => wareOf(id).keep ? state.life.festivals.keepsakes.includes(id) : carries(state, id) > 0;

function sell(party: Party, id: WareId): void {
  const { world } = party;
  const { price, says, keep, count = 1 } = wareOf(id);
  const short = world.state.balanceInr < price;
  world.apply(state => {
    const paid = pay(state, price);
    return keep ? keepsake(paid, id) : pack(paid, id, count);
  });
  if (!short) world.float(`−${rupees(price)}`, 'bad');
  world.audio.cue('coin', { volume: 0.1 });
  if (short) return world.speak('"No money? Take it. I write it down. I have a very good memory and a very bad pen."', 4600);
  if (onSale(party).every(ware => owns(world.state, ware))) return world.speak(says, 4600);
  browse(party, says);
}

const onSale = ({ occasion }: Party): WareId[] => SHELVES[occasion.id].filter(id => {
  const { when } = wareOf(id);
  return !when || (occasion.since >= when[0] && occasion.since <= when[1]);
});

/** He goes on selling until there is nothing left, with a word about the last thing in place of a greeting. */
function browse(party: Party, title = '"Festival prices! They are the same prices."'): void {
  const { world } = party;
  const options: MenuOption[] = onSale(party).map(id => ({ id, icon: wareOf(id).icon, disabled: owns(world.state, id), label: `${sentence(wareOf(id).label)} · ${owns(world.state, id) ? 'you have it' : rupees(wareOf(id).price)}` }));
  const { tab } = world.state.life.festivals;
  if (tab) options.unshift({ id: 'tab', icon: 'cash', disabled: world.state.balanceInr < tab, label: `Pay what I owe him · ${rupees(tab)}` });
  if (!options.length) return world.speak('"Come back tomorrow. The good things are still on a train."', 3200);
  world.menu({ title, options }, id => id === 'tab' ? settle(party, tab) : sell(party, id as WareId), { cancel: 'That is all' });
}

function settle({ world }: Party, tab: number): void {
  world.apply(settleTab);
  world.float(`−${rupees(tab)}`, 'bad');
  world.audio.cue('coin', { volume: 0.1 });
  world.speak('"You did not have to remember. I was remembering for both of us." He crosses it out, and the pen goes through the paper.', 4600);
}

const sentence = (words: string): string => words[0].toUpperCase() + words.slice(1);

export function openCart(party: Party): void {
  party.put(`cart-${party.occasion.id}`, CART, { solid: 44 });
  party.light(CART.x, CART.y - 26, 0.6);
  party.invite([{ who: 'porter', x: CART.x + 30, y: CART.y - 2, act: 'sell', hours: HOURS, sheltered: true }]);
  party.spot({
    id: 'festival-cart', at: { x: CART.x, y: CART.y + 6 }, radius: 26, speaker: 'The cart man',
    prompt: () => !party.busy && party.hour >= HOURS[0] && party.hour < HOURS[1] ? 'Look at the festival cart' : null, use: () => browse(party),
  });
}
