import type { SimSnapshot, SimState } from '../../game/types.ts';

export interface AppContext {
  snapshot: SimSnapshot;
  state: SimState;
  /** Sends a command to the systems. The screen redraws by itself when the state changes. */
  run: (action: string, arg?: string) => void;
  /** Redraws after a change that only the app knows about, such as switching tabs. */
  refresh: () => void;
  close: () => void;
}

export interface PhoneApp {
  id: string;
  name: string;
  /** Any icon id from art/icons.ts. */
  icon: string;
  color: string;
  /** Number on the app's corner: what waits for an answer or can be lost. 0 hides it. Runs on every HUD update, so keep it cheap. */
  badge?: (state: SimState) => number;
  /** Something new that can wait for ever. A dot, and nothing to count. */
  news?: (state: SimState) => boolean;
  /** Builds the whole screen. Called again after every change. */
  render: (context: AppContext) => HTMLElement;
}
