import * as z from 'zod';
import { SCOOTER_START } from '../places.ts';
import type { SimState } from '../types.ts';
import { energyPrice, isElectric, modelOf, MODEL_IDS, PX_PER_100KM, type ModelId, type VehicleModel } from './garage/catalogue.ts';
import { SITTER_IDS, type SitterId } from './garage/company.ts';
import { FAULTS, repairShare, type FaultId } from './garage/faults.ts';
import { ROOM_IDS } from './garage/rooms.ts';
import { exShowroom } from './garage/sheet.ts';
import { perk } from './flat.ts';
import { buyOnLoan, holding, owedOn, patchLoans, TERMS } from './loans.ts';

/** The one he came with. Everything else is `bike:4` or `car:5`, and keeps that name for life. */
export const OLD_SCOOTER = 'scooter';

const damageSchema = z.object({ belt: z.boolean(), lamp: z.boolean(), mirror: z.boolean() });
const pointSchema = z.object({ x: z.number(), y: z.number() });

const ownedSchema = z.object({
  key: z.string(),
  model: z.enum(MODEL_IDS),
  paint: z.int().min(0).default(0),
  day: z.int().default(0),
  paid: z.number().min(0).default(0),
  from: z.enum(['new', 'used', 'yard']).default('new'),
  /** While he is using it the state itself keeps these three. */
  fuel: z.number().min(0).default(0),
  wear: z.number().min(0).max(100).default(0),
  damage: damageSchema.default({ belt: false, lamp: false, mirror: false }),
  at: pointSchema.default({ ...SCOOTER_START }),
  heading: z.number().default(-0.5),
  /** On the clock, which a used one has already run up. */
  km: z.number().min(0).default(0),
  scratches: z.int().min(0).default(0),
  flat: z.boolean().default(false),
  faults: z.array(z.enum(Object.keys(FAULTS) as FaultId[])).default([]),
  /** Last days of the insurance and of the pollution certificate. */
  insured: z.int().default(0),
  clean: z.int().default(60),
  charging: z.boolean().default(false),
  /** With somebody else until this day. */
  lent: z.object({ to: z.string(), back: z.int() }).nullable().default(null),
});
export type Owned = z.infer<typeof ownedSchema>;

const newScooter = (): Owned => ownedSchema.parse({ key: OLD_SCOOTER, model: 'step', from: 'used', insured: 60, at: SCOOTER_START, heading: Math.PI / 2 });

export const garageSchema = z.object({
  owned: z.array(ownedSchema).default(() => [newScooter()]),
  /** The one F gets him on to. */
  current: z.string().default(OLD_SCOOTER),
  nextId: z.int().positive().default(1),
  /** Out for a test drive with somebody else’s. */
  trial: z.object({ model: z.enum(MODEL_IDS), paint: z.int().min(0) }).nullable().default(null),
  /** Whoever is in the car with him. */
  company: z.array(z.enum(SITTER_IDS)).default([]).catch([]),
  /** How often he has driven each of them somewhere. */
  lifts: z.record(z.string(), z.int()).default({}),
  /** The showroom he is standing in, so that it is still there after a break. */
  room: z.enum(ROOM_IDS).nullable().default(null),
  /** The door he came in by and the kerb outside it, for a showroom whose street somebody else built. */
  way: z.object({ door: pointSchema, curb: pointSchema }).nullable().default(null),
  /** Paid up with the man who watches parked cars, until this day. */
  watched: z.int().default(0),
  /** The last day of everything that happens once, or once a day. */
  did: z.record(z.string(), z.int()).default({}),
  /** Who has the old scooter now that it is not his. */
  given: z.object({ to: z.string(), day: z.int() }).nullable().default(null),
});
export type Garage = z.infer<typeof garageSchema>;

export const initialGarage = (): Garage => garageSchema.parse({});

export function patchGarage(state: SimState, change: Partial<Garage>): SimState {
  return { ...state, life: { ...state.life, garage: { ...state.life.garage, ...change } } };
}

export function patchOwned(state: SimState, key: string, change: Partial<Owned>): SimState {
  return patchGarage(state, { owned: state.life.garage.owned.map(one => one.key === key ? { ...one, ...change } : one) });
}

