import { breathed, endure, roomTemperature } from './comfort.ts';
import { companyFor } from './companies.ts';
import { initialCareer, careerPayMultiplier } from './careerState.ts';
import { initialHygiene } from './hygiene.ts';
import { gameOver, isPayday, settleMidnight } from './finance.ts';
import { appetite, eat, rest, settleBody } from './life/body.ts';
import { applyEffects, money, type Effects } from './life/effects.ts';
import { cosiness, owns, perk } from './life/flat.ts';
import { wakingUp } from './life/flights/alarm.ts';
import { keepSome } from './life/flat/pastimes.ts';
import { tenancy } from './life/property/tenancy.ts';
import { burnPerPx, currentOwned, serviceBill, tankOf } from './life/garage.ts';
import { ARRIVES } from './life/abroad/places.ts';
import { airThere, warmthThere } from './life/abroad/sky.ts';
import { initialLife } from './life/index.ts';
import { abroadIn } from './life/journey.ts';
import { moodOf, tickNeeds } from './life/needs.ts';
import { dueBy, settleOffice } from './life/office/attendance.ts';
import { halfDay, onLeave } from './life/office/leave.ts';
import { gain, mastery } from './life/skills.ts';
import { track } from './life/stats.ts';
import { outdoorAqi, powerCut, temperatureAt } from './weather.ts';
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
    life: initialLife(),
    zone: 'room',
    day: 1,
    minuteOfDay: 7 * 60,
    balanceInr: 6000,
    monthPay: 0,
    previouslyPaid: 0,
    salarySlips: [],
    lastCredit: null,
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

/** The landlady has not switched him off. */
export function connected(state: SimState): boolean {
  return unpaidBill(state) <= POWER.cutoffInr && (daysLate(state) <= RENT.graceDays || tenancy(state).how === 'own');
}

/** Load-shedding takes the whole street down with him, unless he has an inverter. */
export function hasPower(state: SimState): boolean {
  return connected(state) && (owns(state, 'inverter') || !powerCut(state.day, state.minuteOfDay));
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
  const country = abroadIn(state);
  if (country) return airThere(ARRIVES[country]);
  const outside = outdoorAqi(state.day, state.minuteOfDay) * state.life.comfort.air;
  if (state.zone === 'office' || state.life.comfort.away) return AIR.officeAqi;
  if (state.zone === 'street') return outside;
  if (state.zone === 'corridor') return outside * AIR.corridorShare;
  return state.roomAqi;
}

function currentTemperature(state: SimState): number {
  const country = abroadIn(state);
  if (country) return warmthThere(ARRIVES[country], state.day, state.minuteOfDay);
  if (state.zone === 'office' || state.life.comfort.away) return 24;
  const outside = temperatureAt(state.day, state.minuteOfDay);
  if (state.zone === 'street') return outside;
  if (state.zone === 'corridor') return outside - 1;
  return roomTemperature(state);
}

export function healthDrainPerMin(aqi: number): number {
  return HEALTH.drainBasePerMin + HEALTH.drainPerAqiPerMin * aqi;
}

/** One careless day hurts. It takes several in a row to end in the clinic. */
export const weakness = (health: number): number => Math.min(1, HEALTH.savedShare + (1 - HEALTH.savedShare) * health / HEALTH.savesBelow);

export function healthLimit(state: SimState): number {
  return state.needsMedicine ? 88 : 100;
}

