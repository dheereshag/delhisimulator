import { rupees } from '../../format.ts';
import { canPay, cost, CONTENT, LANDS, landsOf, pay, type Land } from '../../life/abroad.ts';
import { money } from '../../life/effects.ts';
import { CLOCKS, HEAD_START, tripDays, tripOf, type Country } from '../../life/journey.ts';
import { advanceMinutes, formatClock } from '../../simulation.ts';
import { pass } from '../trips/pass.ts';
import type { Choice, Guest } from './guest.ts';

/** Where one gets on, on each picture. */
const DOORS: Readonly<Record<Land, readonly [x: number, y: number]>> = {
  tokyo: [84, 172], kyoto: [150, 176], alps: [60, 172], singapore: [92, 172], dubai: [44, 172], london: [30, 172],
};
/** Between two pictures of one country. */
const FAST = { price: 3800, minutes: 140, first: 6, last: 21 } as const;
const REBOOKING = 4500;

export const mustGoAt = (country: Country): string => formatClock(CLOCKS[country].home - HEAD_START);

/** The train to the airport, and in Japan the fast one to the other city. */
export function furnishStation(guest: Guest, travel: (to: Land) => void, goHome: () => void): void {
  const [x, y] = DOORS[guest.land];
  guest.picture.spot({ id: 'abroad-station', at: { x, y }, radius: 24, prompt: 'The station', use: () => timetable(guest, travel, goHome) });
}

const noTrain = (hour: number): string | null =>
  hour >= FAST.last ? 'the last one has gone' : hour < FAST.first ? `the first one goes at ${formatClock(FAST.first * 60)}` : null;

function timetable(guest: Guest, travel: (to: Land) => void, goHome: () => void): void {
  const { state, country, land } = guest;
  const hour = state.minuteOfDay / 60;
  const none = noTrain(hour);
  const trains = landsOf(country).filter(id => id !== land).map((id): Choice => ({
    id, icon: 'ab-train', disabled: !!none || !guest.canPay(FAST.price),
    label: `The fast train to ${LANDS[id].name} · ${none ?? guest.price(FAST.price)}`,
    run: () => ride(guest, id, travel),
  }));
  const { until } = tripOf(state)!;
  const today = state.day >= until;
  const early = `To the airport, and change the ticket · ${rupees(REBOOKING)}`;
  guest.menu(today ? `The plane home leaves at ${formatClock(CLOCKS[country].home)}` : `The plane home leaves on day ${tripDays(state)}, at ${formatClock(CLOCKS[country].home)}`, [
    ...trains,
    { id: 'home', icon: 'fly-plane', disabled: !today && state.balanceInr < REBOOKING, label: today ? 'To the airport' : early, run: () => sure(guest, today, goHome) },
  ]);
}

function ride(guest: Guest, to: Land, travel: (to: Land) => void): void {
  const { world, country } = guest;
  world.audio.cue('metro', { volume: 0.1 });
  world.float('−' + rupees(cost(guest.state, country, FAST.price)), 'bad');
  pass(world, state => canPay(state, country, FAST.price) ? advanceMinutes(pay(state, country, FAST.price), FAST.minutes) : state, () => travel(to));
}

function sure(guest: Guest, today: boolean, goHome: () => void): void {
  if (today) return goHome();
  guest.menu(`Leave ${LANDS[guest.land].name} already?`, [{ id: 'yes', label: 'Yes. It has been enough, and it has been good', run: () => {
    guest.world.apply(state => money(state, -REBOOKING));
    goHome();
  } }], undefined, `No. ${CONTENT[guest.land].bed.name} is still paid for`);
}
