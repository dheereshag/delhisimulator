import type { SimState } from '../../game/types.ts';

export interface SheetContext {
  state: () => SimState;
  run: (action: string, arg?: string) => void;
  /** Draws it again after a change that only the sheet knows about. */
  refresh: () => void;
  close: () => void;
}

/** One thing at home that he sits down to. */
export interface Sheet {
  label: string;
  /** What he does to leave, when he was not sitting down. */
  out?: string;
  /** Which material it is made of, as a class: is-guitar, is-screen, is-book, is-wall. */
  look: string;
  render: () => (HTMLElement | false | null)[];
  /** Returns true when the key was its own. */
  key?: (event: KeyboardEvent) => boolean;
  /** Seconds since the last frame, while it is open. */
  frame?: (dt: number) => void;
  /** After it has been put away, however that happened. */
  closed?: () => void;
}

export type Build = (context: SheetContext) => Sheet;
