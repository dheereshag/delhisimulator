import type { Ticket } from '../../../game/life/office/tickets.ts';

/** What a ticket's window can tell the machine it runs on. */
export interface Machine {
  /** Something was wrong. The words go into the status line. */
  mistake(words: string): void;
  /** Encouragement, or what to do next. */
  note(words: string): void;
  done(): void;
}

/** One of the old programs, open on one ticket. */
export interface Program {
  body: HTMLElement;
  /** Keys the mouse can do without. Return true when the key was meant for the program. */
  key?: (event: KeyboardEvent) => boolean;
  /** Clocks and belts to stop when the window closes. */
  stop?: () => void;
}

export type Launch<T extends Ticket> = (ticket: T, machine: Machine) => Program;

/** 1 to 9 on the keyboard, as a position from 0, or -1. */
export const digit = ({ key }: KeyboardEvent): number => /^[1-9]$/.test(key) ? Number(key) - 1 : -1;

/** Moves the focus among things that belong together, for the arrow keys. */
export function step(list: readonly HTMLElement[], by: number): void {
  const usable = list.filter((one) => !(one as HTMLButtonElement).disabled);
  if (!usable.length) return;
  const at = usable.indexOf(document.activeElement as HTMLElement);
  usable[(at + by + usable.length) % usable.length].focus();
}