export const did = (state: SimState, id: string): SimState => patchGarage(state, { did: { ...state.life.garage.did, [id]: state.day } });
export const everDid = (state: SimState, id: string): boolean => id in state.life.garage.did;
export const didToday = (state: SimState, id: string): boolean => state.life.garage.did[id] === state.day;

/** One more time that somebody has been brought where they wanted to go. */
export function droveSomewhere(state: SimState, who: SitterId): SimState {
  const { lifts } = state.life.garage;
  return patchGarage(state, { lifts: { ...lifts, [who]: (lifts[who] ?? 0) + 1 } });
}

export const ownedBy = (state: SimState, key: string): Owned | undefined => state.life.garage.owned.find(one => one.key === key);

/** What he owns and is now using. */
export const currentOwned = (state: SimState): Owned => ownedBy(state, state.life.garage.current) ?? state.life.garage.owned[0];

/** What F gets him on to: his own, or somebody’s for ten minutes. */
export function wheelsOf(state: SimState): { id: ModelId; paint: number; model: VehicleModel } {
  const { model, paint } = state.life.garage.trial ?? currentOwned(state);
  return { id: model, paint, model: modelOf(model) };
}

export const inCar = (state: SimState): boolean => wheelsOf(state).model.wheels === 4;
export const silent = (state: SimState): boolean => isElectric(wheelsOf(state).id);
/** The old one has a kick starter and opinions. Nothing newer has either. */
export const kickStarted = (state: SimState): boolean => wheelsOf(state).id === 'step';

/** What the engine sounds like against the old one. From inside a car it is somebody else’s business. */
export function voiceOf(state: SimState): { pitch: number; loud: number } {
  const { pitch, rough, wheels } = wheelsOf(state).model;
  return { pitch, loud: silent(state) ? 0.3 : wheels === 4 ? 0.55 + 0.3 * rough : 0.85 + 0.3 * rough };
}

/** Words on the key that gets him on. */
export const boarding = (state: SimState): string => kickStarted(state) ? 'Scooter' : inCar(state) ? 'Drive' : 'Ride';

export const tankOf = (state: SimState): number => wheelsOf(state).model.tank;
/** Litres for every pixel. The carburettor from the Furniture app only fits the old scooter. */
export function burnPerPx(state: SimState): number {
  const { id, model } = wheelsOf(state);
  return model.per100 / PX_PER_100KM * (id === 'step' ? 1 - perk(state, 'mileage') : 1);
}

/** Whether he may use it today. */
export function usable(state: SimState, { key, lent }: Owned): boolean {
  return !lent && holding(state, key) === 'his';
}

/** Still in his name, even with the bank or with Rohit. */
export const garageOf = (state: SimState): Owned[] => state.life.garage.owned.filter(({ key }) => holding(state, key) !== 'lost');

// --- Getting off one and on to another ---

/** Puts what the state knows about the current one back into its own record. */
export function stash(state: SimState, at?: { x: number; y: number; heading?: number }): SimState {
  if (state.life.garage.trial) return state;
  return patchOwned(state, currentOwned(state).key, {
    fuel: state.petrolL, wear: state.wear, damage: { belt: state.brokenBelt, lamp: state.brokenLamp, mirror: state.brokenMirror },
    ...(at && { at: { x: at.x, y: at.y } }), ...(at?.heading !== undefined && { heading: at.heading }),
  });
}

function load(state: SimState, key: string): SimState {
  const { fuel, wear, damage } = ownedBy(state, key)!;
  return {
    ...patchGarage(state, { current: key }), petrolL: fuel, wear, xpShare: 0,
    brokenBelt: damage.belt, brokenLamp: damage.lamp, brokenMirror: damage.mirror,
  };
}

/** Leaves one where it stands and takes the keys of another. */
export function switchTo(state: SimState, key: string, at: { x: number; y: number; heading?: number }): SimState {
  const next = ownedBy(state, key);
  if (!next || !usable(state, next) || state.riding || state.pushing || key === state.life.garage.current) return state;
  return load(patchOwned(stash(state, at), key, { charging: false }), key);
}

