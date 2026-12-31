import { rupees } from '../../format.ts';
import { affords, applyEffects } from '../../life/effects.ts';
import { served } from '../../life/flights/arrival.ts';
import { giveBack, move, moveFee, REBOOK, refundOf, STANDBY, tomorrowInstead } from '../../life/flights/fares.ts';
import { gateShuts, lastEntry, turnedAway } from '../../life/flights/hall.ts';
import { goTo, ticketOf } from '../../life/flights/state.ts';
import { advanceMinutes, formatClock, minutesUntil } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { pass, perform, type Line } from '../office/script.ts';
import type { World } from '../world.ts';

export interface AfterMissing { aboard: () => void; home: () => void }

const LAST_CALL = 5 * 60 + 50;

/** Until the last call of the next day, even if today's has not been made yet. */
const untilLastCall = (state: SimState): SimState => advanceMinutes(state, minutesUntil(state.minuteOfDay, LAST_CALL) + (state.minuteOfDay < LAST_CALL ? 1440 : 0));

/** What he sees of it, from where he stands. */
function farewell(world: World, there: boolean): Line[] {
  const { state } = world;
  if (state.day === ticketOf(state)!.from && state.minuteOfDay < gateShuts(state)) return there
    ? [{ text: `${formatClock(lastEntry(state))}. Mrs Lobo puts a small sign on the scale: “Closed.” She does not look up. She has two sons, and she knows how I am looking.` }, { text: 'The plane is still there. I could wave at it. My suitcase may not come along any more, and without it Mum would ask questions.' }]
    : [{ text: `It is ${formatClock(state.minuteOfDay)}, and the counter for suitcases has just shut. At the other end of the city. I am here.` }];
  world.audio.cue('plane', { volume: 0.12 });
  return there
    ? [{ text: 'Behind the glass it rolls backwards. Slowly, as if it wanted me to see it properly.' }, { text: 'In row 14 there is a hole the shape of me, and somebody has already put a coat into it.' }]
    : [{ text: 'It is past that time. Somewhere above me 180 people are getting a sandwich, and one sandwich is left.' }];
}

/** The plane has gone. It is a story from now on, and he gets to choose the ending. */
export function missedIt(world: World, there: boolean, after: AfterMissing, over: () => void): void {
  const { state } = world;
  const ticket = ticketOf(state);
  if (!ticket) return over();
  const poor = !affords(state, { cash: -REBOOK });
  // An empty seat is no use to somebody whom Mrs Lobo would have sent home.
  const mayWait = there && !turnedAway(state);
  perform(world, farewell(world, there), () => world.menu({
    title: 'This one goes without me.',
    options: [
      { id: 'tomorrow', label: `Tomorrow’s plane · ${rupees(REBOOK)}`, icon: 'fly-plane', disabled: poor },
      ...(mayWait ? [{ id: 'standby', label: `Sleep here and wait for an empty seat · free · ${Math.round(STANDBY * 100)} in 100`, icon: 'fly-seat' as const }] : []),
      { id: 'refund', label: `Give it back · +${rupees(refundOf(ticket))}`, icon: 'cash' },
    ],
  }, id => {
    over();
    if (id === 'tomorrow') return tomorrow(world, there, after);
    if (id === 'standby') return standby(world, after);
    world.apply(giveBack);
    after.home();
    world.speak('There is always another plane. They told me this in the voice that people keep for children.', 4200);
  }, { cancel: null }));
}

function tomorrow(world: World, there: boolean, after: AfterMissing): void {
  world.audio.play('cash');
  world.apply(state => tomorrowInstead(state, REBOOK));
  world.toast(`Again on day ${ticketOf(world.state)!.from}`, { text: there ? 'Same gate, same sandwich. The cab comes at three.' : 'The alarm has been told. It was not surprised.', icon: 'fly-pass' });
  after.home();
}

/** A night on four chairs with arms between them. */
function standby(world: World, after: AfterMissing): void {
  const lucky = (state: SimState): boolean => dayRoll(state.day, 757) < STANDBY;
  pass(world, state => applyEffects(served(state, untilLastCall(tomorrowInstead(state, 0))), { energy: 18, hp: -6, fun: -6 }), () => {
    const seat = lucky(world.state);
    perform(world, seat
      ? [{ text: 'At ten to six Miss D’Souza calls a name that is almost mine. I run as if it were.' }]
      : [{ text: 'The plane was full. A football team, says Miss D’Souza. She has brought me tea. In a real cup.' }], () => {
      if (seat) return after.aboard();
      world.apply(state => advanceMinutes(goTo(state, 'home'), Math.max(1, gateShuts(state) - state.minuteOfDay)));
    });
  });
}

const WEEK = 7;
/** By the first bus of the morning. */
const WAY_BACK = 55;

/** The counter has said no. The ticket can wait for the paper, or go back. */
export function turnBack(world: World, home: () => void): void {
  const { state } = world;
  const ticket = ticketOf(state)!;
  const fee = moveFee(ticket);
  world.menu({
    title: ticket.business ? 'Then your company will have to send somebody with papers, sir.' : 'The ticket can wait a week, sir. The plane cannot.',
    options: [
      ...(ticket.business ? [] : [{ id: 'move', label: `The same journey a week later · ${fee ? rupees(fee) : 'free'}`, icon: 'fly-pass' as const, disabled: !affords(state, { cash: -fee }) }]),
      { id: 'refund', label: `Give it back · +${rupees(refundOf(ticket))}`, icon: 'cash' },
    ],
  }, id => {
    world.apply(s => advanceMinutes(id === 'move' ? goTo(move(s, s.day + WEEK), 'home') : giveBack(s), WAY_BACK));
    home();
    world.speak('I took the suitcase home again. We did not talk on the way.', 3600);
  }, { cancel: null });
}

