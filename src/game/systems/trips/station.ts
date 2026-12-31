import type { Neighbour } from '../../art/friends.ts';
import { rupees } from '../../format.ts';
import { enjoy, markDone } from '../../life/outings/days.ts';
import { shareDay } from '../../life/outings/company.ts';
import { gateView } from '../../life/outings/gate.ts';
import { applyEffects } from '../../life/effects.ts';
import { arrive, bestTicket, canPay, goHome, pay, prices, topUp, trainsBack, trainsOut, type Ticket } from '../../life/outings/metro.ts';
import { nightHome, nightWays, type NightWay } from '../../life/outings/night.ts';
import { TRIPS, isTrip, type TripId } from '../../life/outings/places.ts';
import type { MinigameResult } from '../../minigames/base.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';
import { ARRIVAL, GATE_MARK, onMap, STAIRS } from './ground.ts';
import type { Host } from './host.ts';
import { pass } from './pass.ts';

const NIGHT_VOICES: Readonly<Record<string, string>> = { auto: 'The night rickshaw', flowers: 'The flower van', walk: 'The night watchman', wait: 'The nurse' };

/** Tickets, the ride out, the ride home, and what happens when there is no ride home. */
export class Station {
  /** `arrived` hears about every place that is new to him. */
  constructor(private readonly world: World, private readonly arrived: (place: TripId) => void) {
    world.addSpot({ id: 'trips-gate', prompt: () => trainsOut(world.state.minuteOfDay) ? 'The metro. Go somewhere' : 'The metro has gone to bed', radius: 30, at: GATE_MARK, use: () => this.openMap() });
  }

  private openMap(): void {
    this.world.audio.cue('metro-chime', { volume: 0.08 });
    this.world.occupy(true);
    this.world.hud({ type: 'metro', view: gateView(this.world.state) });
  }

  private closeMap(): void {
    this.world.hud({ type: 'metro', view: null });
    this.world.occupy(false);
  }

  /** From the map: `topup:100`, `leave`, or `go:place,ticket,friend,doze`. */
  command(action: string, arg = ''): boolean {
    if (!action.startsWith('metro:')) return false;
    const verb = action.slice(6);
    if (verb === 'leave') this.closeMap();
    else if (verb === 'topup') this.load(Number(arg));
    else if (verb === 'go') {
      const [place, ticket, friend, how] = arg.split(',');
      this.closeMap();
      if (isTrip(place)) this.depart(place, ticket as Ticket, friend as Neighbour | '', how === 'doze');
    }
    return true;
  }

  private load(amount: number): void {
    const before = this.world.state;
    this.world.apply(state => topUp(state, amount));
    if (this.world.state !== before) this.world.audio.cue('coin');
    this.world.hud({ type: 'metro', view: gateView(this.world.state) });
  }

  private depart(place: TripId, ticket: Ticket, friend: Neighbour | '', doze: boolean): void {
    const { world } = this;
    if (!canPay(world.state, place, ticket) || !trainsOut(world.state.minuteOfDay)) return world.speak('The gate has looked at me, and stayed shut.');
    if (world.state.riding || world.state.pushing) world.dismount();
    world.apply(state => pay(state, place, ticket));
    world.audio.cue('coin');
    const known = world.state.life.outings.visited.includes(place);
    const there = (state: SimState): SimState => arrive(friend ? markDone(state, 'with:' + friend) : state, place, friend || null);
    this.ride(place, 'out', friend, doze, there, () => {
      const at = onMap(place, ARRIVAL[place]);
      world.teleport(at.x, at.y);
      if (!known) this.arrived(place);
    });
  }

  /** The journey itself, played or slept through. */
  private ride(place: TripId, way: 'out' | 'home', friend: string, doze: boolean, change: (state: SimState) => SimState, then: () => void): void {
    const { world } = this;
    const { minutes } = TRIPS[place];
    if (doze) return pass(world, state => change(applyEffects(advanceMinutes(state, minutes), { energy: 6 })), then);
    world.play('metro', { place, way, friend }, (result) => {
      pass(world, state => change(enjoy(advanceMinutes(state, minutes), 'ride:' + way, this.reward(result))), then);
    });
  }

