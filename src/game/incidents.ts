import { HEALTH } from './config.ts';
import { gameOver } from './finance.ts';
import { stat, track } from './life/stats.ts';
import { perk } from './life/flat.ts';
import { inCar } from './life/garage.ts';
import { buyTea, lockupMenu, serve, takeAlong, teaOption, type WayOut } from './lockup.ts';
import { advanceMinutes, atMost } from './simulation.ts';
import type { Menu, SimState } from './types.ts';

export interface Incident {
  kind: 'bull' | 'pedestrian' | 'crash';
  stage: 'bill' | 'warning' | 'police' | 'jail' | 'recovery';
  /** Nights he has sat there. */
  days: number;
  hospitalBill: number;
  fell: boolean;
  damage: number;
  /** The day on which he was taken along, pages of the register that he has typed, and whether he is typing now. */
  entered: number;
  typed: number;
  typing: boolean;
  /** How he got out, and who came for him. */
  out: WayOut | null;
  by: string | null;
}

export const HOSPITAL = { fast: 500, slow: 220 } as const;
export const AMBULANCE = 160;

/** Pixels a second into something solid: a rattle, a bounce that costs some paint, or a fall. */
const KNOCK = { felt: 60, hard: 125, fall: 215 } as const;
export type Knock = 'graze' | 'bump' | 'thump' | 'fall';

export function knockOf(closing: number): Knock {
  return closing < KNOCK.felt ? 'graze' : closing < KNOCK.hard ? 'bump' : closing < KNOCK.fall ? 'thump' : 'fall';
}

/** Faster hurts more, and a good helmet takes its share. Bulls do not care how fast he was. */
function severity(state: SimState, kind: Incident['kind'], speed: number, fell: boolean): number {
  if (!fell) return 5;
  if (kind === 'bull') return state.riding && !state.helmet ? 32 : 19;
  const pace = 0.7 + 0.5 * Math.min(1, Math.abs(speed) / 396);
  const armour = state.riding && state.helmet ? 1 - perk(state, 'armour') : 1;
  return Math.round((state.riding && !state.helmet ? 32 : 19) * pace * armour);
}

export function impact(state: SimState, kind: Incident['kind'], speed: number, roll = Math.random): SimState {
  if (state.incident) return state;
  if (kind === 'pedestrian') state = track(state, 'knocks');
  const fast = Math.abs(speed) >= 180;
  const boxed = state.riding && inCar(state);
  const fell = !boxed && (kind === 'bull' || roll() < (fast ? 0.8 : 0.35));
  const damage = Math.max(0, Math.min(Math.floor(state.health) - 1, severity(state, kind, speed, fell)));
  const hospitalBill = kind === 'pedestrian' ? (fast ? HOSPITAL.fast : HOSPITAL.slow) : 0;
  return {
    ...state,
    health: Math.max(1, state.health - damage),
    mood: 'annoyed',
    wear: Math.min(100, state.wear + (state.riding ? (fell ? 20 : 7) : 0)),
    brokenLeg: state.brokenLeg || (fell && roll() < (fast ? 0.4 : 0.18)),
    brokenPhone: state.brokenPhone || (fell && roll() < 0.45),
    brokenMirror: state.brokenMirror || (state.riding && roll() < (fell ? 0.7 : 0.2)),
    brokenLamp: state.brokenLamp || (state.riding && fell && roll() < 0.38),
    brokenBelt: state.brokenBelt || (state.riding && fell && roll() < (fast ? 0.28 : 0.08)),
    incident: { kind, stage: hospitalBill ? 'bill' : 'recovery', days: 0, hospitalBill, fell, damage, entered: 0, typed: 0, typing: false, out: null, by: null },
  };
}

/** As long as he is learning to ride, an X-ray is a round sum. */
const LEARNER_DAYS = 7;
const LEARNER_BILL = 100;

function learnersBill(before: SimState, after: SimState): SimState {
  if (before.day > LEARNER_DAYS || !after.incident) return after;
  return { ...after, incident: { ...after.incident, hospitalBill: Math.min(LEARNER_BILL, after.incident.hospitalBill) } };
}

/** The first two days on Delhi roads only bruise him. Nothing breaks that costs a week's pay. */
export function lucky(before: SimState, after: SimState): SimState {
  if (before.day > HEALTH.gentleDays || !after.incident) return learnersBill(before, after);
  const { brokenLeg, brokenPhone, brokenMirror, brokenLamp, brokenBelt } = before;
  return learnersBill(before, { ...after, brokenLeg, brokenPhone, brokenMirror, brokenLamp, brokenBelt });
}

