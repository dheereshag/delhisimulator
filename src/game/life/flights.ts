/**
 * Tickets, bags and everything between his door and somebody else's country. The trip itself is in journey.ts.
 *
 *   hasSim(state), moneyLoss(state)   what he sorted out at the airport over there
 *   lagOf(state), wakesAt(state)      hours his body is behind, and when a night ends by itself
 *   ticketOf(state)                   the journey he has paid for
 *   caseLost(state) in journey.ts     whether his suitcase is somewhere else
 */
export * from './flights/state.ts';
export * from './flights/fares.ts';
export { WAKE, CAB, flightDay, missed, leavesAt } from './flights/hall.ts';
export { hasSim, moneyLoss, lagOf, wakesAt } from './flights/arrival.ts';
