/** Life at work, for the rest of the game. What is stored is in office/state.ts; the rules are next to it. */
export { initialOffice, officeSchema, patchOffice, type Office } from './office/state.ts';
export { askProblem, chance, leaveBalance, onLeave, requestLeave, type LeaveAsk } from './office/leave.ts';
export { credit, mark, standing } from './office/standing.ts';
export { warm, warmth } from './office/people.ts';
