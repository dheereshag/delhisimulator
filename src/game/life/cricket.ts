import type { CricketOptions, Mode } from '../minigames/cricket/contest.ts';
import type { RuleId } from '../minigames/cricket/rules.ts';
import { festivalOn } from '../calendar.ts';
import { SIDES } from '../minigames/cricket/teams.ts';
import type { MinigameResult } from '../minigames/base.ts';
import { advanceMinutes, atMost, isSunday } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { skyAt } from '../weather.ts';
import { applyEffects, money, type Effects } from './effects.ts';
import { patchLife } from './index.ts';
import { effort } from './needs.ts';
import type { Records } from './records.ts';

type Clock = Pick<SimState, 'day' | 'minuteOfDay'>;

/** When the others are on the ground: after four on weekdays, and all of Sunday. */
const HOURS = { weekday: [16 * 60, 19 * 60], sunday: [8 * 60, 19 * 60] } as const;

export const teamHours = (day: number): readonly [number, number] => isSunday(day) ? HOURS.sunday : HOURS.weekday;

/** Why nobody can play just now, or null. */
export function stopped({ day, minuteOfDay }: Clock): string | null {
  const { rain, fog, dust } = skyAt(day, minuteOfDay);
  if (rain > 0.12) return 'Rain stopped play. It has been waiting all day to do that.';
  if (dust > 0.6) return 'I cannot see the bat. I am holding the bat.';
  return fog > 0.75 ? 'Fog. The bowler is a rumour.' : null;
}

export function teamHere(clock: Clock): boolean {
  const [from, to] = teamHours(clock.day);
  // On Holi the ground belongs to everybody, and the ball would only be mistaken for a balloon.
  return clock.minuteOfDay >= from && clock.minuteOfDay < to && !stopped(clock) && festivalOn(clock.day)?.id !== 'holi';
}

// --- What a game costs and pays ---

/** Cash for the first win of the day, by place on the ladder. The losers pay it, in coins. */
export const PRIZES = [40, 50, 70, 90, 110, 140, 170, 200] as const;
export const CHAI = 40;
export const WINDOW = 50;

interface Kind { minutes: number; energy: number; fun: number; xp: number; rohit: number }
const KINDS: Record<Mode, Kind> = {
  match: { minutes: 30, energy: 9, fun: 14, xp: 10, rohit: 9 },
  cup: { minutes: 45, energy: 12, fun: 26, xp: 16, rohit: 25 },
  chase: { minutes: 12, energy: 4, fun: 6, xp: 4, rohit: 3 },
  practice: { minutes: 15, energy: 4, fun: 4, xp: 5, rohit: 0 },
};
/** Later games on the same day are only for the love of it. */
const AGAIN = 0.3;
/** Fewer balls than this are not practice. */
const WARM = 6;

export interface Fixture {
  mode: Mode;
  tier: number;
  /** Chai for eight, paid by the losers. */
  bet: boolean;
  rules: readonly RuleId[];
}

export const records = (state: SimState): Records => state.life.records;
export const ladder = (state: SimState): number => Math.min(records(state).cricketTier, SIDES.length - 1);
export const champion = (state: SimState): boolean => records(state).cricketTier >= SIDES.length;

const playedToday = (state: SimState, what: 'cricket' | 'cricketPrize'): boolean => records(state).playedOn[what] === state.day;
/** What the next win pays: once a day, whoever it is against. A chase pays a third. */
export function prizeFor(state: SimState, { mode, tier }: Pick<Fixture, 'mode' | 'tier'>): number {
  if (mode === 'practice' || mode === 'cup' || playedToday(state, 'cricketPrize')) return 0;
  return mode === 'chase' ? Math.max(10, Math.round(PRIZES[tier] / 30) * 10) : PRIZES[tier];
}

/** Nobody bets against somebody who has already won today. */
export const canBet = (state: SimState): boolean => state.balanceInr >= CHAI && !playedToday(state, 'cricketPrize');
export const tooTired = (state: SimState): boolean => state.life.needs.energy < 8;