function tick(state: SimState): SimState {
  state = endure(state);
  const { purifierOn, roomDoorOpen } = state.devices;
  // An open door lets the smog back in, so the purifier only half works.
  const dirty = outdoorAqi(state.day, state.minuteOfDay) * AIR.roomShare * (1 - perk(state, 'air'));
  const pure = Math.min(dirty, AIR.roomPurifiedAqi);
  const cleanTo = roomDoorOpen ? (pure + dirty) / 2 : pure;
  const targetAqi = purifierOn && hasPower(state) ? cleanTo : dirty;

  const newDay = state.minuteOfDay + 1 >= DAY;
  const sleeping = state.phase === 'sleeping';
  const drain = healthDrainPerMin(breathed(state, currentAqi(state))) * weakness(state.health) * (state.day > HEALTH.gentleDays ? 1 : HEALTH.gentleShare);
  // Clean air makes for better sleep.
  const healthDelta = sleeping ? HEALTH.sleepGainPerMin * (state.roomAqi > 200 ? 0.6 : 1) : -drain;

  const detained = state.incident?.stage === 'jail';
  const shift = isWorkTime(state);
  const expected = shift && (state.arrivedAt !== null || !halfDay(state));
  const away = (sleeping || detained || (state.zone !== 'office' && state.arrivedAt !== null)) && expected;
  const next = {
    ...state,
    pendingDeductionInr: state.pendingDeductionInr + (away ? JOB.outsidePenaltyInr : 0),
    outsideMinutes: state.outsideMinutes + Number(away),
    day: state.day + (newDay ? 1 : 0),
    minuteOfDay: (state.minuteOfDay + 1) % DAY,
    health: detained ? state.health : clamp(state.health + healthDelta, 0, healthLimit(state)),
    roomAqi: state.roomAqi + (targetAqi - state.roomAqi) * AIR.roomMixPerMin,
    life: { ...state.life, needs: tickNeeds(state, shift && state.zone === 'office') },
    meterUnits: state.meterUnits + loadWatts(state) / 1000 / 60,
    workedToday: newDay ? 0 : state.workedToday,
    arrivedAt: newDay ? null : state.arrivedAt ?? (state.zone === 'office' && shift ? state.minuteOfDay : null),
  };
  if (next.cameraDue.length) deliverChallans(next);
  if (!newDay || gameOver(next)) return next;
  return startNextDay(state, next);
}

function countShift(next: SimState): void {
  next.career = { ...next.career, shifts: next.career.shifts + 1 };
  next.life = track(next, 'shifts').life;
}

