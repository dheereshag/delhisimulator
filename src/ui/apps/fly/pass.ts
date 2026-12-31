import { Pix } from '../../../game/art/pix.ts';
import { chance } from '../../../game/art/gali/masonry.ts';
import { seasonOf } from '../../../game/calendar.ts';
import { formatClock as clock } from '../../../game/simulation.ts';
import { hasSim, SIM } from '../../../game/life/flights/arrival.ts';
import { FURTHEST, moveFee, refundOf, uncovered } from '../../../game/life/flights/fares.ts';
import { BAGS_SHUT, CAB, cabTime, DELAY_NEWS, delayOf, FIRST_GATE, gateChanged, gateShuts, leavesAt, newGate, zoneOf } from '../../../game/life/flights/hall.ts';
import { HOOK_PRICE, isTag, TAGS } from '../../../game/life/flights/packing.ts';
import { flightsOf, paidFor, type Ticket } from '../../../game/life/flights/state.ts';
import { onTrip, tripOf } from '../../../game/life/journey.ts';
import { nameOf } from '../../../game/life/flights/questions.ts';
import type { SimState } from '../../../game/types.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { picture, plain } from '../papers/kit.ts';
import { longDay, PLACES, poster, press } from './kit.ts';
import { checks } from './search.ts';

const SEATS = { window: '14A', middle: '14B', aisle: '14C' } as const;
let sure = false;
let moving = false;

/** It can be read by a machine, on the third attempt. */
function stripes({ country, from }: Ticket): HTMLCanvasElement {
  const pix = new Pix(118, 18);
  pix.rect(0, 0, 118, 18, '#ffffff');
  for (let x = 2; x < 116; x += 1 + Math.floor(chance(x, from + country.length) * 3)) pix.rect(x, 0, chance(x, 7) > 0.6 ? 2 : 1, 18, '#22302c');
  return picture(pix, 2, 'Bar code');
}

const field = (name: string, value: string): HTMLElement => el('div', '', el('small', '', name), el('b', '', value));

function gateNow(state: SimState): string {
  const today = state.day === flightsOf(state).ticket?.from;
  const tells = paidFor(state, 'sms') || flightsOf(state).gateKnown;
  return String(today && tells && gateChanged(state) ? newGate(state) : FIRST_GATE);
}

function timeNow(state: SimState, { from }: Ticket): number {
  const known = state.day === from && state.minuteOfDay >= DELAY_NEWS;
  return known ? leavesAt(state) : leavesAt(state) - delayOf(state, from);
}

function card(state: SimState, ticket: Ticket): HTMLElement {
  const { country, seat, from } = ticket;
  const { code, town } = PLACES[country];
  return el('article', 'fly-card',
    el('header', '', el('strong', '', 'Garuda Lite'), el('span', '', ticket.business ? 'Sent by work' : 'Economy, all of it')),
    el('div', 'fly-route', el('div', '', el('b', '', 'DEL'), el('small', '', 'Delhi')), el('i', ''), el('div', '', el('b', '', code), el('small', '', town))),
    el('div', 'fly-fields', field('Day', String(from)), field('Leaves', clock(timeNow(state, ticket))), field('Gate', gateNow(state)), field('Seat', SEATS[seat]), field('Zone', String(zoneOf(state)))),
    el('footer', '', stripes(ticket), el('small', '', `Bags until ${clock(BAGS_SHUT)}. The gate shuts at ${clock(gateShuts(state) - (state.day === from && state.minuteOfDay >= DELAY_NEWS ? 0 : delayOf(state, from)))}.`)));
}

// --- Another day, or none ---

