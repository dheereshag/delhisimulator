import type { Tracked } from '../../bridge.ts';
import { distance } from '../../format.ts';
import { cargoOf } from '../../life/gig/door.ts';
import { DISHES, DROPS, type Drop } from '../../life/gig/goods.ts';
import type { Job, Offer } from '../../life/gig.ts';
import { condition, FARE, JOINING_BONUS, minutesLeft, placeOf, WORN_OUT } from '../../life/gig/orders.ts';
import { BONUS, personOf } from '../../life/gig/settle.ts';
import { taught } from '../../life/quests/firstDays.ts';
import { stat } from '../../life/stats.ts';
import { absoluteMinute } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { Point } from '../world.ts';
import { distanceTo, inLane } from './way.ts';

/** Milliseconds a line stays up. */
export const readingTime = (words: string): number => Math.min(6500, 1600 + words.length * 42);

export const isFirst = (state: SimState): boolean => !stat(state, 'deliveries') && !stat(state, 'rides');

/** Where this job sends him next. */
export const nextStop = (job: Job): Point => job.stage === 'fetch' ? placeOf(job.from).at : job.found ? job.at : DROPS[job.to].at;

/** What makes this one worth thinking about. */
export function risk({ kind, dish, to }: Offer): string {
  if (kind === 'ride') return 'Smooth and legal';
  if (kind === 'walk') return 'On foot';
  if ((DROPS[to] as Drop).about) return 'Vague address';
  const { fragile, keep } = DISHES[dish!];
  if (fragile >= 1.7) return 'Very fragile';
  return fragile >= 1 ? 'Fragile' : keep === 'cold' ? 'Melts' : keep === 'hot' ? 'Best hot' : 'Easy';
}

/** Name and place, or only the name when the line is too narrow. */
const both = (name: string, place: string): string => name.length + place.length < 25 ? `${name} · ${place}` : name;

export function offerLine(state: SimState, from: Point): Tracked | null {
  const [offer, ...more] = state.life.gig.board;
  if (!offer) return null;
  const { icon, short } = cargoOf(offer);
  const start = placeOf(offer.from).at;
  const left = offer.until - absoluteMinute(state);
  const forever = left > 500;
  return {
    title: `₹${offer.fare} · ${distance(distanceTo(from, start) + offer.px)} · ${short}`,
    detail: `${forever ? '' : left + 's · '}[O] Take [X] Skip${more.length ? ` · +${more.length}` : ''}`,
    icon, order: 1, tone: left < 8 ? 'bad' : 'gold', target: start, offer: true, progress: forever ? undefined : left / 36,
  };
}

export function jobLine(state: SimState, job: Job, from: Point, scooter: Point): Tracked {
  const { icon } = cargoOf(job);
  const target = nextStop(job);
  const left = minutesLeft(state, job);
  const fetching = job.stage === 'fetch';
  const name = personOf(job).name;
  const what = fetching ? (job.kind === 'ride' ? `Pick up ${name}` : placeOf(job.from).name) : job.found ? both(name, DROPS[job.to].name) : 'Near the big tree · Who’s waving?';
  const quality = condition(state, job);
  const time = left >= 0 ? `${left} min` : `${-left} min late`;
  return {
    title: what,
    detail: coach(state, job, from, scooter) ?? `${distance(distanceTo(from, target))} · ${time}${fetching ? (left >= 0 ? ' left' : '') : ` · ${quality}% ${job.kind === 'ride' ? 'calm' : 'intact'}`}`,
    icon, order: 0, target, progress: Math.max(0.02, Math.min(1, left / job.minutes)),
    tone: left < 0 || quality < 45 ? 'bad' : left < 8 || quality < 85 ? 'gold' : 'good',
  };
}

/** Indoors there is no road to follow, only a clock that keeps running. */
export function indoorLine(state: SimState, job: Job): Tracked {
  const left = minutesLeft(state, job);
  return {
    title: job.stage === 'fetch' ? placeOf(job.from).name : both(personOf(job).name, DROPS[job.to].name), icon: cargoOf(job).icon, order: 0,
    detail: `${left >= 0 ? `${left} min left` : `${-left} min late`} · Back to the street`, tone: left < 8 ? 'bad' : 'gold',
  };
}

/** Further than this, nobody walks if there is a scooter. */
export const WALKABLE = 300;

/** The very first order, one step at a time. */
function coach(state: SimState, job: Job, from: Point, scooter: Point): string | null {
  if (!isFirst(state)) return null;
  const far = distanceTo(from, nextStop(job));
  if (!state.riding && far > WALKABLE) return inLane(scooter) && !inLane(from) ? 'Fetch the scooter from home' : 'Go to the scooter, press F';
  if (inLane(from)) return 'Ride out to the main road';
  if (far < 160) return job.stage === 'fetch' ? 'Stop at Sonu, press E' : 'Stop at Joseph, press E';
  return `Follow the arrows · ${distance(far)}`;
}

/** Energy that is worth a word, and minutes without orders that are. */
const TIRED = 20;
const QUIET = 9;

/** What to show while he has nothing to carry. */
export function idleLine(state: SimState): Tracked | null {
  const { online, doneToday, earnedOn, rating, nextAt } = state.life.gig;
  const { energy } = state.life.needs;
  if (!online) {
    if (!isFirst(state) || !taught(state, 'ride')) return null;
    return { title: 'Zaldi · Press O to go online', detail: `First order pays about ₹${FARE.base + JOINING_BONUS + 40}`, icon: 'gig-app', order: 5, offer: true };
  }
  const done = earnedOn === state.day ? doneToday : 0;
  const togo = BONUS.every - done % BONUS.every;
  const quiet = nextAt - absoluteMinute(state);
  const line = { icon: 'gig-app', order: 6, standing: true, progress: 1 - togo / BONUS.every } as const;
  if (energy < TIRED) return { ...line, title: 'Online · Getting tired', detail: `Energy ${Math.floor(energy)} · Logs out below ${WORN_OUT.energy}`, tone: 'bad' };
  if (quiet > QUIET) return { ...line, title: 'Online · Quiet right now', detail: `Next order in ${quiet} min or so` };
  return { ...line, title: 'Online · Looking for orders', detail: `${rating.toFixed(1)} stars · ${togo === 1 ? 'Next one' : togo + ' more'} for +₹${BONUS.rupees}` };
}
