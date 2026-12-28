import { gameOver } from './finance.ts';
import { advanceMinutes } from './simulation.ts';
import type { Menu, SimState } from './types.ts';

export interface Incident {
  kind: 'bull' | 'pedestrian' | 'crash';
  stage: 'bill' | 'warning' | 'police' | 'jail' | 'recovery';
  days: number;
  hospitalBill: number;
  fell: boolean;
  damage: number;
}

const BRIBE = 900;
const AMBULANCE = 250;

export function impact(state: SimState, kind: Incident['kind'], speed: number, roll = Math.random): SimState {
  if (state.incident) return state;
  const fast = Math.abs(speed) >= 180;
  const fell = kind === 'bull' || roll() < (fast ? 0.8 : 0.35);
  const severity = fell ? (state.riding && !state.helmet ? 32 : 19) : 5;
  const damage = Math.max(0, Math.min(Math.floor(state.health) - 1, severity));
  const hospitalBill = kind === 'pedestrian' ? (fast ? 850 : 350) : 0;
  return {
    ...state,
    health: Math.max(1, state.health - damage),
    mood: 'annoyed',
    wear: Math.min(100, state.wear + (state.riding ? (fell ? 20 : 7) : 0)),
    brokenLeg: state.brokenLeg || (fell && roll() < (fast ? 0.4 : 0.18)),
    brokenPhone: state.brokenPhone || (fell && roll() < 0.45),
    brokenMirror: state.brokenMirror || (state.riding && roll() < (fell ? 0.7 : 0.2)),
    incident: { kind, stage: hospitalBill ? 'bill' : 'recovery', days: 0, hospitalBill, fell, damage },
  };
}

const shifts = [
  { id: 'packing', task: 'Fold paper bags', hours: 4, pay: 110, strain: 0 },
  { id: 'kitchen', task: 'Prep meals', hours: 6, pay: 180, strain: 2 },
  { id: 'binding', task: 'Bind registers', hours: 8, pay: 250, strain: 4 },
];

function jailDay(state: SimState, incident: Incident, choice: string): SimState {
  const shift = shifts.find(({ id }) => id === choice);
  if (choice !== 'wait' && (!shift || incident.stage !== 'jail')) return state;
  const jailed: Incident = { ...incident, stage: 'jail', days: incident.days + 1 };
  const later = advanceMinutes({ ...state, incident: jailed }, 1440);
  if (gameOver(later)) return later;
  return {
    ...later, needsMedicine: true, mood: 'annoyed',
    balanceInr: later.balanceInr + (shift?.pay ?? 0),
    health: Math.max(1, state.health - 12 - (shift?.strain ?? 0)),
  };
}

function custodyMenu(state: SimState, { days, hospitalBill, stage }: Incident): Menu {
  const jailed = stage === 'jail';
  const warning = state.balanceInr < BRIBE + hospitalBill ? ' · Game over' : '';
  return {
    title: jailed ? `Lockup · Day ${days} · ₹${Math.floor(state.balanceInr)} cash · ₹${state.pendingDeductionInr} off wages. One shift per 24h.`
      : 'The officer arrives. “Pay the hospital and my cut, or spend the night inside.”',
    options: [
      ...(jailed ? shifts.map(({ id, task, hours, pay, strain }) => ({
        id, label: `${task} · ${hours}h · +₹${pay} · −${12 + strain} HP`,
      })) : []),
      { id: 'wait', label: `${jailed ? 'Rest' : 'Refuse'} · 24h · −12 HP · Missed shifts dock pay` },
      { id: 'bribe', label: `Bribe ₹${BRIBE} + bill ₹${hospitalBill}${warning}` },
    ],
  };
}

function settle(state: SimState, incident: Incident, extra = 0): SimState {
  return {
    ...state,
    balanceInr: state.balanceInr - incident.hospitalBill - extra,
    incident: { ...incident, stage: 'recovery', hospitalBill: 0 },
  };
}

/** A disputed bill remains due even if the police intervene. */
export function resolveIncident(state: SimState, choice: string): SimState {
  const incident = state.incident;
  if (!incident || gameOver(state)) return state;
  const { stage } = incident;
  if (stage === 'bill' || stage === 'warning') {
    if (choice === 'pay') return settle(state, incident);
    if (choice !== 'argue') return state;
    const later = advanceMinutes(state, 10);
    return { ...later, health: Math.max(1, later.health), incident: { ...incident, stage: stage === 'bill' ? 'warning' : 'police' } };
  }
  if (stage === 'police' || stage === 'jail') {
    return choice === 'bribe' ? settle(state, incident, BRIBE) : jailDay(state, incident, choice);
  }
  if (stage !== 'recovery') return state;
  if (choice === 'leave') return { ...state, incident: null };
  if (choice !== 'ambulance') return state;
  const later = advanceMinutes(state, 30);
  return { ...later, balanceInr: later.balanceInr - AMBULANCE, health: Math.max(20, later.health), incident: null };
}

export function damageList(state: SimState): string[] {
  const issues = [];
  if (state.needsMedicine) issues.push('Health cap 88 → Buy medication');
  if (state.brokenLeg) issues.push('Fracture → Life Care Hospital');
  if (state.brokenPhone) issues.push('Screen → Raju Mobile');
  if (state.brokenMirror) issues.push('Broken mirror · Slow → Motor Works');
  return issues;
}

function recoveryMenu(state: SimState, incident: Incident): Menu {
  const cause = { bull: 'The bull charged!', pedestrian: 'Hospital bill settled.', crash: 'Scooter crash!' };
  const details = [cause[incident.kind], incident.fell ? 'You fell.' : '', `Impact −${incident.damage} HP`, ...damageList(state)].filter(Boolean);
  return {
    title: details.join(' · '),
    options: [
      { id: 'leave', label: state.brokenLeg ? 'Limp to hospital · No riding' : 'Get back up' },
      { id: 'ambulance', label: `Ambulance to Life Care · ₹${AMBULANCE} · 30 min · Stabilise to 20 HP` },
    ],
  };
}

export function incidentMenu(state: SimState): Menu {
  const incident = state.incident!;
  const { stage, hospitalBill } = incident;
  if (stage === 'recovery') return recoveryMenu(state, incident);
  if (stage === 'bill' || stage === 'warning') {
    return {
      title: stage === 'bill' ? 'You hit a pedestrian. “My wrist! Who’s paying for the X-ray?”' : '“One more excuse and I’m calling the police.”',
      options: [
        { id: 'pay', label: `Pay hospital bill · ₹${hospitalBill}${state.balanceInr < hospitalBill ? ' · Game over' : ''}` },
        { id: 'argue', label: stage === 'bill' ? 'Dispute the bill · 10 min' : 'Keep arguing · Police called · 10 min' },
      ],
    };
  }
  return custodyMenu(state, incident);
}
