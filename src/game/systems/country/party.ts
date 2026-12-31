import { place, SPOTS } from '../../art/country/plan.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import { knownOf, mine } from '../../life/farm.ts';
import { guests, has, noParty, party, PARTY } from '../../life/farm/house.ts';
import { FRIENDS } from '../../life/social.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { Bystander } from '../gig/bystander.ts';
import { friend } from '../property/kit.ts';
import type { Point } from '../world.ts';
import type { Bonfire } from './bonfire.ts';
import type { Who } from './cast.ts';
import type { Figure } from './figure.ts';
import { Matter, spot, type Land } from './land.ts';
import { NEIGHBOURS } from './wedding.ts';
import { stand } from './work/task.ts';

const { fire: FIRE } = SPOTS;
const HOW = { clean: 1, done: 0.6, spoilt: 0.25 } as const;

/** Where the city stands: nearest to the food, and furthest from the smoke. */
const BUS_STOP: readonly Point[] = [{ x: 250, y: 774 }, { x: 376, y: 770 }, { x: 274, y: 780 }, { x: 352, y: 780 }, { x: 238, y: 760 }, { x: 396, y: 756 }];

/** An evening with everybody, round his own fire. */
export class Party extends Matter {
  /** Who has come to dance, or null when there is no party. */
  private dancers: readonly Who[] | null = null;
  private city: Bystander[] = [];

  constructor(land: Land, private readonly fire: Bonfire, taken: (state: SimState) => boolean) {
    super(land);
    spot(land, 'party', { x: FIRE.x, y: FIRE.y + 10 }, 24, () => mine(this.world.state) && has(this.world.state, 'garden') && !taken(this.world.state) ? 'Light the fire' : null, () => this.offer());
  }

  private offer(): void {
    const { world } = this;
    const no = noParty(world.state);
    if (no) return world.speak(`${no}.`, 3200);
    world.menu({ title: 'An evening for everybody', options: [{ id: 'bulbs', label: `Invite both villages and the city · ₹${PARTY.price} · 2.5 hours · +fun, +friends` }] }, () => this.begin());
  }

  private begin(): void {
    const { world, fire } = this;
    this.dancers = NEIGHBOURS.filter(id => knownOf(world.state, id).metOn > 0);
    const people = fire.gather(this.dancers);
    this.city = guests(world.state).slice(0, BUS_STOP.length).map((id, i) => friend(world, id, place(BUS_STOP[i])));
    fire.light(true);
    stand(world, fire.me, { x: 0, y: -1 });
    world.audio.cue('dhol', { volume: 0.2 });
    world.toast(this.invited(), { tone: 'gold' });
    this.dance(people);
  }

  private invited(): string {
    const names = guests(this.world.state).map(id => FRIENDS[id]);
    if (!names.length) return 'Both villages have heard about it';
    return `${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''} came by bus`;
  }

  /** The village dances with him, and a little after him. */
  private dance(people: readonly Figure[]): void {
    let step = -1;
    this.hands.start({
      work: { verb: 'calls', count: 10 },
      along: progress => {
        const now = Math.floor(progress * 10);
        if (now === step) return;
        step = now;
        people.forEach((figure, i) => figure.stand((step + i) % 2 ? POSE.cheer : POSE.clap));
        this.city.forEach((man, i) => { if ((step + i) % 2) man.hop(1); });
      },
      done: how => this.over(HOW[how]),
    });
  }

  private over(how: number): void {
    const { world, folk } = this;
    this.disperse();
    // Paid first: a bill that comes at midnight finds the money already gone.
    world.pass(state => advanceMinutes(party(state, how), PARTY.minutes), () => {
      folk.settle();
      world.speak('Two chairs broken, one song sung seven times, and nobody wanted to be the first to go.', 5000);
    });
  }

  private disperse(): void {
    for (const id of this.dancers ?? []) this.folk.giveBack(id);
    this.dancers = null;
    this.city.forEach((man, i) => man.leave(i * 180));
    this.fire.light(false);
  }

  /** He has walked away from his own fire. Nothing is paid and nothing is counted. */
  update(dt: number): void {
    for (const man of this.city) man.update(dt);
    if (this.dancers && !this.hands.busy) this.disperse();
  }
}
