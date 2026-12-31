import type { SimState } from '../../types.ts';
import { employed } from '../../companies.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { COUNTRIES, hasPassport, holds, papersOf, patchPapers, visaStatus, type Country } from '../papers.ts';

export interface Stop { name: string; /** Along the only railway line of this map. */ at: number }

export interface VisaRules {
  name: string;
  /** How the desk behaves. */
  manner: string;
  fee: number;
  /** Paid with the fee, for a leg that will not be broken. */
  insurance?: number;
  days: number;
  /** What has to lie in the bank for three nights. */
  line: number;
  nights: number;
  stops: readonly Stop[];
  needs: readonly ('leave' | 'plan' | 'interview')[];
  /** What the officer opens with, and closes with. */
  hello: string;
  yes: string;
}

export const VISAS: Record<Country, VisaRules> = {
  emirates: {
    name: 'The Emirates', manner: 'Fast, scented, slightly bored', fee: 6500, days: 1, line: 25_000, nights: 3, needs: [], stops: [{ name: 'Dubai', at: 0 }],
    hello: 'Welcome. Coffee? A date? The fruit, sir.', yes: 'Tomorrow. Perhaps tonight. Please take another date.',
  },
  singapore: {
    name: 'Singapore', manner: 'Correct to the millimetre', fee: 2100, days: 2, line: 30_000, nights: 3, needs: ['plan'], stops: [{ name: 'Chinatown', at: 0 }, { name: 'Little India', at: 1 }, { name: 'The East Coast', at: 2 }],
    hello: 'You are four minutes early. Please be on time.', yes: 'Approved for collection in two days at 10:00. Not 10:01.',
  },
  japan: {
    name: 'Japan', manner: 'Kind, exact, and in love with a table', fee: 1300, days: 3, line: 40_000, nights: 5, needs: ['plan', 'leave'],
    stops: [{ name: 'Tokyo', at: 0 }, { name: 'Hakone', at: 1 }, { name: 'Nagoya', at: 2 }, { name: 'Kyoto', at: 3 }, { name: 'Osaka', at: 4 }],
    hello: 'Thank you for your table. There is one empty box. We will wait.', yes: 'Your table is beautiful. We have shown it to a colleague.',
  },
  switzerland: {
    name: 'Switzerland', manner: 'Polite, and has already checked', fee: 12_700, insurance: 1500, days: 5, line: 100_000, nights: 5, needs: ['plan', 'leave', 'interview'],
    stops: [{ name: 'Zurich', at: 0 }, { name: 'Lucerne', at: 1 }, { name: 'Interlaken', at: 2 }, { name: 'Zermatt', at: 3 }],
    hello: 'We have your bank statement. We found it very readable.', yes: 'It is in order. That is the warmest thing we say.',
  },
  britain: {
    name: 'Britain', manner: 'Terribly sorry about all this', fee: 13_500, days: 5, line: 80_000, nights: 4, needs: ['plan', 'leave', 'interview'],
    stops: [{ name: 'London', at: 0 }, { name: 'Oxford', at: 1 }, { name: 'Bath', at: 2 }, { name: 'York', at: 2 }],
    hello: 'So sorry to have kept you. Page 61 of the form, if you would.', yes: 'Well, that all seems rather lovely. Mind the weather.',
  },
};

/** Two months, counted from the day it is stuck in. */
export const VALID = 56;
export const AGAIN = 3;
export const STEADY_NIGHTS = 3;
const KEEP = 5;

export const costOf = (country: Country): number => VISAS[country].fee + (VISAS[country].insurance ?? 0);

// --- Money that sleeps well ---

export const countNight = (state: SimState): SimState => patchPapers(state, { nights: [...papersOf(state).nights, Math.round(state.balanceInr)].slice(-KEEP) });
const lately = (state: SimState): number[] => papersOf(state).nights.slice(-STEADY_NIGHTS);

/** The least that lay there in the last three nights, or null before there have been three. */
export function steady(state: SimState): number | null {
  const nights = lately(state);
  return nights.length < STEADY_NIGHTS ? null : Math.min(...nights);
}
export const steadyEnough = (state: SimState, country: Country): boolean => (steady(state) ?? 0) >= VISAS[country].line;

// --- The day plan ---

export const planOf = (state: SimState, country: Country): number[] => papersOf(state).plans[country] ?? [];

export function setNight(state: SimState, country: Country, night: number, stop: number): SimState {
  const plan = [...planOf(state, country)];
  if (night > plan.length || night >= VISAS[country].nights || !VISAS[country].stops[stop]) return state;
  plan[night] = stop;
  return patchPapers(state, { plans: { ...papersOf(state).plans, [country]: plan } });
}

/** Everything that somebody with a ruler would notice about it. */
export function planProblem(state: SimState, country: Country): string | null {
  const { nights, stops } = VISAS[country];
  const plan = planOf(state, country);
  if (plan.length < nights) return `Night ${plan.length + 1} is empty. No night may be empty.`;
  const jump = plan.findIndex((stop, i) => i > 0 && Math.abs(stops[stop].at - stops[plan[i - 1]].at) > 1);
  if (jump > 0) return `From ${stops[plan[jump - 1]].name} to ${stops[plan[jump]].name} in one day? Nobody arrives there with luggage.`;
  if (stops[plan[0]].at > 1) return `The plane lands in ${stops[0].name}. The first night is too far away.`;
  if (stops[plan[nights - 1]].at > 1) return `The plane home leaves from ${stops[0].name}. The last night is too far away.`;
  if (new Set(plan).size < 2) return 'One bed for the whole journey. They would like to know what you are hiding from.';
  return null;
}