  private reward({ extra = {} }: MinigameResult): Parameters<typeof applyEffects>[1] {
    const { kind = 0, seen = 0, fell = 0, sat = 0 } = extra;
    return { fun: Math.min(14, kind * 5 + seen * 3), energy: sat ? 4 : -2, hp: fell ? -1 : 0, xp: { charm: kind * 8 + seen * 3 } };
  }

  // --- Going home ---

  /** The stairs back down. After the last train they lead to a grating. */
  stairs(host: Host): void {
    const { place } = host;
    host.spot('home', () => trainsBack(host.state.minuteOfDay) ? 'The metro home' : 'The gates are shut', STAIRS[place], () => trainsBack(host.state.minuteOfDay) ? this.goHome(host) : this.stranded(host), 26);
  }

  private goHome(host: Host): void {
    const { place, state } = host;
    const ticket = bestTicket(state, place);
    const { minutes } = TRIPS[place];
    const label = ticket ? `₹${prices(state, place)[ticket]} · ${minutes} min` : `${minutes} min`;
    if (!ticket) return host.menu('The gate wants a ticket, and I have nothing to give it. The guard has seen my face.', [{ id: 'beg', icon: 'token', label: `“I will pay twice next time” · ${label}`, run: () => this.back(host, null, true) }]);
    host.menu('Platform one, towards Uttam Nagar.', [
      { id: 'ride', icon: 'metro-card', label: 'Home · ' + label, run: () => this.back(host, ticket, false) },
      { id: 'doze', icon: 'snooze', label: 'Home, asleep against the door · ' + label, run: () => this.back(host, ticket, true) },
    ], undefined, 'Not yet');
  }

  private back(host: Host, ticket: Ticket | null, doze: boolean): void {
    const { place, state: { life: { outings: { trip } } } } = host;
    if (ticket) this.world.apply(state => pay(state, place, ticket));
    this.ride(place, 'home', trip?.friend ?? '', doze, state => goHome(shareDay(state)), () => this.arriveHome());
  }

  private arriveHome(): void {
    this.world.teleport(GATE_MARK.x, GATE_MARK.y);
  }

  private stranded(host: Host): void {
    const { place, state } = host;
    host.menu('Eleven o’clock was the last one. The grating is down, and behind it a man is mopping, as if there had never been any trains.', nightWays(state).map((way) => {
      const cost = way.cost(TRIPS[place].km);
      return { id: way.id, label: [way.label, host.canPay(cost) && rupees(cost), duration(way, place, state)].filter(Boolean).join(' · '), run: () => this.throughTheNight(host, way) };
    }), undefined, 'Look around a little longer');
  }

  private throughTheNight(host: Host, way: NightWay): void {
    const { place } = host;
    const { km } = TRIPS[place];
    const cost = Math.min(way.cost(km), host.state.balanceInr);
    if (cost > 0) host.spend(cost);
    const first = !host.knows('night:' + way.id);
    const leave = (): void => pass(this.world, state => nightHome(advanceMinutes(shareDay(state), way.minutes(km, state.minuteOfDay)), way), () => {
      this.arriveHome();
      this.world.toast(first ? 'The long way home' : 'Home', { icon: 'clear-night', text: first ? 'You missed the last train, and it was worth it once.' : 'Next time: eleven o’clock.' });
    });
    if (!first) return leave();
    host.teller.tell(way.story, { name: NIGHT_VOICES[way.id], at: onMap(place, STAIRS[place]) }, leave);
  }
}

function duration(way: NightWay, place: TripId, { minuteOfDay }: SimState): string {
  const minutes = way.minutes(TRIPS[place].km, minuteOfDay);
  return minutes < 120 ? `${minutes} min` : `${Math.round(minutes / 60)} h`;
}