function otherDay(ticket: Ticket, { state, run, refresh }: AppContext): HTMLElement {
  const length = ticket.until - ticket.from + 1;
  const days = Array.from({ length: FURTHEST - 1 }, (_, i) => state.day + 1 + i).filter(day => day !== ticket.from);
  const free = days.filter(day => !uncovered(state, day, length).length);
  const shown = [...new Set([...free, ...days.filter(day => Math.abs(day - ticket.from) < 6)])].sort((a, b) => a - b).slice(0, 12);
  return el('div', '', el('h3', '', 'Another day'), el('div', 'fly-moves', ...shown.map(day => {
    const button = plain(`move:${day}`, longDay(day), () => { moving = false; run('fly:move', String(day)); refresh(); }, `fly-chip ${free.includes(day) ? 'is-free' : ''}`);
    return button;
  })), el('p', 'fly-small', 'Green days are approved leave.'));
}

function changes(ticket: Ticket, context: AppContext): HTMLElement {
  const { state, run, refresh } = context;
  const fee = moveFee(ticket);
  const back = refundOf(ticket);
  return el('div', '', !ticket.business && (moving ? otherDay(ticket, context) : press('moving', { label: 'Another day', note: fee ? `${rupees(fee)} each time` : 'Free of charge', disabled: state.balanceInr < fee, run: () => { moving = true; refresh(); } })),
    sure ? el('div', 'fly-pair', press('really', { label: ticket.business ? 'Yes, send somebody else' : `Yes, ${rupees(back)} back`, main: true, run: () => { sure = false; run('fly:refund'); } }), press('keep', { label: 'Keep it', run: () => { sure = false; refresh(); } }))
      : press('refund', { label: 'Give it back', note: ticket.business ? 'The company paid. It keeps the money' : `${rupees(back)} of ${rupees(ticket.paid)}`, run: () => { sure = true; refresh(); } }));
}

// --- Before the journey ---

function tags({ state, run }: AppContext): HTMLElement {
  const { tag } = flightsOf(state);
  return el('div', '', el('h3', '', 'On the handle'), el('p', 'fly-small', 'Forty suitcases will be black.'), ...Object.entries(TAGS).map(([id, { name, text }]) => {
    const button = press(`tag:${id}`, { label: name, note: text, run: () => { if (isTag(id)) run('fly:tag', tag === id ? '' : id); } });
    button.setAttribute('aria-pressed', String(tag === id));
    return button;
  }));
}

function ready(context: AppContext): HTMLElement {
  const { state, run, close } = context;
  const { hook, packed } = flightsOf(state);
  return el('div', '',
    cabTime(state) && press('cab', { label: 'Call the cab', note: `${rupees(CAB.price)}. He is outside already, asleep`, main: true, run: () => { close(); run('fly:cab'); } }),
    el('h3', '', 'Before you go'),
    el('p', 'fly-small', packed.length ? `The suitcase is shut, with ${packed.length} things in it. It stands by the bed.` : 'The suitcase stands by the bed, four days before the flight. It is still empty.'),
    !hook && press('hook', { label: 'A luggage scale with a hook', note: `${rupees(HOOK_PRICE)}. The one in the bathroom is kind, and wrong`, disabled: state.balanceInr < HOOK_PRICE, run: () => run('fly:hook') }),
    !hasSim(state) && press('sim', { label: `A SIM card for ${nameOf(state.life.flights.ticket!.country)}`, note: `${rupees(SIM.app)} here, ${rupees(SIM.counter)} at the counter`, disabled: state.balanceInr < SIM.app, run: () => run('fly:sim') }),
    paidFor(state, 'bag') && tags(context));
}

export function pass(ticket: Ticket, context: AppContext): HTMLElement {
  const { state } = context;
  const { country, from, until } = ticket;
  if (onTrip(state)) {
    return el('div', '', card(state, ticket), el('div', 'fly-head', poster(country, 2), el('div', '', el('strong', '', PLACES[country].town), el('small', '', `The way home is on day ${tripOf(state)!.until}. Nobody has to buy anything for it.`))));
  }
  return el('div', '', card(state, ticket), el('p', 'fly-small', `Home again on ${longDay(until)}, in ${seasonOf(from).name.toLowerCase()}.`), checks(state, country, from, until - from + 1), ready(context), el('h3', '', 'Plans change'), changes(ticket, context));
}