/** The keys of something that is still his, once the current one is not. */
export function fallBack(state: SimState): SimState {
  if (usable(state, currentOwned(state))) return state;
  const next = garageOf(state).find(one => usable(state, one));
  return next ? load({ ...state, riding: false, pushing: false }, next.key) : bringBack(state);
}

/** Somebody who was given a scooter remembers who gave it, on the morning he has nothing to ride. */
function bringBack(state: SimState): SimState {
  const returned = { ...newScooter(), fuel: 2, wear: 40, insured: state.day + YEAR, clean: state.day + CERTIFICATE };
  const others = state.life.garage.owned.filter(({ key }) => key !== OLD_SCOOTER);
  return did(load(patchGarage({ ...state, riding: false, pushing: false }, { owned: [returned, ...others], given: null }), OLD_SCOOTER), 'returned');
}

/** Somebody else’s, full, clean, and with its owner in the other seat. */
export function startTrial(state: SimState, model: ModelId, paint: number, at: { x: number; y: number }): SimState {
  const parked = stash(state, at);
  return { ...patchGarage(parked, { trial: { model, paint } }), petrolL: modelOf(model).tank, wear: 0, xpShare: 0, brokenBelt: false, brokenLamp: false, brokenMirror: false };
}

export function endTrial(state: SimState): SimState {
  if (!state.life.garage.trial) return state;
  return load(patchGarage({ ...state, riding: false, pushing: false }, { trial: null }), currentOwned(state).key);
}

// --- Buying ---

/** Insurance runs for a year, which is eight weeks. */
const YEAR = 56;
const CERTIFICATE = 28;

export interface Deal {
  model: ModelId;
  paint: number;
  price: number;
  /** Length of the loan, or null for cash. */
  weeks: number | null;
  upFront?: number;
  from?: Owned['from'];
  faults?: FaultId[];
  km?: number;
  /** Key of the one he gives in exchange, and what for. */
  exchange?: { key: string; value: number } | null;
}

export const nextKey = (state: SimState, model: ModelId): string => `${modelOf(model).wheels === 4 ? 'car' : 'bike'}:${state.life.garage.nextId}`;

/** Pays, signs, and puts the papers in his name. Returns the state unchanged when either the bank or his pocket says no. */
export function buy(state: SimState, deal: Deal): SimState {
  const { model, weeks, upFront, exchange } = deal;
  const key = nextKey(state, model);
  const traded = exchange ? tradeIn(state, exchange.key, exchange.value) : state;
  if (exchange && traded === state) return state;
  const paid = weeks === null ? cash(traded, deal.price)
    : buyOnLoan(traded, { kind: 'vehicle', price: deal.price, weeks, label: modelOf(model).name, asset: key, upFront });
  if (paid === traded) return state;
  const signed = receive(paid, deal);
  // Whoever leaves his only one in exchange has nothing else to go home on.
  return ownedBy(signed, signed.life.garage.current) ? signed : load(signed, key);
}

/** Puts something that has been paid for in his name. */
export function receive(state: SimState, { model, paint, price, from, faults = [], km = 0 }: Omit<Deal, 'weeks'>): SimState {
  const { owned, nextId } = state.life.garage;
  const one: Owned = ownedSchema.parse({
    key: nextKey(state, model), model, paint, day: state.day, paid: price, from: from ?? 'new', fuel: modelOf(model).tank * (from ? 0.35 : 0.2),
    wear: from ? 45 : 0, faults, km, insured: state.day + YEAR, clean: state.day + CERTIFICATE,
  });
  return patchGarage(state, { owned: [...owned, one], nextId: nextId + 1 });
}

function cash(state: SimState, price: number): SimState {
  return state.balanceInr < price ? state : { ...state, balanceInr: state.balanceInr - price };
}

// --- What it is worth, and letting it go ---

const OLD_WORTH = 1200;

/** What it would fetch from somebody who is not in a hurry. */
export function worthOf(state: SimState, one: Owned): number {
  if (one.key === OLD_SCOOTER) return OLD_WORTH;
  const { resale } = modelOf(one.model);
  const price = one.from === 'new' ? exShowroom(one.model) * resale : one.paid;
  const aged = price * TERMS.vehicle.keeps ** ((state.day - one.day) / 7);
  return Math.max(500, Math.round(aged * (1 - Math.min(0.15, one.scratches * 0.015)) * (1 - repairShare(one.faults)) / 10) * 10);
}

