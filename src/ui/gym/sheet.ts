import type { GymView, HouseId } from '../../game/life/gym.ts';
import type { SimState } from '../../game/types.ts';

export interface SheetContext {
  house: HouseId;
  state: () => SimState;
  run: (action: string, arg?: string) => void;
  /** Draws it again after a change that only the sheet knows about. */
  refresh: () => void;
  close: () => void;
  open: (view: GymView) => void;
}

/** One thing to read or argue with. It is drawn again whenever the game changes, and keeps the focus by `data-key`. */
export interface Sheet {
  label: string;
  look: string;
  render: () => (HTMLElement | false | null)[];
  /** Returns true when the key was its own. */
  key?: (event: KeyboardEvent) => boolean;
  keyUp?: (event: KeyboardEvent) => void;
  /** After it has been put away, however that happened. */
  closed?: () => void;
}