function settle(state: SimState, incident: Incident, amount: number): SimState {
  return {
    ...state,
    balanceInr: state.balanceInr - amount,
    incident: { ...incident, stage: 'recovery', hospitalBill: 0 },
  };
}

/** Tea at the kerb saves him the drive. */
function onTheSpot(state: SimState, incident: Incident): SimState {
  const paid = buyTea(state, incident);
  return paid === state ? state : { ...paid, incident: { ...incident, stage: 'recovery', hospitalBill: 0 } };
}

/** A disputed bill remains due even if the police intervene. */
export function resolveIncident(state: SimState, choice: string): SimState {
  const incident = state.incident;
  if (!incident || gameOver(state)) return state;
  const { stage, hospitalBill } = incident;
  if (stage === 'bill' || stage === 'warning') {
    if (choice === 'pay') return settle(state, incident, atMost(state, hospitalBill));
    if (choice !== 'argue') return state;
    const later = advanceMinutes(state, 10);
    return { ...later, health: Math.max(1, later.health), incident: { ...incident, stage: stage === 'bill' ? 'warning' : 'police' } };
  }
  if (stage === 'jail') return serve(state, incident, choice);
  if (stage === 'police') return choice === 'station' ? takeAlong(state, incident) : choice === 'tea' ? onTheSpot(state, incident) : state;
  return choice === 'leave' ? { ...state, incident: null } : state;
}

export function canCallAmbulance(state: SimState): boolean {
  return state.phase === 'exploring' && !state.incident && !state.menu && !state.riding && !state.pushing &&
    (state.brokenLeg || state.health < 20);
}

export function callAmbulance(state: SimState): SimState {
  if (!canCallAmbulance(state)) return state;
  const later = advanceMinutes(state, 30);
  return { ...later, balanceInr: later.balanceInr - atMost(later, AMBULANCE), health: Math.max(20, later.health), zone: 'street' };
}

export function damageList(state: SimState): string[] {
  const issues = [];
  if (state.needsMedicine) issues.push('Health cap 88 → Buy medication');
  if (state.brokenLeg) issues.push('Fracture → Life Care Hospital');
  if (state.brokenPhone) issues.push('Screen → Raju Mobile');
  if (state.brokenBelt) issues.push('Drive belt snapped · Push to Motor Works');
  if (state.brokenLamp) issues.push('Headlamp smashed · No beam');
  if (state.brokenMirror) issues.push('Broken mirror · Slow → Motor Works');
  return issues;
}

/** What people say with one hand holding the other. A different one every time, as far as it goes. */
const STRUCK = [
  'You hit a pedestrian. “My wrist! Who’s paying for the X-ray?”',
  'You hit a pedestrian. “I was walking! That is all I was doing! I was good at it!”',
  'You hit a pedestrian. “My knee. It was the good one. I had a good one until today.”',
  'You hit a pedestrian. “Did you see that? Did everybody see that? Good. Nobody leaves.”',
  'You hit a pedestrian. “My ankle! And I had shoes on for a wedding!”',
  'You hit a pedestrian. “I am a dentist. I know exactly what this is going to cost you.”',
  'You hit a pedestrian. “Do not touch me. Do not go away. Stand there and look sorry.”',
] as const;

const struck = (state: SimState): string => STRUCK[Math.max(0, stat(state, 'knocks') - 1) % STRUCK.length];

export function incidentMenu(state: SimState): Menu | null {
  const incident = state.incident!;
  const { stage, hospitalBill } = incident;
  if (stage === 'recovery') return null;
  if (stage === 'bill' || stage === 'warning') {
    return {
      title: stage === 'bill' ? struck(state) : '“One more excuse and I’m calling the police.”',
      options: [
        { id: 'pay', label: state.balanceInr < hospitalBill ? `Empty your pockets · ₹${Math.floor(state.balanceInr)} of ₹${hospitalBill}` : `Pay hospital bill · ₹${hospitalBill}` },
        { id: 'argue', label: stage === 'bill' ? 'Dispute the bill · 10 min' : 'Keep arguing · Police called · 10 min' },
      ],
    };
  }
  if (stage === 'jail') return lockupMenu(state, incident);
  return {
    title: 'The officer has written something down, and likes it. “Now it is on paper. You can come with me, or we can have tea.”',
    options: [{ id: 'station', label: 'Go along, and see what is on the paper · 15 min' }, ...teaOption(state, incident)],
  };
}