// --- What is missing ---

export interface Requirement { label: string; met: boolean; note?: string }

export function requirements(state: SimState, country: Country): Requirement[] {
  const { line, needs } = VISAS[country];
  const low = steady(state);
  return [
    { label: 'Passport', met: hasPassport(state) },
    { label: 'Photographs, two', met: holds(state, 'photos') },
    { label: `₹${line.toLocaleString('en-US')} in the bank, three nights running`, met: steadyEnough(state, country), note: low === null ? 'Nobody has counted three nights yet' : `Lowest of the last three: ₹${low.toLocaleString('en-US')}` },
    ...(needs.includes('plan') ? [{ label: 'A plan for every night', met: !planProblem(state, country), note: planProblem(state, country) ?? undefined }] : []),
    ...(needs.includes('leave') ? [{ label: 'A letter that says you will be back', met: holds(state, 'leave') }] : []),
  ];
}

export function applyProblem(state: SimState, country: Country): string | null {
  const visa = papersOf(state).visas[country];
  const elsewhere = COUNTRIES.find(id => visaStatus(state, id) === 'waiting');
  if (elsewhere) return elsewhere === country ? 'They are reading it' : `The passport is with ${VISAS[elsewhere].name}. There is only one of it`;
  if (visaStatus(state, country) === 'granted') return 'It is in the passport already';
  if (visa?.status === 'refused' && state.day < visa.day + AGAIN) return `Again from day ${visa.day + AGAIN}`;
  const gap = requirements(state, country).find(({ met }) => !met);
  if (gap) return `Still needed: ${gap.label}`;
  return state.balanceInr < costOf(country) ? 'The fee is more than you have' : null;
}

// --- The interview ---

export interface Asked { text: string; options: readonly string[]; right: readonly number[] }

export const SECONDS = 8;
export const MOST_WRONG = 1;
const QUESTIONS = 5;
const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth'] as const;

/** Rearranged, so that the honest answer is not always the first. */
function mixed(text: string, right: readonly string[], wrong: readonly string[], seed: number): Asked {
  const options = [...right, ...wrong].map((words, i) => ({ words, order: dayRoll(seed, 900 + i) })).sort((a, b) => a.order - b.order).map(({ words }) => words);
  return { text, options, right: right.map(words => options.indexOf(words)) };
}

/** About the plan he made himself, his money and his mother. Whoever has been abroad before is asked one question less. */
export function interview(state: SimState, country: Country): Asked[] {
  const { stops, name, nights } = VISAS[country];
  const plan = planOf(state, country);
  const seed = state.day * 11 + COUNTRIES.indexOf(country);
  const night = 1 + Math.floor(dayRoll(seed, 921) * (nights - 1));
  const names = stops.map(stop => stop.name);
  const bed = names[plan[night]];
  const low = steady(state) ?? 0;
  const asked = [
    mixed(`Where do you sleep on the ${ORDINAL[night]} night?`, [bed], names.filter(one => one !== bed).slice(0, 2), seed),
    mixed('Why will you return?', employed(state) ? ['My job. They have my charger', 'My mother would come and get me'] : ['My mother would come and get me', 'The rent is due and so am I'], ['Will I?'], seed + 1),
    mixed('How many nights in total?', [String(nights)], [String(nights + 2), 'As many as you like'], seed + 2),
    mixed('How much is in your account, about?', [`More than ₹${(Math.floor(low / 10_000) * 10_000).toLocaleString('en-US')}`], ['Enough', 'Ask me tomorrow'], seed + 3),
    mixed('Who pays for this journey?', ['I do'], ['A friend. You do not know him', 'It is a surprise'], seed + 4),
    mixed(`Do you know anybody in ${name.replace('The ', 'the ')}?`, ['Not yet'], ['Everybody', 'Who told you?'], seed + 5),
  ];
  return asked.slice(0, papersOf(state).stamps.length ? QUESTIONS - 1 : QUESTIONS);
}

export const passed = (wrong: number): boolean => wrong <= MOST_WRONG;

// --- And the answer ---

export function applyFor(state: SimState, country: Country): SimState {
  if (applyProblem(state, country)) return state;
  return applyEffects(patchPapers(state, { visas: { ...papersOf(state).visas, [country]: { status: 'waiting', day: state.day + VISAS[country].days, until: 0, reason: '' } } }), { cash: -costOf(country), xp: { smarts: 10 } });
}

/** The fee stays there. So does the reason, printed, in a sentence without a person in it. */
export function refuse(state: SimState, country: Country, reason: string): SimState {
  return applyEffects(patchPapers(state, { visas: { ...papersOf(state).visas, [country]: { status: 'refused', day: state.day, until: 0, reason } } }), { cash: -VISAS[country].fee });
}

/** Whatever has come back overnight. */
export function visasReady(state: SimState): { state: SimState; ready: Country[] } {
  const { visas } = papersOf(state);
  const ready = COUNTRIES.filter(id => visas[id]?.status === 'waiting' && state.day >= visas[id].day);
  if (!ready.length) return { state, ready };
  const given = Object.fromEntries(ready.map(id => [id, { status: 'granted' as const, day: state.day, until: state.day + VALID, reason: '' }]));
  return { state: patchPapers(state, { visas: { ...visas, ...given } }), ready };
}
