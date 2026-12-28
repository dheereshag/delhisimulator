import {
  AIR,
  GAS_REFILL_INR,
  HEALTH,
  JOB,
  MEALS,
  POWER,
  RENT,
  SCOOTER,
  SHOP_ITEMS,
  ZONE_LABELS,
} from './config.ts';
import type { AqiMeta, MealId, ShopItemId, SimSnapshot, SimState } from './types.ts';

const DAY = 1440;

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

export function formatClock(minuteOfDay: number): string {
  const normalized = ((Math.floor(minuteOfDay) % DAY) + DAY) % DAY;
  const hour24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function getAqiMeta(aqi: number): AqiMeta {
  if (aqi >= 401) return { label: 'Severe', color: '#d8504c' };
  if (aqi >= 301) return { label: 'Very Poor', color: '#de6a3a' };
  if (aqi >= 201) return { label: 'Poor', color: '#e09a3a' };
  if (aqi >= 101) return { label: 'Moderate', color: '#d6be45' };
  return { label: 'Satisfactory', color: '#6db878' };
}

export function createInitialState(): SimState {
  return {
    phase: 'alarm',
    zone: 'room',
    day: 1,
    minuteOfDay: 7 * 60,
    balanceInr: 340,
    health: 82,
    mood: 'okay',
    roomAqi: AIR.roomDirtyAqi,
    devices: {
      fanOn: false,
      lightOn: false,
      purifierOn: false,
      curtainsOpen: true,
      roomDoorOpen: false,
      mainGateOpen: false,
    },
    meterUnits: 1284.6,
    paidUnits: 1281,
    rentDueDay: 6,
    gasPercent: 48,
    groceries: 2,
    outfit: 'casual',
    petrolL: 0.8,
    riding: false,
    workedToday: 0,
    arrivedAt: null,
    alarmRinging: true,
    muted: false,
    prompt: null,
    speech: null,
    speaker: null,
    menu: null,
    menuIndex: 0,
  };
}

/** 0 at night, 1 in full daylight, with dawn from 5:30 to 7:00 and dusk from 17:00 to 18:30. */
export function daylight(minuteOfDay: number): number {
  const dawn = (minuteOfDay - 330) / 90;
  const dusk = (1110 - minuteOfDay) / 90;
  return clamp(Math.min(dawn, dusk), 0, 1);
}

// --- Electricity ---

export function unpaidBill(state: SimState): number {
  return Math.round((state.meterUnits - state.paidUnits) * POWER.tariffInrPerUnit);
}

export function daysLate(state: SimState): number {
  return Math.max(0, state.day - state.rentDueDay);
}

export function hasPower(state: SimState): boolean {
  return unpaidBill(state) <= POWER.cutoffInr && daysLate(state) <= RENT.graceDays;
}

/** What the appliances that are switched on draw right now. */
export function loadWatts(state: SimState): number {
  if (!hasPower(state)) return 0;
  const { fanOn, lightOn, purifierOn } = state.devices;
  return (fanOn ? POWER.fanW : 0) + (lightOn ? POWER.lightW : 0) + (purifierOn ? POWER.purifierW : 0);
}

export function payElectricity(state: SimState): SimState {
  return { ...state, balanceInr: state.balanceInr - unpaidBill(state), paidUnits: state.meterUnits };
}

// --- Air and health ---

export function currentAqi(state: SimState): number {
  if (state.zone === 'street') return AIR.streetAqi;
  if (state.zone === 'corridor') return AIR.corridorAqi;
  if (state.zone === 'office') return AIR.officeAqi;
  return state.roomAqi;
}

function currentTemperature(state: SimState): number {
  if (state.zone === 'office') return 24;
  if (state.zone === 'street') return 38;
  if (state.zone === 'corridor') return 37;
  return state.devices.fanOn && hasPower(state) ? 34 : 36;
}

export function healthDrainPerMin(aqi: number): number {
  return HEALTH.drainBasePerMin + HEALTH.drainPerAqiPerMin * aqi;
}

function tick(state: SimState): SimState {
  const { purifierOn, roomDoorOpen } = state.devices;
  // An open door lets the smog back in, so the purifier only half works.
  const cleanTo = roomDoorOpen ? (AIR.roomPurifiedAqi + AIR.roomDirtyAqi) / 2 : AIR.roomPurifiedAqi;
  const targetAqi = purifierOn && hasPower(state) ? cleanTo : AIR.roomDirtyAqi;

  const newDay = state.minuteOfDay + 1 >= DAY;
  const sleeping = state.phase === 'sleeping';
  const drain = healthDrainPerMin(currentAqi(state));
  // Clean air makes for better sleep.
  const healthDelta = sleeping ? HEALTH.sleepGainPerMin * (state.roomAqi > 200 ? 0.6 : 1) : -drain;

  return {
    ...state,
    day: state.day + (newDay ? 1 : 0),
    minuteOfDay: (state.minuteOfDay + 1) % DAY,
    health: clamp(state.health + healthDelta),
    roomAqi: state.roomAqi + (targetAqi - state.roomAqi) * AIR.roomMixPerMin,
    meterUnits: state.meterUnits + loadWatts(state) / 1000 / 60,
    workedToday: newDay ? 0 : state.workedToday,
    arrivedAt: newDay ? null : state.arrivedAt,
  };
}

export function advanceMinutes(state: SimState, minutes: number): SimState {
  let next = state;
  for (let i = 0; i < minutes; i++) next = tick(next);
  return next;
}

export function minutesUntil(from: number, to: number): number {
  return (to - from + DAY) % DAY || DAY;
}

/** From 8 PM to 5 AM the bed means sleeping until the 7:00 alarm; at other times it is a one hour nap. */
export function isBedtime(minuteOfDay: number): boolean {
  return minuteOfDay >= 20 * 60 || minuteOfDay < 5 * 60;
}

export function applySleep(state: SimState): SimState {
  const night = isBedtime(state.minuteOfDay);
  const minutes = night ? minutesUntil(state.minuteOfDay, 7 * 60) : 60;
  const rested = advanceMinutes({ ...state, phase: 'sleeping' }, minutes);
  return { ...rested, phase: night ? 'alarm' : 'exploring', alarmRinging: night, mood: night ? 'okay' : state.mood };
}

export function applySnooze(state: SimState): SimState {
  return { ...advanceMinutes({ ...state, phase: 'sleeping' }, 10), phase: 'alarm', alarmRinging: false };
}

/** Out of HP: a clinic visit costs six hours and money, even if that puts him in debt. Then he wakes up at home. */
export function applyCollapse(state: SimState): SimState {
  const later = advanceMinutes({ ...state, phase: 'sleeping', zone: 'room', riding: false }, HEALTH.collapseMinutes);
  return {
    ...later,
    phase: 'exploring',
    health: HEALTH.collapseRecovery,
    balanceInr: later.balanceInr - HEALTH.collapseFeeInr,
  };
}

// --- Food and shopping ---

export function canCook(state: SimState, meal: MealId): boolean {
  return state.gasPercent >= MEALS[meal].gas && state.groceries >= MEALS[meal].groceries;
}

export function applyMeal(state: SimState, meal: MealId): SimState {
  const { minutes, gas, groceries, hp } = MEALS[meal];
  const cooked = advanceMinutes(state, minutes);
  return {
    ...cooked,
    gasPercent: cooked.gasPercent - gas,
    groceries: cooked.groceries - groceries,
    health: clamp(cooked.health + hp),
  };
}

export function buyItem(state: SimState, item: ShopItemId): SimState {
  const { priceInr, hp, groceries } = SHOP_ITEMS[item];
  return {
    ...state,
    balanceInr: state.balanceInr - priceInr,
    health: clamp(state.health + hp),
    groceries: state.groceries + groceries,
  };
}

export function refillGas(state: SimState): SimState {
  return { ...state, balanceInr: state.balanceInr - GAS_REFILL_INR, gasPercent: 100 };
}

// --- Scooter ---

/** How many kicks the old engine wants this time, from a roll of 0 to 1: one if he is lucky, ten at worst. */
export function kicksNeeded(roll: number): number {
  const { firstKickChance, maxKicks } = SCOOTER;
  if (roll < firstKickChance) return 1;
  return 2 + Math.floor(((roll - firstKickChance) / (1 - firstKickChance)) * (maxKicks - 1));
}

/** Litres that fit in the tank and the wallet. */
export function petrolToBuy(state: SimState): number {
  return Math.max(0, Math.min(SCOOTER.tankL - state.petrolL, state.balanceInr / SCOOTER.petrolInrPerL));
}

export function fillPetrol(state: SimState, wantedL: number = SCOOTER.tankL): SimState {
  const litres = Math.min(wantedL, petrolToBuy(state));
  return {
    ...state,
    petrolL: state.petrolL + litres,
    balanceInr: Math.max(0, state.balanceInr - litres * SCOOTER.petrolInrPerL),
  };
}

export function burnPetrol(state: SimState, distancePx: number): SimState {
  return { ...state, petrolL: Math.max(0, state.petrolL - distancePx * SCOOTER.litresPerPx) };
}

// --- Work and rent ---

export function isWorkTime(minuteOfDay: number): boolean {
  return minuteOfDay >= JOB.startMinute && minuteOfDay < JOB.endMinute;
}

export function applyWork(state: SimState, minutes: number): SimState {
  const worked = Math.min(minutes, Math.max(0, JOB.endMinute - state.minuteOfDay));
  const next = advanceMinutes(state, worked);
  return {
    ...next,
    workedToday: next.workedToday + worked,
    balanceInr: next.balanceInr + worked * JOB.wageInrPerMin,
  };
}

export function rentOwed(state: SimState): number {
  return RENT.amountInr + daysLate(state) * RENT.lateFeePerDayInr;
}

export function payRent(state: SimState): SimState {
  return {
    ...state,
    balanceInr: state.balanceInr - rentOwed(state),
    rentDueDay: state.rentDueDay + RENT.everyDays,
  };
}

function rentNote(state: SimState): string {
  const days = state.rentDueDay - state.day;
  const when =
    days > 1 ? `due in ${days} days` : days === 1 ? 'due tomorrow' : days === 0 ? 'due today' : `${-days} days overdue`;
  return `Rent ₹${rentOwed(state).toLocaleString('en-IN')} · ${when}`;
}

export function buildSnapshot(state: SimState): SimSnapshot {
  const aqi = Math.round(currentAqi(state));
  return {
    state,
    clockText: formatClock(state.minuteOfDay),
    zoneLabel: ZONE_LABELS[state.zone],
    aqi,
    temperatureC: currentTemperature(state),
    aqiMeta: getAqiMeta(aqi),
    rentNote: rentNote(state),
  };
}
