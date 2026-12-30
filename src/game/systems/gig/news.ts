import type { Card } from '../../bridge.ts';
import type { Job } from '../../life/gig.ts';
import { cargoOf } from '../../life/gig/door.ts';
import { TIERS } from '../../life/gig/orders.ts';
import { isRegular, REGULARS, type Regular } from '../../life/gig/regulars.ts';
import { BONUS, type Manner, type Result } from '../../life/gig/settle.ts';
import { stat } from '../../life/stats.ts';
import type { World } from '../world.ts';

const GOLD = 2;
const RECORDS = { day: 'Best day so far', week: 'Best week so far', streak: 'Longest streak so far' } as const;

function verdict(job: Job, { spare, condition, streak }: Result, manner: Manner): string {
  if (manner === 'left') return 'Full fare. The neighbour gives you a look instead of a tip.';
  const time = job.minutes > 100 ? 'No hurry on the first one' : spare >= 0 ? `${spare} min early` : `${-spare} min late`;
  const parts = [time, `${condition}% ${job.kind === 'ride' ? 'calm' : 'intact'}`];
  if (streak > 1) parts.push(`${streak} good ones in a row`);
  return parts.join(' · ');
}

const firstCard = (earned: number): Card => ({
  title: `₹${earned} earned`, kicker: 'First delivery', icon: 'gig-app', tone: 'gold', button: 'One more',
  lines: [
    'It arrived, and so did I. By Zaldi’s standards I’m management.',
    `Every fourth order of a day adds ₹${BONUS.rupees}. Rain, rush hour and late nights pay more.`,
    'P opens the phone. Zaldi keeps your stars, your regulars and your records there.',
  ],
});

const promotion = (tier: number): Card => ({
  title: `${TIERS[tier].name} rider`, kicker: 'Zaldi has noticed you', icon: tier === GOLD ? 'gig-jacket' : 'gig-star', tone: 'gold',
  lines: [`${TIERS[tier].perk}.`, tier === GOLD ? 'It has pockets. One of them is only for show.' : 'A certificate is attached. It’s a screenshot.'],
});

const keepsake = ({ name, gift }: Regular): Card => ({
  title: gift.label, kicker: `From ${name}`, icon: gift.icon, tone: 'good', button: 'Keep it',
  lines: [gift.note, 'They will still order. Now they just ask how I am first.'],
});

/** What the phone and the page make of a finished job: a few toasts now, and cards once he has stopped. */
export class News {
  private readonly world: World;
  private readonly cards: Card[] = [];
  private cardsIn = 0;

  constructor(world: World) {
    this.world = world;
  }

  /** `after` is how long the last words need, in seconds. */
  tell(job: Job, result: Result, manner: Manner, after: number): void {
    const { world } = this;
    const { fare, tip, bonus, records, perfect, stars } = result;
    const later = (ms: number, then: () => void): void => { world.scene.time.delayedCall(ms, then); };
    const rating = perfect ? 'Perfect' : stars === 1 ? '1 star' : `${stars} stars`;
    later(500, () => world.toast(`₹${fare + tip + bonus} · ${rating}`, {
      text: verdict(job, result, manner), icon: cargoOf(job).icon, tone: stars >= 4 ? 'good' : 'bad',
    }));
    if (bonus >= BONUS.rupees) later(1300, () => world.toast(`Fourth order · +₹${BONUS.rupees}`, {
      text: 'Every fourth one of the day. The app can count, then.', icon: 'cash', tone: 'gold',
    }));
    if (records.length) later(1900, () => world.toast(RECORDS[records[0]], { icon: 'gig-star', tone: 'gold' }));
    this.cardsIn = Math.max(2.6, after + 0.6);
    this.queue(job, result);
  }

  /** The few moments worth stopping for. */
  private queue({ who }: Job, { fare, tip, promoted }: Result): void {
    const { state } = this.world;
    if (stat(state, 'deliveries') + stat(state, 'rides') === 1) this.cards.push(firstCard(fare + tip));
    if (promoted !== null) this.cards.push(promotion(promoted));
    if (!isRegular(who)) return;
    const met = state.life.gig.met[who];
    if (met?.times === REGULARS[who].beats.length && met.day === state.day) this.cards.push(keepsake(REGULARS[who]));
  }

  /** Never while he is moving. */
  update(dt: number): void {
    const { world } = this;
    this.cardsIn -= dt;
    if (!this.cards.length || this.cardsIn > 0 || !world.free || Math.abs(world.speed) > 20) return;
    world.audio.cue('level-up');
    world.hud({ type: 'card', card: this.cards.shift()! });
    this.cardsIn = 0.4;
  }
}
