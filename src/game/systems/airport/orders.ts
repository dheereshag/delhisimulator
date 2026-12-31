import { rupees } from '../../format.ts';
import { buySim, hasSim, SIM } from '../../life/flights/arrival.ts';
import { EXTRA_IDS, acceptTrip, buy, forget, giveBack, isExtra, look, move, moveFee, refundOf, refuseTrip, type Wish } from '../../life/flights/fares.ts';
import { HOOK_PRICE, isTag } from '../../life/flights/packing.ts';
import { patchFlights, ticketOf } from '../../life/flights/state.ts';
import { affords, applyEffects } from '../../life/effects.ts';
import { COUNTRIES, type Country } from '../../life/papers.ts';
import type { World } from '../world.ts';

const isCountry = (id: string): id is Country => (COUNTRIES as readonly string[]).includes(id);
const SEATS = ['window', 'middle', 'aisle'] as const;

/** `japan|24|4|bag,meal|1|window`: what the app sends when he presses the button. */
function wishOf(arg: string): Wish | null {
  const [country, from, days, extras, points, seat] = arg.split('|');
  if (!isCountry(country) || !Number(from) || !Number(days)) return null;
  return { country, from: Number(from), days: Number(days), extras: extras.split(',').filter(isExtra), points: points === '1', seat: SEATS.find(id => id === seat) ?? 'middle' };
}
export const orderOf = ({ country, from, days, extras, points, seat }: Wish): string =>
  [country, from, days, EXTRA_IDS.filter(id => extras.includes(id)).join(','), points ? 1 : 0, seat].join('|');

function purchase(world: World, arg: string): void {
  const wish = wishOf(arg);
  if (!wish) return;
  world.apply(state => buy(state, wish));
  const ticket = ticketOf(world.state);
  if (!ticket) return;
  world.audio.play('cash');
  world.audio.cue('quest');
  world.toast(`Booked: day ${ticket.from}`, { text: `${rupees(ticket.paid)}, and nobody clapped. The suitcase is by the bed. The cab comes at three in the morning.`, icon: 'fly-pass', tone: 'gold' });
}

/** Everything that the airline's app can ask for. */
const ORDERS: Record<string, (world: World, arg: string) => void> = {
  look: world => world.apply(look),
  forget: world => {
    world.apply(forget);
    world.audio.cue('whoosh');
    world.toast('Somebody else', { text: 'Kavya’s phone has never heard of you. The price has calmed down.', icon: 'fly-tail' });
  },
  buy: purchase,
  move: (world, arg) => {
    const ticket = ticketOf(world.state);
    if (!ticket) return;
    const fee = moveFee(ticket);
    world.apply(state => move(state, Number(arg)));
    if (ticketOf(world.state)?.from === Number(arg)) world.toast(`Moved to day ${arg}`, { text: fee ? `For ${rupees(fee)}. The plane does not mind. The leave might.` : 'Free of charge. The box was worth it.', icon: 'fly-pass' });
  },
  refund: world => {
    const ticket = ticketOf(world.state);
    if (!ticket) return;
    world.apply(giveBack);
    world.toast('Given back', { text: ticket.business ? 'The company will send somebody else. Somebody else is packing.' : `${rupees(refundOf(ticket))} are on their way. The rest has decided to see the world.`, icon: 'fly-missed' });
  },
  accept: world => {
    world.apply(acceptTrip);
    const ticket = ticketOf(world.state);
    if (ticket) world.toast('You are the one who goes', { text: `Day ${ticket.from} to ${ticket.until}, paid by the company, with the days off in writing. There will be slides.`, icon: 'fly-pass', tone: 'gold' });
  },
  refuse: world => world.apply(refuseTrip),
  hook: world => {
    if (!affords(world.state, { cash: -HOOK_PRICE })) return;
    world.audio.play('cash');
    world.apply(state => patchFlights(applyEffects(state, { cash: -HOOK_PRICE }), { hook: true }));
    world.toast('A scale with a hook', { text: 'It has no mirror, no memory and no mercy. It hangs by the door.', icon: 'fly-scale' });
  },
  sim: world => {
    if (hasSim(world.state) || !affords(world.state, { cash: -SIM.app })) return;
    world.audio.cue('message');
    world.apply(state => buySim(state, SIM.app));
    world.toast('A number for over there', { text: 'It wakes up when the wheels touch. So will Mum.', icon: 'fly-sim' });
  },
  tag: (world, arg) => {
    if (arg === '' || isTag(arg)) world.apply(state => patchFlights(state, { tag: arg || null }));
  },
};

export function order(world: World, action: string, arg: string): boolean {
  if (!Object.hasOwn(ORDERS, action)) return false;
  ORDERS[action](world, arg);
  return true;
}
