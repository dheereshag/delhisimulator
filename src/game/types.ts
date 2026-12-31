import type { Career } from './careerState.ts';
import type { Hygiene } from './hygiene.ts';
import type { Life } from './life/index.ts';
import type { Incident } from './incidents.ts';
import type { IconId } from './art/icons.ts';
import type { MEALS, OUTFITS, SHOPS, SHOP_ITEMS } from './config.ts';

export type GamePhase = 'alarm' | 'exploring' | 'sleeping' | 'cooking' | 'working' | 'kicking';

export type Mood = 'happy' | 'okay' | 'annoyed';

export type ZoneId = 'room' | 'corridor' | 'street' | 'office';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export type OutfitId = keyof typeof OUTFITS;
export type MealId = keyof typeof MEALS;
export type ShopId = keyof typeof SHOPS;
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
  icon?: IconId;
}

/** A popup with choices. An option called `cancel` is what Esc picks. */
export interface Menu {
  title: string;
  options: MenuOption[];
}

export interface SimState {
  phase: GamePhase;
  career: Career;
  hygiene: Hygiene;
  /** Friends, skills, side jobs, belongings and goals. */
  life: Life;
  cameraDue: number[];
  cameraFines: number;
  zone: ZoneId;
  day: number;
  minuteOfDay: number;
  balanceInr: number;
  /** Wages since the last payday. The name is from when that was a month. */
  monthPay: number;
  /** Income already credited by an older save, included only on the next slip. */
  previouslyPaid: number;
  salarySlips: number[];
  lastCredit: { amount: number; day: number; minute: number } | null;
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
  stock: Record<ShopId, Partial<Record<ShopItemId, number>>>;
  incident: Incident | null;
  brokenPhone: boolean;
  needsMedicine: boolean;
  brokenLeg: boolean;
  brokenMirror: boolean;
  brokenLamp: boolean;
  brokenBelt: boolean;
  ticketBonus: number;
  meetingBonus: number;
  meetingDay: number;
  gigDay: number;
  wear: number;
  outsideMinutes: number;
  pendingDeductionInr: number;
  goodDays: number;
  lastBonus: number | null;
  outfit: OutfitId;
  fuelStock: { Regular: number; XP95: number };
  petrolL: number;
  xpShare: number;
  riding: boolean;
  /** Walking the scooter by hand. */
  pushing: boolean;
  helmet: boolean;
  /** The day of his last challan. Its receipt keeps the police away until midnight. */
  challanDay: number;
  workedToday: number;
  arrivedAt: number | null;
  alarmRinging: boolean;
  muted: boolean;
  /** What he has done before, and needs no instructions for. */
  learned: readonly string[];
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

export interface StreetMap {
  player: { x: number; y: number };
  scooter: { x: number; y: number };
  places: { x: number; y: number; name: string }[];
  /** Current objectives. */
  goals?: { x: number; y: number }[];
  /** Which fields outside the city are his. */
  fields?: readonly string[];
}

export interface GameCommands {
  streetMap: () => StreetMap;
  ambulance: () => void;
  toggleMute: () => void;
  newGame: () => void;
  chooseOption: (id: string) => void;
  /** Answers the telephone. False when nobody rings, or both his hands are busy. */
  answer: () => boolean;
  setPaused: (paused: boolean) => void;
  /** Hands a tap in a phone app to whichever system owns it. */
  run: (action: string, arg?: string) => void;
}

/** Screen positions the popups hang on, in CSS pixels. */
export interface Anchors {
  x: number;
  headY: number;
  feetY: number;
  worldX: number;
  worldY: number;
  inKitchen: boolean;
  promptX: number;
  promptY: number;
  /** Put the popup next to the speaker instead of over the head, to keep what is above in view. */
  beside: boolean;
  /** The side that hides nobody and nothing in use: -1 left, 1 right, 0 either. */
  side: number;
  /** Half the speaker's width. */
  reach: number;
}