/** What a dealer pays: he has rent too. Things from the yard come with a reputation. */
export const DEALER = { new: 0.85, used: 0.85, yard: 0.72 } as const;
export const dealerOffer = (state: SimState, one: Owned): number => Math.round(worthOf(state, one) * DEALER[one.from] / 10) * 10;

/** Nobody may be left without anything to ride. */
export function maySpare(state: SimState, key: string): boolean {
  const one = ownedBy(state, key);
  return !!one && usable(state, one) && garageOf(state).some(other => other.key !== key && usable(state, other));
}

/** The bank is paid first, out of the price and then out of his pocket. */
export function tradeIn(state: SimState, key: string, value: number): SimState {
  const one = ownedBy(state, key);
  const balanceInr = state.balanceInr + value - owedOn(state, key);
  if (!one || !usable(state, one) || balanceInr < 0) return state;
  const cleared = patchLoans({ ...state, balanceInr }, { active: state.life.loans.active.filter(({ asset }) => asset !== key) });
  const rest = cleared.life.garage.owned.filter(other => other !== one);
  const without = patchGarage(cleared, { owned: rest });
  const next = rest.find(other => usable(without, other));
  return key === state.life.garage.current && next ? load({ ...without, riding: false }, next.key) : without;
}

export function sell(state: SimState, key: string): SimState {
  const one = ownedBy(state, key);
  return one && maySpare(state, key) ? tradeIn(state, key, dealerOffer(state, one)) : state;
}

export function lend(state: SimState, key: string, to: string, days: number): SimState {
  if (!maySpare(state, key) || ownedBy(state, key)!.flat) return state;
  const parked = key === state.life.garage.current ? stash(state) : state;
  return fallBack(patchOwned(parked, key, { lent: { to, back: state.day + days } }));
}

/** Everything whose day has come, with the tank as friends leave it. */
export function returned(state: SimState): { state: SimState; back: Owned[] } {
  const back = state.life.garage.owned.filter(({ lent }) => lent && lent.back <= state.day);
  const next = back.reduce((s, { key, fuel, km }) => patchOwned(s, key, { lent: null, fuel: Math.min(fuel, 0.4), km: km + 64 }), state);
  return { state: next, back };
}

/** The old scooter, to somebody who needs it more. */
export function giveAway(state: SimState, to: string): SimState {
  if (!maySpare(state, OLD_SCOOTER)) return state;
  const others = state.life.garage.owned.filter(({ key }) => key !== OLD_SCOOTER);
  const away = patchGarage(state, { owned: others, given: { to, day: state.day } });
  return state.life.garage.current === OLD_SCOOTER ? load(away, others.find(one => usable(state, one))!.key) : away;
}

// --- Looking after it ---

/** Rupees and minutes for everything the workshop does. */
export function serviceBill({ model }: Pick<Owned, 'model'>): { cost: number; minutes: number } {
  const { shop, wheels } = modelOf(model);
  return wheels === 2 ? { cost: 160, minutes: 45 } : { cost: shop === 'marble' ? 4000 : 900, minutes: 75 };
}

/** Scratches, faults and a puncture together. Insurance pays half of the scratches. */
export function repairBill(state: SimState, one: Owned): number {
  const scratch = modelOf(one.model).wheels === 2 ? 60 : modelOf(one.model).shop === 'marble' ? 2500 : 350;
  const dents = one.scratches * scratch * (one.insured >= state.day ? 0.5 : 1);
  return Math.round((dents + (one.flat ? 80 : 0) + one.paid * repairShare(one.faults)) / 10) * 10;
}

export function service(state: SimState, key: string): SimState {
  const one = ownedBy(state, key);
  if (!one || state.balanceInr < serviceBill(one).cost) return state;
  const paid = { ...state, balanceInr: state.balanceInr - serviceBill(one).cost };
  return key === state.life.garage.current && !state.life.garage.trial ? { ...paid, wear: 0 } : patchOwned(paid, key, { wear: 0 });
}

