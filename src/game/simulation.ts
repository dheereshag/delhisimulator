import { companyFor } from './companies.ts';
import { initialCareer, careerPayMultiplier } from './careerState.ts';
import { initialHygiene } from './hygiene.ts';
import { gameOver, settleMidnight } from './finance.ts';
import {
  AIR,
  GAS_REFILL_INR,
  HEALTH,
  JOB,
  MEALS,
  POLICE,
  POWER,
  RENT,
  SCOOTER,
  SHOP_ITEMS,
  SHOP_HOURS,
  ZONE_LABELS,
} from './config.ts';
import type { AqiMeta, MealId, ShopId, ShopItemId, SimSnapshot, SimState } from './types.ts';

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

function initialHome() {
  return {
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
    rentDueDay: 1 + RENT.everyDays,
    gasPercent: 48,
    groceries: 2,
    stock: dailyStock(1),
  };
}

function initialCondition() {
  return {
    incident: null,
    needsMedicine: false,
    brokenLeg: false,
    brokenPhone: false,
    brokenMirror: false,
    brokenLamp: false,
    brokenBelt: false,
  };
}

function initialCommute() {
  return {
    wear: 55,
    outfit: 'casual' as const,
    fuelStock: { ...SCOOTER.dailySupply },
    petrolL: 0.8,
    riding: false,
    pushing: false,
    helmet: true,
    challanDay: 0,
    cameraDue: [] as number[],
    cameraFines: 0,
  };
}

function initialWork() {
  return {
    gigDay: 0,
    ticketBonus: 0,
    meetingBonus: 0,
    meetingDay: 0,
    outsideMinutes: 0,
    pendingDeductionInr: 0,
    goodDays: 0,
    lastBonus: null,
    workedToday: 0,
    arrivedAt: null,
  };
}

