import { foresee, type Step, type Weather } from './ball.ts';
import type { Roll } from './bowler.ts';
import { DELIVERIES, HUSH, release, type Delivery } from './delivery.ts';
import { clamp, type Flat } from './field.ts';
import type { Player } from './players.ts';
import type { Rally } from './rally.ts';
import type { Agreed } from './rules.ts';
import type { Innings } from './score.ts';
import { DOWNSWING, SHOTS, type Attempt, type ShotId } from './strike.ts';

/** What a batter knows when the ball is let go. */
export interface Reading {
  player: Player;
  delivery: Delivery;
  /** What came before it in this over, latest last. */
  before: readonly Delivery[];
  innings: Innings;
  rules: Agreed;
  fielders: readonly Flat[];
  weather: Weather;
  /** It left the bowler's hand exactly as he meant it to. */
  sharp?: boolean;
  roll: Roll;
}

export interface Plan {
  attempt: Attempt;
  /** Seconds after release at which he starts his swing, or null to let it go. */
  at: number | null;
}

/** Between about -1 and 1, mostly near 0. */
const wobble = (roll: Roll): number => (roll() + roll() + roll() - 1.5) / 0.75;
/** Finer, square, between, straight and back again. */
export const AIMS = [-1.35, -1, -0.5, 0, 0.5, 1, 1.35] as const;

/** Pitched nearer to him than this it is at his toes, and a batter who has seen enough of those comes down the pitch by so many metres. */
const TOES = 2.2;
const DANCE = 1.1;
/** A clean release is this much harder to read. */
const SHARP = 1.3;

const alike = (a: Delivery, b: Delivery): boolean => a.kind === b.kind && Math.abs(a.length - b.length) < 1.4 && Math.abs(a.line - b.line) < 0.35;

/** How often he has seen this ball lately. */
export const seenBefore = (delivery: Delivery, before: readonly Delivery[]): number => before.filter(ball => alike(ball, delivery)).length;

/** Seconds by which he misjudges it. Something new is hard, and the same ball for the third time is a gift. */
export function misjudged(reading: Reading): number {
  const { player, delivery, before, sharp, roll } = reading;
  const same = seenBefore(delivery, before);
  const previous = before.at(-1);
  const change = previous ? DELIVERIES[previous.kind].speed * previous.pace - DELIVERIES[delivery.kind].speed * delivery.pace : 0;
  const spread = (0.106 - 0.066 * player.eye) * (sharp ? SHARP : 1) * clamp(1.15 - 0.22 * same, 0.6, 1.15) * (delivery.length < TOES ? 1.2 : 1);
  // After quick ones a slow ball is swung at too early, and the other way round.
  return wobble(roll) * spread - clamp(change, -8, 8) * 0.011 * (1.1 - player.eye);
}

const wanted = ({ innings }: Reading): number => innings.target === null ? 1.4 : innings.need / Math.max(1, innings.left);

function chooseShot(reading: Reading, height: number, forward: number): ShotId {
  const { player, delivery, innings, rules, roll } = reading;
  const hurry = clamp((wanted(reading) - 1.1) / 2.2, -0.3, 0.75) + (innings.left <= 3 ? 0.25 : 0);
  const free = rules.has('trial') && innings.facing.balls === 0;
  let nerve = player.risk * 0.6 + hurry + (free ? 0.8 : 0) + (roll() - 0.5) * 0.5;
  if (rules.has('sixout') && innings.left > 2 && innings.need > 6) nerve -= 0.45;
  if (rules.has('dots') && innings.facing.dots === 2) return nerve > 0.7 ? 'swing' : 'push';
  if (delivery.length < TOES && !forward) return nerve > 0.95 ? 'swing' : nerve > 0.2 ? 'push' : 'defend';
  // The same ball again is an invitation, unless it is at his toes.
  nerve += 0.2 * seenBefore(delivery, reading.before);
  if (nerve > 0.62) return 'swing';
  if (nerve > 0.42 && height > 0.3 && !rules.has('alive')) return 'loft';
  return nerve > 0.02 ? 'push' : 'defend';
}

/** The widest gap, with a weakness for the side he likes. */
export function chooseAim({ player, rules, fielders, roll }: Reading, line: number, height: number): number {
  const angle = (aim: number): number => aim * 50;
  const room = (aim: number): number => Math.min(...fielders.map(({ x, z }) => Math.abs(Math.atan2(x, z - 1.3) * 180 / Math.PI - angle(aim))));
  const score = (aim: number): number => Math.min(room(aim), 45) + 14 * player.side * Math.sign(aim) + (rules.has('leg') && aim < 0 ? -200 : 0)
    + (rules.has('drain') && aim >= 1 ? 12 : 0) + clamp(line, -0.6, 0.6) * 22 * Math.sign(aim)
    + (Math.abs(aim) >= 1 ? (height - 0.7) * 45 : (0.7 - height) * 20) + roll() * 34 * (1.2 - player.eye);
  return AIMS.map(aim => [score(aim), aim] as const).reduce((a, b) => a[0] > b[0] ? a : b)[1];
}

/** Everything he decides in the half second he has. */
export function plan(reading: Reading): Plan {
  const { player, delivery, before, rules, weather, roll } = reading;
  const path = foresee(release(delivery, rules.has('baby') ? HUSH : Infinity), 4, weather, 1 / 120);
  const at = (z: number): Step => path.find(step => step.z <= z) ?? path.at(-1)!;
  const forward = delivery.length < TOES && seenBefore(delivery, before) > 1 ? DANCE : 0;
  const { x, y } = at(1.5 + forward);
  const shot = chooseShot(reading, y, forward);
  const spin = Math.abs(DELIVERIES[delivery.kind].turn) + Math.abs(DELIVERIES[delivery.kind].swing) * 0.4;
  const stance = clamp(x + wobble(roll) * (0.12 + spin * 0.2) * (1.25 - player.eye), -0.9, 0.9);
  const attempt = { shot, aim: chooseAim(reading, x, y), stance, forward, power: player.power, eye: 1 };
  if (at(1).bounces > 1) return { attempt, at: null };
  if (Math.abs(x) > 1.3 && roll() < player.eye + 0.2) return { attempt, at: null };
  return { attempt, at: at(SHOTS[shot].at + forward).t - DOWNSWING + misjudged(reading) };
}

/** Shouts for runs, or thinks better of it. Bold runners need less room. */
export function runLikeHim(rally: Rally, bold: number, enough: boolean): void {
  const { running } = rally;
  if (rally.stage !== 'live' || rally.since < 0.15 || enough) return;
  const spare = 0.42 - 0.34 * bold;
  if (!running.moving) {
    if (rally.margin(running.solo ? 2 : 1) > spare) running.call();
  } else if (rally.margin(0) < -0.35) running.back();
}