export function repair(state: SimState, key: string): SimState {
  const one = ownedBy(state, key);
  if (!one || !repairBill(state, one) || state.balanceInr < repairBill(state, one)) return state;
  return patchOwned({ ...state, balanceInr: state.balanceInr - repairBill(state, one) }, key, { scratches: 0, flat: false, faults: [] });
}

export const premium = ({ model }: Pick<Owned, 'model'>): number => Math.round((modelOf(model).price.insurance * 0.9) / 10) * 10;

export function insure(state: SimState, key: string): SimState {
  const one = ownedBy(state, key);
  if (!one || state.balanceInr < premium(one)) return state;
  return patchOwned({ ...state, balanceInr: state.balanceInr - premium(one) }, key, { insured: Math.max(state.day, one.insured) + YEAR });
}

export const certificatePrice = ({ model }: Pick<Owned, 'model'>): number =>
  isElectric(model) ? 0 : modelOf(model).fuel === 'diesel' ? 140 : modelOf(model).wheels === 4 ? 110 : 80;

/** No certificate, no petrol. The man with the machine stands next to the pump, by coincidence. */
export const needsCertificate = (state: SimState, one: Owned): boolean => certificatePrice(one) > 0 && one.clean < state.day;

/** What a constable would like to see and cannot. There is nothing to insure on the smallest ones. */
export function missingPaper(state: SimState, one: Owned): 'certificate' | 'insurance' | null {
  if (needsCertificate(state, one)) return 'certificate';
  return premium(one) > 0 && one.insured < state.day ? 'insurance' : null;
}

export function certify(state: SimState, key: string): SimState {
  const one = ownedBy(state, key);
  const price = one ? certificatePrice(one) : 0;
  if (!one || !price || state.balanceInr < price) return state;
  return patchOwned({ ...state, balanceInr: state.balanceInr - price }, key, { clean: state.day + CERTIFICATE });
}

/** An honest week: fuel for the way he rides, a share of the insurance and the service, and somewhere to stand. */
export function weeklyCost(model: ModelId): number {
  const { per100, wheels, price: { insurance } } = modelOf(model);
  const fuel = per100 * energyPrice(model) * WEEKLY_PX / PX_PER_100KM;
  return Math.round((fuel + insurance / 8 + serviceBill({ model }).cost / 4 + (wheels === 4 ? PARKING.week : 0)) / 10) * 10;
}
const WEEKLY_PX = 45000;

// --- Charging ---

/** Minutes from empty to full from an ordinary socket. */
export const CHARGE_MINUTES = 210;

/** Everything that hangs on a wire fills up while the clock runs. */
export function charge(state: SimState, minutes: number): SimState {
  if (minutes <= 0) return state;
  const { key, charging } = currentOwned(state);
  if (!charging || state.life.garage.trial) return chargeParked(state, minutes);
  const full = tankOf(state);
  const topped = state.petrolL >= full ? state : { ...state, petrolL: Math.min(full, state.petrolL + full * minutes / CHARGE_MINUTES) };
  // Its own record sleeps until he gets off it for good.
  return patchOwned(chargeParked(patchOwned(topped, key, { charging: false }), minutes), key, { charging: true });
}

function chargeParked(state: SimState, minutes: number): SimState {
  return state.life.garage.owned.filter(one => one.charging && one.fuel < modelOf(one.model).tank).reduce((next, { key, model, fuel }) => {
    const { tank } = modelOf(model);
    return patchOwned(next, key, { fuel: Math.min(tank, fuel + tank * minutes / CHARGE_MINUTES) });
  }, state);
}

// --- Standing on the main road at night ---

export const PARKING = { night: 30, week: 180, mirror: 450 } as const;

/** Whether something left on the main road overnight has lost a mirror by the morning. `roll` is 0 to 1. */
export const robbed = (state: SimState, roll: number): boolean => state.life.garage.watched < state.day - 1 && roll < 1 / 6;

/** Pays the man who watches parked cars, for a night or for a week. */
export function payWatchman(state: SimState, nights: 1 | 7): SimState {
  const cost = nights === 7 ? PARKING.week : PARKING.night;
  if (state.balanceInr < cost) return state;
  return patchGarage({ ...state, balanceInr: state.balanceInr - cost }, { watched: Math.max(state.day - 1, state.life.garage.watched) + nights });
}