function startNextDay(state: SimState, next: SimState): SimState {
  next.ticketBonus = 0;
  next.stock = dailyStock(next.day);
  next.fuelStock = { ...SCOOTER.dailySupply };
  next.outsideMinutes = 0;
  if (qualifiesToday(state)) next.goodDays++;
  if (state.workedToday >= JOB.shiftMinutes) countShift(next);
  if (isPayday(next.day)) {
    next.lastBonus = next.goodDays >= JOB.requiredDays ? JOB.bonusInr : 0;
    next.monthPay += next.lastBonus;
    next.goodDays = 0;
  }
  return settleMidnight(settleOffice(state, settleBody(next)));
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

/** The first thing he sees is his own wall. */
const wakeAtHome = (state: SimState): SimState => state.zone === 'room' ? applyEffects(state, { fun: cosiness(state) }) : state;

export function applySleep(state: SimState): SimState {
  const night = isBedtime(state.minuteOfDay);
  // Seven o'clock, unless there is a plane to catch or his body is still in another country.
  const { minute, rings } = wakingUp(state);
  const minutes = night ? minutesUntil(state.minuteOfDay, minute) : 60;
  const rested = advanceMinutes({ ...state, phase: 'sleeping' }, minutes);
  const woken = rest(night ? wakeAtHome(track(rested, 'nights')) : rested, minutes);
  return { ...woken, phase: night && rings ? 'alarm' : 'exploring', alarmRinging: night && rings, mood: night ? 'okay' : state.mood };
}

export function ringingMinute(state: SimState): SimState {
  return { ...advanceMinutes({ ...state, phase: 'sleeping' }, 1), phase: 'alarm' };
}

export function applySnooze(state: SimState): SimState {
  return { ...advanceMinutes({ ...state, phase: 'sleeping' }, 10), phase: 'alarm', alarmRinging: false };
}

/** Time passes and then the effects count. What he pays leaves his pocket first: a fine that comes meanwhile must not make a purchase fatal. */
export function takeTime(state: SimState, minutes: number, { cash = 0, ...effects }: Effects): SimState {
  const cost = Math.min(0, cash);
  return applyEffects(advanceMinutes(money(state, cost), minutes), { ...effects, cash: cash - cost });
}

/** Nobody chose this bill, so it takes what he has and never ends the run. */
export const atMost = ({ balanceInr }: Pick<SimState, 'balanceInr'>, bill: number): number => Math.min(bill, Math.max(0, balanceInr));

/** Out of HP: a clinic visit costs six hours and money. */
export function applyCollapse(state: SimState): SimState {
  const later = advanceMinutes({ ...state, phase: 'sleeping', zone: 'room', riding: false, pushing: false }, HEALTH.collapseMinutes);
  return {
    ...later,
    phase: 'exploring',
    health: HEALTH.collapseRecovery,
    balanceInr: later.balanceInr - atMost(later, HEALTH.collapseFeeInr),
  };
}

// --- Food and shopping ---

export function canCook(state: SimState, meal: MealId): boolean {
  return state.gasPercent >= MEALS[meal].gas && state.groceries >= MEALS[meal].groceries;
}

export function applyMeal(state: SimState, meal: MealId): SimState {
  if (!canCook(state, meal)) return state;
  const { minutes, gas, groceries, hp } = MEALS[meal];
  const cooked = eat(gain(track(advanceMinutes(state, minutes), 'meals'), 'cooking', minutes / 2), meal);
  return {
    ...keepSome(cooked, meal),
    gasPercent: cooked.gasPercent - gas,
    groceries: cooked.groceries - groceries,
    health: clamp(cooked.health + hp * (1 + 0.5 * mastery(state, 'cooking') + perk(state, 'meal')) / appetite(state), 0, healthLimit(cooked)),
  };
}

export function dailyStock(day: number): SimState['stock'] {
  return {
    general_store: { groceries: 1 + day % 3, samosa: 2 + day % 2 },
    // Something quick to eat has to be there on every day of the year.
    chai_tapri: { tea: 8 + day % 4, samosa: 4 + day % 3 },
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
  // The clinic mends a leg for whatever he has. And he pays before the time passes, because a fine may come with it.
  const price = item === 'cast' ? atMost(state, priceInr) : priceInr;
  let later = advanceMinutes(money(state, -price), minutes);
  if (item === 'tea' || item === 'samosa') later = eat(track(later, item === 'tea' ? 'chaiDrunk' : 'streetFood'), item);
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
    needsMedicine: later.needsMedicine && item !== 'medicine',
    health: clamp(later.health + hp, 0, item === 'medicine' ? 100 : healthLimit(later)),
    groceries: state.groceries + groceries,
  };
}

export function refillGas(state: SimState): SimState {
  return { ...state, balanceInr: state.balanceInr - GAS_REFILL_INR, gasPercent: 100 };
}

// --- Scooter ---

/** How many kicks the old engine wants this time, from a roll of 0 to 1: one if he is lucky, three at worst. */
export function kicksNeeded(roll: number, wear = 0): number {
  roll = Math.min(0.99999, roll + wear / 400);
  const { firstKickChance, maxKicks } = SCOOTER;
  if (roll < firstKickChance) return 1;
  return 2 + Math.floor(((roll - firstKickChance) / (1 - firstKickChance)) * (maxKicks - 1));
}

export type Fuel = 'Regular' | 'XP95';

/** What the pump and the dashboard call them. */
export const FUELS: Record<Fuel, string> = { Regular: 'Regular', XP95: 'Premium' };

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
  return Math.max(0, Math.min(state.fuelStock[fuel], tankOf(state) - state.petrolL, state.balanceInr / fuelPrice(fuel)));
}

export function fillPetrol(state: SimState, wantedL: number = tankOf(state), fuel: Fuel = 'Regular'): SimState {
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
  const usage = distancePx * burnPerPx(state) * (1 + state.wear / 250);
  const wear = clamp(state.wear + distancePx * 100 / SCOOTER.serviceIntervalPx);
  const petrolL = Math.max(0, state.petrolL - usage);
  return { ...state, wear, petrolL, xpShare: petrolL ? state.xpShare : 0 };
}

