import { gigProps } from '../art/gig.ts';
import type { CastId } from '../art/gig/cast.ts';
import type { Job } from '../life/gig.ts';
import { answerTrouble, cargoOf, doorFor, faceOf, tripOf, troubleMenu } from '../life/gig/door.ts';
import { KITCHENS, type Kitchen, type KitchenId } from '../life/gig/goods.ts';
import {
  canRide, changeJobs, clearBoard, givenUp, goOnline, pickUp, placeOf, refreshBoard, skipOffer, takeOffer, wornOut,
} from '../life/gig/orders.ts';
import { abandon, closeHalf, finish, moodAt, personOf, wentBadly, type Manner } from '../life/gig/settle.ts';
import { registerSprite } from '../textures.ts';
import { absoluteMinute } from '../simulation.ts';
import { Bumps } from './gig/bumps.ts';
import { BELONGINGS, Bystander, type Feeling } from './gig/bystander.ts';
import { Chatter } from './gig/chatter.ts';
import { celebrate, stampFor, toss } from './gig/flourish.ts';
import { isFirst, nextStop, readingTime, WALKABLE } from './gig/lines.ts';
import { News } from './gig/news.ts';
import { Rig } from './gig/rig.ts';
import { Ticker } from './gig/ticker.ts';
import { Trail } from './gig/trail.ts';
import { covered, distanceTo, startFrom } from './gig/way.ts';
import type { Spot, System, World } from './world.ts';

const REACH = 46;
/** Frames of the bouncing pin. */
const PINS = { bag: 0, home: 1, person: 2, scooter: 3 } as const;
/** Troubles that keep the customer out of sight. */
const AWAY = ['pin', 'silent', 'lift', 'dog'];

/** One end of a job: somebody to talk to and something for E to do. */
interface Stop { key: string; spot: Spot; person: Bystander | null; busy: boolean }

/** The Zaldi rider app on the street: offers, pick-ups, doors, passengers and what goes wrong between them. */
class Dispatcher implements System {
  private readonly world: World;
  private readonly stops = new Map<number, Stop>();
  private readonly goodbyes: Bystander[] = [];
  private bag: Job[] | null = null;
  private trail!: Trail;
  private rig!: Rig;
  private chatter!: Chatter;
  private bumps!: Bumps;
  private news!: News;
  private ticker!: Ticker;
  private minute = -1;

  constructor(world: World) {
    this.world = world;
  }

  create(): void {
    const { scene } = this.world;
    for (const [key, sprite] of Object.entries(gigProps)) registerSprite(scene, key, sprite);
    this.trail = new Trail(this.world);
    this.rig = new Rig(this.world);
    this.chatter = new Chatter(this.world);
    this.news = new News(this.world);
    this.bumps = new Bumps(this.world, this.chatter);
    this.ticker = new Ticker(this.world);
    scene.input.keyboard!.on('keydown-O', this.onAccept, this).on('keydown-X', this.onSkip, this);
  }

  destroy(): void {
    const { scene } = this.world;
    scene.input.keyboard?.off('keydown-O', this.onAccept, this).off('keydown-X', this.onSkip, this);
    for (const id of [...this.stops.keys()]) this.close(id);
    for (const person of this.goodbyes) person.destroy();
    this.bumps.destroy();
    this.ticker.destroy();
    this.trail.destroy();
    this.rig.destroy();
  }

  update(dt: number): void {
    const { state } = this.world;
    const now = absoluteMinute(state);
    if (now !== this.minute) {
      this.minute = now;
      this.everyMinute();
    }
    if (this.world.state.life.gig.bag !== this.bag) this.sync();
    this.bumps.update(dt);
    for (const { person } of this.stops.values()) person?.update(dt);
    for (const person of this.goodbyes) person.update(dt);
    this.chatter.update(dt);
    this.rig.update(dt);
    this.news.update(dt);
    this.lookAround();
    this.trail.update(dt, this.outside ? this.target() : null);
    this.ticker.update(dt, this.outside);
  }

