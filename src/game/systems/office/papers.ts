import { apply, counterOffer, followUp, hourly, offers, openings, sign, stay, type Goodbye } from '../../career.ts';
import type { Route } from '../../career.ts';
import { companyFor, COMPANIES, type CompanyId } from '../../companies.ts';
import { rupees } from '../../format.ts';
import { callAhead, canCall, EXCUSES, holdLift, LIFT, liftHolder, type ExcuseId } from '../../life/office/attendance.ts';
import { coverFor } from '../../life/office/day.ts';
import { askProblem, cancelLeave, counter, movesFor, requestLeave, type LeaveAsk } from '../../life/office/leave.ts';
import { nameOf, warm } from '../../life/office/people.ts';
import { ROUTES } from '../../career.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { World } from '../world.ts';

const words = (arg = ''): string[] => arg.split(' ');

/** What he does with his thumb: letters, contracts, requests and excuses. */
export class Papers {
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  /** `company route`, for one of this week's openings. */
  apply(arg?: string): void {
    const [company, route] = words(arg) as [CompanyId, Route];
    const opening = openings(this.world.state).find((one) => one.company === company);
    if (!opening || !Object.hasOwn(ROUTES, route)) return;
    this.world.apply((state) => apply(advanceMinutes(state, ROUTES[route].minutes), opening, route, Math.random()));
    this.world.audio.cue('whoosh');
  }

  followUp(company?: string): void {
    this.world.apply((state) => followUp(advanceMinutes(state, 5), company as CompanyId, Math.random()));
  }

  /** `company notice` or `company now`. */
  sign(arg?: string): void {
    const [company, how] = words(arg) as [CompanyId, Goodbye];
    const offer = offers(this.world.state).find((one) => one.company === company);
    if (!offer) return;
    this.world.apply((state) => sign(state, company, how));
    const { next } = this.world.state.career;
    this.world.audio.cue('stamp');
    this.world.toast('Signed', {
      text: `${COMPANIES[company].name}, ${rupees(hourly(company, offer.rank, offer.raise))} an hour, from day ${next!.startDay}. ${offer.address}.`, tone: 'gold', icon: 'job',
    });
  }

  /** The present boss has found some money after all. */
  stay(company?: string): void {
    const extra = counterOffer(this.world.state, company as CompanyId);
    if (!extra) return;
    this.world.apply((state) => stay(state, extra));
    this.world.audio.cue('coin');
    this.world.toast(`Stays at ${companyFor(this.world.state).name}`, { text: `${extra}% more. It was in a drawer the whole time.`, tone: 'gold', icon: 'job' });
  }

  leave(arg = '{}'): void {
    const ask = JSON.parse(arg) as LeaveAsk;
    if (askProblem(this.world.state, ask)) return;
    this.world.apply((state) => requestLeave(state, ask, Math.random()));
    this.world.audio.cue('whoosh');
  }

  /** `id move`. */
  counter(arg?: string): void {
    const [id, moveId] = words(arg);
    const { state } = this.world;
    const request = state.life.office.requests.find((one) => one.id === Number(id));
    const cover = coverFor(state);
    const move = request && movesFor(state, request, cover && nameOf(cover)).find((one) => one.id === moveId);
    if (!move) return;
    this.world.apply((now) => {
      const next = counter(now, request.id, move, Math.random());
      return moveId === 'swap' && cover ? warm(next, cover, -15) : next;
    });
    this.world.audio.cue('stamp');
  }

  cancel(id?: string): void {
    this.world.apply((state) => cancelLeave(state, Number(id)));
  }

  call(excuse?: string): void {
    if (!excuse || !Object.hasOwn(EXCUSES, excuse) || !canCall(this.world.state)) return;
    this.world.apply((state) => callAhead(state, excuse as ExcuseId));
    this.world.audio.cue('phone');
    this.world.toast('They know', { text: 'It counts less now, as long as the story holds.', icon: 'screen' });
  }

  lift(): void {
    const id = liftHolder(this.world.state);
    if (!id) return;
    this.world.apply(holdLift);
    this.world.toast(`${nameOf(id)} has a foot in the door`, { text: `${LIFT} more minutes before it counts as late.`, tone: 'good', icon: 'screen' });
  }
}
