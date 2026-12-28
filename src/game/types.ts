import type { MEALS, OUTFITS, SHOP_ITEMS } from './config.ts';

export type GamePhase = 'alarm' | 'exploring' | 'sleeping' | 'cooking' | 'working' | 'kicking';

export type Mood = 'happy' | 'okay' | 'annoyed';

export type ZoneId = 'room' | 'corridor' | 'street' | 'office';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export type OutfitId = keyof typeof OUTFITS;
export type MealId = keyof typeof MEALS;
export type ShopItemId = keyof typeof SHOP_ITEMS;

export interface Devices {
  fanOn: boolean;
  lightOn: boolean;
  purifierOn: boolean;
  curtainsOpen: boolean;
  roomDoorOpen: boolean;
  mainGateOpen: boolean;
}

export interface MenuOption {
  id: string;
  label: string;
  disabled?: boolean;
  /** Shirt and trouser colours, for the wardrobe. */
  swatch?: readonly [string, string];
}

/** A popup with choices. An option called `cancel` is what Esc picks. */
export interface Menu {
  title: string;
  options: MenuOption[];
}

export interface SimState {
  phase: GamePhase;
  zone: ZoneId;
  day: number;
  minuteOfDay: number;
  balanceInr: number;
  health: number;
  mood: Mood;
  roomAqi: number;
  devices: Devices;
  /** Units (kWh) on the meter, and how many of them are paid for. */
  meterUnits: number;
  paidUnits: number;
  rentDueDay: number;
  gasPercent: number;
  groceries: number;
  outfit: OutfitId;
  petrolL: number;
  riding: boolean;
  workedToday: number;
  arrivedAt: number | null;
  alarmRinging: boolean;
  muted: boolean;
  prompt: string | null;
  /** What is being said, and the name of whoever says it unless it is Aman. */
  speech: string | null;
  speaker: string | null;
  menu: Menu | null;
  menuIndex: number;
}

export interface AqiMeta {
  label: string;
  color: string;
}

export interface SimSnapshot {
  state: SimState;
  clockText: string;
  zoneLabel: string;
  aqi: number;
  temperatureC: number;
  aqiMeta: AqiMeta;
  rentNote: string;
}

export interface GameCommands {
  toggleMute: () => void;
  newGame: () => void;
  chooseOption: (id: string) => void;
  setPaused: (paused: boolean) => void;
}

/** Screen positions the popups hang on, in CSS pixels. */
export interface Anchors {
  x: number;
  headY: number;
  feetY: number;
  playerX: number;
  playerY: number;
  /** Hang the popup under the feet, to keep what is above in view. */
  below: boolean;
}
