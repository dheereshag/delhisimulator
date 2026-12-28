import { JOB } from './config.ts';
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
const DAILY_LOSS = (JOB.endMinute - JOB.startMinute) * JOB.outsidePenaltyInr;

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

export function releasePrice(days: number): number {
  return Math.max(100, BRIBE - 200 * days);
}

function jailDay(state: SimState, incident: Incident): SimState {
  const jailed: Incident = { ...incident, stage: 'jail', days: incident.days + 1 };
  const later = advanceMinutes({ ...state, incident: jailed }, 1440);
  return { ...later, needsMedicine: true, health: Math.max(1, state.health - 12), mood: 'annoyed' };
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
  if (!incident) return state;
  const { stage, days } = incident;
  if (stage === 'bill' || stage === 'warning') {
    if (choice === 'pay') return settle(state, incident);
    if (choice !== 'argue') return state;
    const later = advanceMinutes(state, 10);
    return { ...later, health: Math.max(1, later.health), incident: { ...incident, stage: stage === 'bill' ? 'warning' : 'police' } };
  }
  if (stage === 'police' || stage === 'jail') {
    if (choice === 'wait') return jailDay(state, incident);
    if (choice === 'bribe') return settle(state, incident, releasePrice(days));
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
  const { stage, days, hospitalBill } = incident;
  if (stage === 'recovery') return recoveryMenu(state, incident);
  if (stage === 'bill' || stage === 'warning') {
    return {
      title: stage === 'bill' ? 'You hit a pedestrian. “My wrist! Who’s paying for the X-ray?”' : '“One more excuse and I’m calling the police.”',
      options: [
        { id: 'pay', label: `Pay hospital bill · ₹${hospitalBill}` },
        { id: 'argue', label: stage === 'bill' ? 'Dispute the bill · 10 min' : 'Keep arguing · Police called · 10 min' },
      ],
    };
  }
  const jail = stage === 'jail';
  return {
    title: jail ? `Uttam Nagar lockup · ${days}d served · ₹${days * DAILY_LOSS} lost pay. The bill still stands.`
      : 'The officer arrives. “Pay the hospital and my cut, or spend the night inside.”',
    options: [
      { id: 'bribe', label: `Bribe ₹${releasePrice(days)} + bill ₹${hospitalBill} · Debt allowed` },
      { id: 'wait', label: `${jail ? 'Stay' : 'Refuse'} · 24h · −12 HP · −₹${DAILY_LOSS} · Next bribe ₹${releasePrice(days + 1)}` },
    ],
  };
}