  command(action: string, arg?: string): boolean {
    const id = Number(arg);
    switch (action) {
      case 'gig:online': this.setOnline(true); return true;
      case 'gig:offline': this.setOnline(false); return true;
      case 'gig:take': this.take(id); return true;
      case 'gig:skip': this.skip(id); return true;
      case 'gig:cancel': this.giveUp(id, 'You cancelled it', 'They say it’s fine. They’re typing while they say it.'); return true;
      default: return false;
    }
  }

  // --- Offers ---

  /** Out of doors and near the city, where the phone has a signal and somebody might be hungry. */
  private get outside(): boolean {
    const { world: { state, player } } = this;
    return state.zone === 'street' && covered(player) && player.visible;
  }

  private onAccept(event: KeyboardEvent): void {
    const { world } = this;
    if (event.repeat || event.metaKey || event.ctrlKey || !world.free) return;
    const { online, board } = world.state.life.gig;
    if (!this.outside) return world.speak('One bar of signal in here. Zaldi works on the street.', 2600);
    if (!online) return this.setOnline(true);
    if (board.length) return this.take(board[0].id);
    world.hud({ type: 'phone', app: 'gig' });
  }

  private onSkip(event: KeyboardEvent): void {
    const [offer] = this.world.state.life.gig.board;
    if (!event.repeat && !event.metaKey && !event.ctrlKey && this.world.free && offer) this.skip(offer.id);
  }

  private setOnline(online: boolean): void {
    const { world } = this;
    if (online === world.state.life.gig.online) return;
    if (online && wornOut(world.state)) return this.sendHome();
    world.apply(state => goOnline(state, online));
    world.audio.cue(online ? 'quest' : 'tap');
    if (!online) return world.toast('Offline', { text: 'Zaldi will miss you. It says so every nine minutes.', icon: 'gig-app' });
    world.toast('You are online', { text: 'O takes an order, X lets it go.', icon: 'gig-app', tone: 'good' });
  }

  private sendHome(): void {
    this.world.apply(state => goOnline(state, false));
    this.world.audio.cue('error');
    this.world.toast('Zaldi has logged you out', { text: 'Rider wellness policy. Eat something. Sleep. It means both.', icon: 'gig-app', tone: 'bad' });
  }

  private everyMinute(): void {
    const { world } = this;
    const { gig } = world.state.life;
    const late = gig.bag.find(job => givenUp(world.state, job));
    for (const job of gig.bag) if (job.stage === 'carry') this.stops.get(job.id)?.person?.feel(this.feelingOf(job));
    if (late) return this.giveUp(late.id, 'Order closed', `${personOf(late).name} ${late.kind === 'ride' ? 'took the bus' : 'has made toast'}. It took less time.`);
    if (gig.online) this.listen();
  }

  /** Offers only reach him on the street, but they run out wherever he is. */
  private listen(): void {
    const { world } = this;
    const { phase, life: { gig } } = world.state;
    if (phase === 'sleeping') return world.apply(state => goOnline(state, false));
    if (phase !== 'exploring' || !this.outside) return world.apply(clearBoard);
    if (wornOut(world.state) && !gig.bag.length) return this.sendHome();
    const known = new Set(gig.board.map(({ id }) => id));
    const from = startFrom(world.player);
    const next = refreshBoard(world.state, from);
    if (next === world.state) return;
    world.apply(state => refreshBoard(state, from));
    if (world.state.life.gig.board.some(({ id }) => !known.has(id))) world.audio.cue('message', { volume: 0.14 });
  }

  private take(id: number): void {
    const { world } = this;
    world.apply(state => takeOffer(state, id, startFrom(world.player)));
    if (!this.jobNow(id)) return;
    world.audio.cue('pop', { volume: 0.16 });
    world.float('Order taken', 'info', { x: world.player.x + 34, y: world.player.y - 6 });
  }

