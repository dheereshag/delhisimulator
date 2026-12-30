import type { Ticket, TicketKind } from '../../../game/life/office/tickets.ts';
import { chart, code, formula, roster, slot } from './figures.ts';
import { cable, sort, triage } from './hands.ts';
import { apology, filing, invoice, memo, redact, stamp } from './paper.ts';
import type { Launch, Machine, Program } from './program.ts';

const PROGRAMS: { [K in TicketKind]: Launch<Extract<Ticket, { kind: K }>> } = {
  formula, sort, invoice, code, triage, roster, chart, apology, filing, stamp, cable, memo, redact, slot,
};

export const launch = (ticket: Ticket, machine: Machine): Program => (PROGRAMS[ticket.kind] as Launch<Ticket>)(ticket, machine);
export type { Machine, Program } from './program.ts';