export function serviceScooter(state: SimState): SimState {
  const { cost, minutes } = serviceBill(currentOwned(state));
  if (!state.wear || state.balanceInr < cost) return state;
  return { ...advanceMinutes({ ...state, balanceInr: state.balanceInr - cost }, minutes), wear: 0 };
}

// --- Traffic police ---

/** Minutes since the first midnight, for anything that has to wait. */
export function absoluteMinute(state: SimState): number {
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
  next.balanceInr -= atMost(next, count * POLICE.redLightInr);
  next.cameraFines += count;
}

export function payBribe(state: SimState): SimState {
  return { ...state, balanceInr: state.balanceInr - POLICE.bribeInr, mood: 'annoyed' };
}

/** Dearer than a bribe, but the receipt covers him for the rest of the day. */
export function payChallan(state: SimState): SimState {
  if (state.challanDay === state.day) return state;
  return { ...state, cameraDue: [], balanceInr: state.balanceInr - atMost(state, POLICE.challanInr), challanDay: state.day, mood: 'annoyed' };
}

// --- Work and rent ---

export function isSunday(day: number): boolean {
  return day % 7 === 0;
}

export function isWorkTime(state: SimState): boolean {
  const { startMinute, endMinute } = companyFor(state);
  return state.minuteOfDay >= startMinute && state.minuteOfDay < endMinute && !onLeave(state);
}

export function qualifiesToday(state: SimState): boolean {
  const minutes = companyFor(state).targetMinutes / (halfDay(state) ? 2 : 1);
  return !onLeave(state) && state.incident?.stage !== 'jail' && state.arrivedAt !== null && state.arrivedAt <= dueBy(state) &&
    state.workedToday >= minutes && state.outsideMinutes === 0;
}

/** Good company works better, and so does Aman in a good mood. */
export function moodPay(state: SimState): number {
  return { happy: 1.1, okay: 1, annoyed: 0.9 }[moodOf(state)];
}

export function applyWork(state: SimState, minutes: number): SimState {
  if (gameOver(state) || state.incident || state.zone !== 'office' || !isWorkTime(state)) return state;
  const end = Math.min(state.minuteOfDay + minutes, companyFor(state).endMinute);
  let next = state;
  while (next.minuteOfDay < end && next.health > 0 && !gameOver(next)) next = tick(next);
  const worked = next.minuteOfDay - state.minuteOfDay;
  const wages = Math.round(worked * JOB.wageInrPerMin * careerPayMultiplier(state) * moodPay(state));
  return { ...next, monthPay: next.monthPay + wages, workedToday: next.workedToday + worked };
}

/** The landlady hangs on to the scooter key until she is paid. */
export function keyWithheld(state: SimState): boolean {
  return state.life.property.home === 'room' && daysLate(state) > RENT.keyDays;
}

export function rentOwed(state: SimState): number {
  const { amount, perDay } = tenancy(state);
  return amount + Math.min(daysLate(state), RENT.lateDaysMost) * perDay;
}

/** The coming month is paid for. Nobody takes money for the one after it. */
export const paidAhead = (state: SimState): boolean => state.rentDueDay - state.day > RENT.earlyDays;

export function payRent(state: SimState): SimState {
  if (paidAhead(state)) return state;
  return {
    ...state,
    balanceInr: state.balanceInr - rentOwed(state),
    rentDueDay: state.rentDueDay + RENT.everyDays,
  };
}

function rentNote(state: SimState): string {
  const days = state.rentDueDay - state.day;
  const when =
    days > 1 ? `due in ${days} days` : days === 1 ? 'due tomorrow' : days === 0 ? 'due today' : `${-days} ${days === -1 ? 'day' : 'days'} overdue`;
  return `${tenancy(state).word} ₹${rentOwed(state).toLocaleString('en-US')} · ${when}`;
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