  private skip(id: number): void {
    const { world } = this;
    const { skips } = world.state.life.gig;
    world.apply(state => skipOffer(state, id));
    world.audio.cue('whoosh', { volume: 0.08 });
    if (skips && !world.state.life.gig.skips) world.speak('Three no’s in a row. The app has gone quiet. It’s hurt.', 3000);
  }

  private giveUp(id: number, title: string, text: string): void {
    const { world } = this;
    const job = this.jobNow(id);
    if (!job) return;
    world.apply(state => abandon(state, id, absoluteMinute(state)));
    if (job.kind === 'ride' && job.stage === 'carry') this.stepDown(job, 'Here? … Fine. I’ll walk. People used to.');
    world.audio.cue('error');
    world.toast(title, { text, tone: 'bad', icon: 'gig-app' });
  }

  // --- The two ends of a job ---

  /** Puts the right people in the right places for the orders in the bag. */
  private sync(): void {
    const { bag } = this.world.state.life.gig;
    this.bag = bag;
    const keys = new Map(bag.map(job => [job.id, `${job.stage}:${job.to}`]));
    for (const [id, { key }] of [...this.stops]) if (keys.get(id) !== key) this.close(id);
    for (const job of bag) if (!this.stops.has(job.id)) this.stops.set(job.id, this.open(job, keys.get(job.id)!));
    const passenger = bag.find(({ kind, stage }) => kind === 'ride' && stage === 'carry') ?? null;
    this.rig.passenger = passenger && faceOf(passenger.who);
    this.rig.loaded = bag.some(({ kind, stage }) => kind !== 'ride' && stage === 'carry');
    this.chatter.follow(passenger);
  }

  private jobNow(id: number): Job | undefined {
    return this.world.state.life.gig.bag.find(job => job.id === id);
  }

  private open(job: Job, key: string): Stop {
    const at = job.stage === 'fetch' ? placeOf(job.from).at : job.at;
    const person = this.greeter(job, at);
    const stop: Stop = { key, person, busy: false, spot: {
      id: 'gig-' + job.id, radius: REACH, at: person?.sprite ?? at, riding: true, speaker: this.speakerOf(job),
      prompt: () => stop.busy ? null : this.promptFor(job.id), use: () => this.meet(job.id),
    } };
    this.world.addSpot(stop.spot);
    return stop;
  }

  private greeter(job: Job, at: { x: number; y: number }): Bystander | null {
    if (job.stage === 'carry' && job.kind === 'ride') return null;
    if (job.stage === 'fetch' && job.kind !== 'ride') return new Bystander(this.world, KITCHENS[job.from as KitchenId].face, at);
    return new Bystander(this.world, this.doorkeeper(job), at, {
      mood: this.feelingOf(job), away: AWAY.includes(job.trouble ?? ''), set: job.trouble === 'dog' ? 'dog' : BELONGINGS[job.who],
    });
  }

  private feelingOf(job: Job): Feeling {
    if (job.kind === 'ride' || AWAY.includes(job.trouble ?? '')) return 'waiting';
    return wentBadly(this.world.state, job) ? 'cross' : moodAt(job);
  }

  private doorkeeper({ trouble, who }: Job): CastId {
    return trouble === 'guard' ? 'guard' : faceOf(who);
  }

  private speakerOf(job: Job): string {
    if (job.stage === 'fetch' && job.kind !== 'ride') return KITCHENS[job.from as KitchenId].staff;
    return job.trouble === 'guard' ? 'Guard' : personOf(job).name;
  }

  private promptFor(id: number): string | null {
    const job = this.jobNow(id);
    if (!job) return null;
    const { name } = personOf(job);
    if (job.stage === 'fetch') return job.kind === 'ride' ? `Pick up ${name}` : `Collect ${cargoOf(job).label.toLowerCase()}`;
    if (job.kind === 'ride') return this.rig.together ? `Drop ${name} here` : `Not here yet: ${name}`;
    return job.trouble && job.trouble !== 'change' ? 'At the gate' : `Hand it to ${name}`;
  }