/** What the minigame is told before it starts. */
export function optionsFor(state: SimState, { mode, tier, rules }: Fixture): CricketOptions {
  const { cricketTaught } = records(state);
  const { name, muscle } = state.life.body;
  return { mode, tier, rules, lesson: !cricketTaught, strength: Math.max(0, Math.min(1, (muscle - 25) / 60)), name };
}

/** What is said and shown when he is back on the street. */
export interface Report {
  state: SimState;
  /** He stayed long enough for it to count. */
  played: boolean;
  cash: number;
  /** What the glass man took. */
  glass: number;
  /** He has beaten somebody for the first time. */
  promoted: boolean;
  best: boolean;
}

/** What lies under a brick while they play: his share of the bet, and enough for one pane. */
export const stakeOf = (state: SimState, { bet, rules }: Fixture): number =>
  Math.min((bet ? CHAI : 0) + (rules.includes('window') ? WINDOW : 0), Math.max(0, Math.floor(state.balanceInr)));

/** Put down before the first ball and picked up after the last, so that whoever walks off in between leaves it there. */
export const moveStake = (state: SimState, amount: number): SimState => ({ ...state, balanceInr: state.balanceInr + amount });

/** Time, tiredness, money, friends and the board. Everything a game leaves behind. */
export function settleGame(before: SimState, fixture: Fixture, { finished, won, score, extra = {} }: MinigameResult): Report {
  const { mode, tier, rules, bet } = fixture;
  const balls = extra.balls ?? 0;
  const played = finished || (mode === 'practice' && balls >= WARM);
  const first = !playedToday(before, 'cricket') && played;
  const prize = won ? prizeFor(before, fixture) : 0;
  let state = applyEffects(advanceMinutes(before, played ? KINDS[mode].minutes : balls), leftBehind(before, fixture, played, won, first));
  const chai = bet ? won ? CHAI : -atMost(state, CHAI) : 0;
  const glass = rules.includes('window') ? Math.min((extra.windows ?? 0) * WINDOW, Math.max(0, state.balanceInr + prize + chai)) : 0;
  state = money(state, prize + chai - glass);
  if (played && mode !== 'practice') state = applyEffects(state, { stats: { cricketMatches: 1, cricketWins: won ? 1 : 0, cricketRuns: score, sixes: extra.sixes ?? 0 } });
  const promoted = won && (mode === 'match' || mode === 'cup') && tier === records(before).cricketTier;
  const best = mode !== 'practice' && score > records(before).cricketBest;
  return { state: remember(state, before.day, { first, prize, promoted, played, best: best ? score : 0 }), played, cash: prize + chai, glass, promoted, best };
}

function leftBehind(state: SimState, { mode }: Fixture, played: boolean, won: boolean, first: boolean): Effects {
  if (!played) return { energy: -1 };
  const { energy, fun, xp, rohit } = KINDS[mode];
  const share = first ? 1 : AGAIN;
  return { energy: -effort(state, energy), fun: fun * share * (won ? 1.3 : 1), xp: { fitness: xp * share }, friends: rohit ? { rohit: rohit * share } : {}, mood: won ? 'happy' : undefined };
}

interface Remembered { first: boolean; prize: number; promoted: boolean; played: boolean; best: number }

function remember(state: SimState, day: number, { first, prize, promoted, played, best }: Remembered): SimState {
  const { playedOn, cricketTier, cricketBest, cricketTaught } = records(state);
  return patchLife(state, 'records', {
    cricketBest: Math.max(cricketBest, best), cricketTier: cricketTier + (promoted ? 1 : 0), cricketTaught: cricketTaught || played,
    playedOn: { ...playedOn, ...(first && { cricket: day }), ...(prize && { cricketPrize: day }) },
  });
}

/** A ball rolled up to him and he sent it back. Worth a nod, once a day. */
export function returnBall(state: SimState): SimState {
  const { playedOn } = records(state);
  if (playedOn.cricketBall === state.day) return state;
  const next = applyEffects(state, { fun: 3, friends: { rohit: 3 } });
  return patchLife(next, 'records', { playedOn: { ...playedOn, cricketBall: state.day } });
}