export function createInitialState(): SimState {
  return {
    phase: 'alarm',
    career: initialCareer(),
    hygiene: initialHygiene(),
    zone: 'room',
    day: 1,
    minuteOfDay: 7 * 60,
    balanceInr: 6000,
    monthPay: 0,
    previouslyPaid: 0,
    salarySlips: [],
    lastCredit: null,
    loan: null,
    xpShare: 0,
    health: 82,
    mood: 'okay',
    ...initialHome(),
    ...initialCommute(),
    ...initialCondition(),
    ...initialWork(),
    alarmRinging: true,
    muted: false,
    learned: [],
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

export function healthLimit(state: SimState): number {
  return state.needsMedicine ? 88 : 100;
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

  const detained = state.incident?.stage === 'jail';
  const shift = isWorkTime(state);
  const away = (sleeping || detained || (state.zone !== 'office' && state.arrivedAt !== null)) && shift;
  const next = {
    ...state,
    pendingDeductionInr: state.pendingDeductionInr + (away ? JOB.outsidePenaltyInr : 0),
    outsideMinutes: state.outsideMinutes + Number(away),
    day: state.day + (newDay ? 1 : 0),
    minuteOfDay: (state.minuteOfDay + 1) % DAY,
    health: detained ? state.health : clamp(state.health + healthDelta, 0, healthLimit(state)),
    roomAqi: state.roomAqi + (targetAqi - state.roomAqi) * AIR.roomMixPerMin,
    meterUnits: state.meterUnits + loadWatts(state) / 1000 / 60,
    workedToday: newDay ? 0 : state.workedToday,
    arrivedAt: newDay ? null : state.arrivedAt ?? (state.zone === 'office' && shift ? state.minuteOfDay : null),
  };
  if (next.cameraDue.length) deliverChallans(next);
  if (!newDay || gameOver(next)) return next;
  return startNextDay(state, next);
}

function startNextDay(state: SimState, next: SimState): SimState {
  next.ticketBonus = 0;
  next.stock = dailyStock(next.day);
  next.fuelStock = { ...SCOOTER.dailySupply };
  next.outsideMinutes = 0;
  if (qualifiesToday(state)) next.goodDays++;
  if (state.day % JOB.reviewDays === 0) {
    next.lastBonus = next.goodDays >= JOB.requiredDays ? JOB.bonusInr : 0;
    next.monthPay += next.lastBonus;
    next.goodDays = 0;
  }
  return settleMidnight(next);
}

export function advanceMinutes(state: SimState, minutes: number): SimState {
  let next = state;
  for (let i = 0; i < minutes && !gameOver(next); i++) next = tick(next);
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

export function ringingMinute(state: SimState): SimState {
  return { ...advanceMinutes({ ...state, phase: 'sleeping' }, 1), phase: 'alarm' };
}

export function applySnooze(state: SimState): SimState {
  return { ...advanceMinutes({ ...state, phase: 'sleeping' }, 10), phase: 'alarm', alarmRinging: false };
}

/** Out of HP: a clinic visit costs six hours and money, and can end the run. */
export function applyCollapse(state: SimState): SimState {
  const later = advanceMinutes({ ...state, phase: 'sleeping', zone: 'room', riding: false, pushing: false }, HEALTH.collapseMinutes);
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
  if (!canCook(state, meal)) return state;
  const { minutes, gas, groceries, hp } = MEALS[meal];
  const cooked = advanceMinutes(state, minutes);
  return {
    ...cooked,
    gasPercent: cooked.gasPercent - gas,
    groceries: cooked.groceries - groceries,
    health: clamp(cooked.health + hp, 0, healthLimit(cooked)),
  };
}

export function dailyStock(day: number): SimState['stock'] {
  return {
    general_store: { groceries: day % 3, samosa: day % 2 },
    chai_tapri: { tea: 3 + day % 4, samosa: (day + 1) % 3 },
    sweet_shop: { samosa: 2 + day % 3 },
    salon: { haircut: 2 },
    clinic: { checkup: 1 + day % 2, medicine: 3, cast: 1 },
    tailor: { pressing: 2 },
    mobile_shop: { delivery: 1, screen: 2 },
    mechanic: { mirror: 2, lamp: 2, belt: 1 },
    sabzi: { groceries: 2 - day % 3 },
  };
}

export function canBuy(state: SimState, shop: ShopId, item: ShopItemId): boolean {
  if (state.incident || !state.stock[shop][item]) return false;
  if (shop !== 'clinic' && (state.minuteOfDay < SHOP_HOURS.open || state.minuteOfDay >= SHOP_HOURS.close)) return false;
  if (item === 'cast') return state.brokenLeg;
  if (state.balanceInr < SHOP_ITEMS[item].priceInr) return false;
  if (item === 'lamp') return state.brokenLamp;
  if (item === 'belt') return state.brokenBelt;
  if (item === 'mirror') return state.brokenMirror;
  if (item === 'screen') return state.brokenPhone;
  return item !== 'delivery' || !state.brokenPhone;
}

export function buyItem(state: SimState, shop: ShopId, item: ShopItemId): SimState {
  if (!canBuy(state, shop, item)) return state;
  const left = state.stock[shop][item]!;
  const { priceInr, hp, groceries, minutes } = SHOP_ITEMS[item];
  const later = advanceMinutes(state, minutes);
  return {
    ...later,
    mood: item === 'haircut' ? 'happy' : later.mood,
    outfit: item === 'pressing' ? 'formal' : later.outfit,
    brokenLeg: later.brokenLeg && item !== 'cast',
    brokenLamp: later.brokenLamp && item !== 'lamp',
    brokenBelt: later.brokenBelt && item !== 'belt',
    brokenMirror: later.brokenMirror && item !== 'mirror',
    brokenPhone: later.brokenPhone && item !== 'screen',
    stock: later.day !== state.day ? later.stock : { ...state.stock, [shop]: { ...state.stock[shop], [item]: left - 1 } },
    balanceInr: later.balanceInr - priceInr,
    needsMedicine: later.needsMedicine && item !== 'medicine',
    health: clamp(later.health + hp, 0, item === 'medicine' ? 100 : healthLimit(later)),
    groceries: state.groceries + groceries,
  };
}

export function refillGas(state: SimState): SimState {
  return { ...state, balanceInr: state.balanceInr - GAS_REFILL_INR, gasPercent: 100 };
}

// --- Scooter ---

/** How many kicks the old engine wants this time, from a roll of 0 to 1: one if he is lucky, five at worst. */
export function kicksNeeded(roll: number, wear = 0): number {
  roll = Math.min(0.99999, roll + wear / 400);
  const { firstKickChance, maxKicks } = SCOOTER;
  if (roll < firstKickChance) return 1;
  return 2 + Math.floor(((roll - firstKickChance) / (1 - firstKickChance)) * (maxKicks - 1));
}

export type Fuel = 'Regular' | 'XP95';

export type PushDestination = 'mechanic' | 'petrol_pump' | 'clinic';

export function pushDestination(state: SimState): PushDestination | null {
  if (state.brokenBelt) return 'mechanic';
  if (state.petrolL <= 0) return 'petrol_pump';
  if (state.brokenLeg) return 'clinic';
  return null;
}

export function scooterPerformance({ xpShare, brokenMirror }: SimState) {
  return { torque: 1 + 0.25 * xpShare, speed: (1 + 0.15 * xpShare) * (brokenMirror ? 0.55 : 1) };
}

export function fuelPrice(fuel: Fuel): number {
  return fuel === 'Regular' ? SCOOTER.petrolInrPerL : SCOOTER.xp95InrPerL;
}

/** Litres that fit in the tank and the wallet. */
export function petrolToBuy(state: SimState, fuel: Fuel = 'Regular'): number {
  return Math.max(0, Math.min(state.fuelStock[fuel], SCOOTER.tankL - state.petrolL, state.balanceInr / fuelPrice(fuel)));
}

export function fillPetrol(state: SimState, wantedL: number = SCOOTER.tankL, fuel: Fuel = 'Regular'): SimState {
  const litres = Math.min(wantedL, petrolToBuy(state, fuel));
  if (litres <= 0) return state;
  return {
    ...state,
    fuelStock: { ...state.fuelStock, [fuel]: state.fuelStock[fuel] - litres },
    petrolL: state.petrolL + litres,
    xpShare: (state.petrolL * state.xpShare + (fuel === 'XP95' ? litres : 0)) / (state.petrolL + litres),
    balanceInr: Math.max(0, state.balanceInr - litres * fuelPrice(fuel)),
  };
}

export function burnPetrol(state: SimState, distancePx: number): SimState {
  if (distancePx <= 0 || !state.petrolL) return state;
  const usage = distancePx * SCOOTER.litresPerPx * (1 + state.wear / 250);
  const wear = clamp(state.wear + distancePx * 100 / SCOOTER.serviceIntervalPx);
  const petrolL = Math.max(0, state.petrolL - usage);
  return { ...state, wear, petrolL, xpShare: petrolL ? state.xpShare : 0 };
}

export function serviceScooter(state: SimState): SimState {
  if (!state.wear || state.balanceInr < SCOOTER.serviceInr) return state;
  const later = advanceMinutes(state, SCOOTER.serviceMinutes);
  return { ...later, wear: 0, balanceInr: later.balanceInr - SCOOTER.serviceInr };
}

// --- Traffic police ---

function absoluteMinute(state: SimState): number {
  return (state.day - 1) * DAY + state.minuteOfDay;
}

export function recordRedLight(state: SimState, roll: number): SimState {
  if (!state.riding || state.challanDay === state.day || roll >= POLICE.cameraChance) return state;
  return { ...state, cameraDue: [...state.cameraDue, absoluteMinute(state) + POLICE.deliveryMinutes] };
}

function deliverChallans(next: SimState): void {
  const now = absoluteMinute(next);
  if (next.cameraDue[0] > now) return;
  const remaining = next.cameraDue.filter(due => due > now);
  const count = next.cameraDue.length - remaining.length;
  next.cameraDue = remaining;
  next.balanceInr -= count * POLICE.redLightInr;
  next.cameraFines += count;
}

export function payBribe(state: SimState): SimState {
  return { ...state, balanceInr: state.balanceInr - POLICE.bribeInr, mood: 'annoyed' };
}

/** Dearer than a bribe, but the receipt covers him for the rest of the day. */
export function payChallan(state: SimState): SimState {
  if (state.challanDay === state.day) return state;
  return { ...state, cameraDue: [], balanceInr: state.balanceInr - POLICE.challanInr, challanDay: state.day, mood: 'annoyed' };
}

// --- Work and rent ---

export function isSunday(day: number): boolean {
  return day % 7 === 0;
}

export function isWorkTime(state: SimState): boolean {
  const { startMinute, endMinute } = companyFor(state);
  return !isSunday(state.day) && state.minuteOfDay >= startMinute && state.minuteOfDay < endMinute;
}

export function qualifiesToday(state: SimState): boolean {
  const { lateMinute, targetMinutes } = companyFor(state);
  return !isSunday(state.day) && state.incident?.stage !== 'jail' && state.arrivedAt !== null && state.arrivedAt <= lateMinute &&
    state.workedToday >= targetMinutes && state.outsideMinutes === 0;
}

export function applyWork(state: SimState, minutes: number): SimState {
  if (gameOver(state) || state.incident || state.zone !== 'office' || !isWorkTime(state)) return state;
  const end = Math.min(state.minuteOfDay + minutes, companyFor(state).endMinute);
  let next = state;
  while (next.minuteOfDay < end && next.health > 0 && !gameOver(next)) next = tick(next);
  const worked = next.minuteOfDay - state.minuteOfDay;
  const wages = Math.round(worked * JOB.wageInrPerMin * careerPayMultiplier(state));
  return { ...next, monthPay: next.monthPay + wages, workedToday: next.workedToday + worked };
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
    zoneLabel: state.zone === 'office' ? companyFor(state).name : ZONE_LABELS[state.zone],
    aqi,
    temperatureC: currentTemperature(state),
    aqiMeta: getAqiMeta(aqi),
    rentNote: rentNote(state),
  };
}