  private close(id: number, stay = 0): void {
    const stop = this.stops.get(id);
    if (!stop) return;
    this.stops.delete(id);
    this.world.removeSpot(stop.spot);
    if (!stop.person?.sprite.active) return;
    stop.person.leave(stay);
    this.goodbyes.push(stop.person);
    this.goodbyes.splice(0, Math.max(0, this.goodbyes.length - 6)).forEach(person => person.destroy());
  }

  /** Someone near the big tree waves once he is close enough to see them. */
  private lookAround(): void {
    const { world: { state, player } } = this;
    const hidden = state.life.gig.bag.find(({ stage, found }) => stage === 'carry' && !found);
    if (!hidden || Math.hypot(player.x - hidden.at.x, player.y - hidden.at.y) > 165) return;
    this.world.apply(now => changeJobs(now, job => job.id === hidden.id ? { ...job, found: true } : job));
    this.stops.get(hidden.id)?.person?.hop(5);
    this.world.audio.cue('whoosh');
    this.world.speak('There. Somebody’s waving. “Near” was doing a lot of work.', 2800);
  }

  private target(): { x: number; y: number; pin: number } | null {
    const { bag } = this.world.state.life.gig;
    // The nearest stop comes next, and collecting a second packet beats delivering the first.
    const { player, scooter } = this.world;
    const here = startFrom(player);
    const next = [...bag].sort((a, b) => this.far(a, here) - this.far(b, here))[0];
    if (!next) return null;
    if (this.needsWheels(next)) return { x: scooter.x, y: scooter.y, pin: PINS.scooter };
    return { ...nextStop(next), pin: next.stage === 'carry' ? PINS.home : next.kind === 'ride' ? PINS.person : PINS.bag };
  }

  /** Too far to walk, and the scooter is closer. The first time he fetches it from anywhere. */
  private needsWheels(job: Job): boolean {
    const { state, player, scooter } = this.world;
    if (state.riding || state.pushing || job.kind === 'walk') return false;
    if (job.kind === 'ride' && job.stage === 'carry') return !this.rig.together;
    if (!canRide(state) || !covered(scooter)) return false;
    const walk = distanceTo(player, nextStop(job));
    return walk > WALKABLE && (isFirst(state) || distanceTo(player, scooter) < walk);
  }

  private far(job: Job, { x, y }: { x: number; y: number }): number {
    const stop = nextStop(job);
    return Math.hypot(stop.x - x, stop.y - y) * (job.stage === 'fetch' ? 0.7 : 1);
  }

  // --- Pressing E ---

  private meet(id: number): void {
    const job = this.jobNow(id);
    const stop = this.stops.get(id);
    if (!job || !stop) return;
    if (job.trouble && troubleMenu(this.world.state, job)) return this.argue(job, stop);
    if (job.kind === 'ride') return job.stage === 'carry' ? this.dropOff(job) : this.hopOn(job, stop);
    if (job.stage === 'carry') return this.talk(job, stop);
    this.collect(job, stop);
  }

  /** Words in double quotes are theirs, anything else is his own. */
  private say(words: string, { spot }: Stop): void {
    const ms = readingTime(words);
    if (/^".*"$/.test(words)) this.world.shout(words.slice(1, -1), spot.at, spot.speaker!, ms);
    else this.world.speak(words, ms);
  }

  private collect(job: Job, stop: Stop): void {
    const { world } = this;
    const { says }: Kitchen = KITCHENS[job.from as KitchenId];
    this.say(says[job.id % says.length], stop);
    world.audio.cue('pop');
    toss(world, 'zaldi-packet', placeOf(job.from).at, world.player);
    this.stops.get(job.id)?.person?.hop(1);
    this.close(job.id, 2600);
    world.apply(state => pickUp(state, job.id));
  }

  private hopOn(job: Job, stop: Stop): void {
    const { world } = this;
    if (!world.state.riding) return this.say('"Lovely shoes. Where’s the scooter?"', stop);
    const { hop } = tripOf(world.state, job.who);
    world.audio.cue('whoosh');
    this.stops.get(job.id)?.person?.destroy();
    world.apply(state => pickUp(state, job.id));
    this.sync();
    this.chatter.say(hop, readingTime(hop));
  }

  /** The fare is for the passenger, so arriving without one does not count. */
  private dropOff(job: Job): void {
    if (this.rig.together) return this.complete(job, 'warm', '');
    this.world.speak('I’ve arrived. My passenger is still standing by the scooter. That’s the part they pay for.', 3600);
  }

  private argue(job: Job, stop: Stop): void {
    const { world } = this;
    world.menu(troubleMenu(world.state, job)!, answer => {
      stop.busy = true;
      const { says, ends } = answerTrouble(world.state, job, answer);
      const change = (state: typeof world.state) => answerTrouble(state, job, answer).state;
      const minutes = absoluteMinute(change(world.state)) - absoluteMinute(world.state);
      const then = (): void => {
        this.say(says, stop);
        this.afterTrouble(job, stop, ends);
      };
      if (minutes >= 3) return world.pass(change, then);
      world.apply(change);
      then();
    }, { cancel: 'Give me a second' });
  }

  private afterTrouble(job: Job, stop: Stop, ends?: 'left' | 'half'): void {
    if (ends === 'left') return this.complete(this.jobNow(job.id) ?? job, 'left', '');
    if (ends === 'half') return this.refuse(job.id);
    stop.busy = false;
    // A wrong pin sends him to another gate, where somebody new is waiting.
    if (job.stage === 'fetch' || !stop.person || this.jobNow(job.id)?.to !== job.to) return;
    stop.spot.speaker = personOf(job).name;
    stop.person.become(faceOf(job.who), moodAt(job));
  }

  /** Support has closed it, and dinner goes to the rider. */
  private refuse(id: number): void {
    const { world } = this;
    const { paid } = closeHalf(world.state, id);
    world.apply(state => closeHalf(state, id).state);
    world.audio.cue('slurp');
    world.float('+₹' + paid, 'gold');
    world.toast('Order closed by support', { text: `Half the fare, ₹${paid}. No stars, no shame.`, icon: 'gig-support' });
  }

  private talk(job: Job, stop: Stop): void {
    const { world } = this;
    const door = doorFor(world.state, job);
    world.menu(door.menu, id => {
      const { manner, reply } = door.answer(id);
      this.say(`"${reply}"`, stop);
      this.complete(job, manner, reply);
    }, { cancel: null });
  }

  /** Paid, stamped and starred. */
  private complete(job: Job, manner: Manner, reply: string): void {
    const { world } = this;
    const done = finish(world.state, job.id, manner);
    if (!done) return;
    const { result } = done;
    const { player } = world;
    const at = this.stops.get(job.id)?.person?.sprite ?? player;
    const from = { x: at.x, y: at.y };
    const last = tripOf(world.state, job.who);
    if (manner !== 'left') this.stops.get(job.id)?.person?.hop(result.stars >= 4 ? 2 : 1);
    this.close(job.id, reply ? readingTime(reply) - 600 : 900);
    world.apply(state => finish(state, job.id, manner)?.state ?? state);
    if (job.kind === 'ride') this.stepDown(job, result.condition >= 70 ? last.good : last.bad);
    celebrate(world, from, result, stampFor(result, job.kind === 'ride', manner === 'left'));
    this.news.tell(job, result, manner, readingTime(reply) / 1000);
  }

  /** The passenger gets off beside the scooter and has the last word. */
  private stepDown(job: Job, words: string): void {
    const { world } = this;
    const person = new Bystander(world, faceOf(job.who), this.rig.kerb, { set: BELONGINGS[job.who] });
    person.hop(1);
    person.leave(readingTime(words));
    this.goodbyes.push(person);
    world.shout(words, person.sprite, personOf(job).name, readingTime(words));
  }
}

export const createGig = (world: World): System => new Dispatcher(world);
