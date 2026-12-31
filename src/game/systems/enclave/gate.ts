import type Phaser from 'phaser';
import { CLOSED, GATE, local, place, placeRect, SERVICE, WALL } from '../../art/enclave/plan.ts';
import { admit, didIt, during, enclaveOf, mayEnter, read, SIGNED, slipsBehind, turnAway, verdict, WAVED, did, type Reading, type WayIn } from '../../life/enclave.ts';
import { finished } from '../../life/enclave/stories.ts';
import { inCar } from '../../life/garage.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { Point, World } from '../world.ts';
import { pass } from '../office/script.ts';
import { converse, type Speaker } from './script.ts';
import type { PoleId } from './stage.ts';
import type { Talk } from './talk.ts';

/** How far off the barrier starts to rise, for a face it knows and for anybody else. */
const REACH = { known: 96, other: 44, out: 56 } as const;
/** Seconds of riding the pole needs to be out of the way. */
const WARNING = 0.3;
const CAR_REACH = 74;
const QUICK = 3.4;
const BOOK_MINUTES = 15;
const WALK_IN = 46;
/** Anybody further in than this has been here for a while, such as since yesterday. */
const INDOORS = 60;

const EVERYBODY: readonly WayIn[] = ['open', 'charity', 'book', 'front', 'known', 'bluff', 'jog', 'tailed', 'invited', 'interview'];

/** What he hears on the way in, by how he got in. One a day. */
const WELCOMES: Record<WayIn, readonly string[]> = {
  open: ['Open day. Everybody is welcome until seven. After seven they are only invited.'],
  charity: ['The evening is at the club, at the far end. It is for a good cause. They are still deciding which.'],
  known: ['Good day, Mr. %. I had it up before you braked.', 'Mr. %. The barrier heard you coming.', 'Welcome back, Mr. %. Number 3 asked me who you are. I said, an old family.'],
  front: ['Good afternoon, sir. Very good shoes.', 'Sir. Please go straight on.', 'Good day. I did not catch the house, sir. Of course. My mistake.'],
  book: ['Name, house, reason. For the reason you have written “shoes”. Very well.'],
  bluff: ['Good evening, si— wait. No. Too late. Good evening, sir.'], jog: ['Morning, sir. Good pace.'],
  tailed: ['You came in behind Number 3, sir. I saw it. I shall have seen it tomorrow.'], invited: ['You are expected, sir.'], interview: ['Straight on, and ask for Irfan. Do not touch anything that shines.'],
  parcel: ['Parcels by the other gate.'], jackets: ['Tailors by the other gate.'],
};
const CAR_WELCOME = 'Good day, sir! Not you, sir. The car.';

const LOOKS: Record<keyof Omit<Reading, 'score' | 'clean'>, readonly [name: string, ...what: string[]]> = {
  clothes: ['Clothes', 'a delivery', 'an effort', 'a resident, possibly', 'an invitation in themselves'],
  wheels: ['Arrived by', 'their own feet, or something that rattles', 'something with a licence', 'something with a waiting list', 'something that has a driver’s opinion'],
  bearing: ['Bearing', 'sorry about everything', 'has not noticed that there is a gate'],
  face: ['Face', 'new', 'seen it', 'seen it often', 'could draw it'],
};

/** Two poles, one guard and one register. */
export class Gate {
  private readonly bodies: Record<PoleId, Phaser.Physics.Arcade.StaticBody>;
  private readonly lift: Record<PoleId, number> = { gate: 0, service: 0 };
  private hailed = false;

  constructor(private readonly world: World, private readonly poles: Record<PoleId, Phaser.GameObjects.Image>, private readonly talk: Talk, private readonly guard: Speaker, private readonly others: () => readonly Point[]) {
    this.bodies = { gate: world.addWall(placeRect(CLOSED.gate)), service: world.addWall(placeRect(CLOSED.service)) };
  }

  /** Riders and tailors go round the side, until there is only one gate for everybody. */
  private allowed(id: PoleId): WayIn | null {
    const { state } = this.world;
    const way = mayEnter(state);
    if (!way || id === 'service' || EVERYBODY.includes(way) || finished(state, 'union')) return way;
    return verdict(state) === 'refused' ? null : 'front';
  }

  private wants(id: PoleId): boolean {
    if (id === 'gate' && this.others().some(({ x }) => Math.abs(local({ x, y: 0 }).x - WALL.x) < CAR_REACH)) return true;
    const { x, y } = local(this.world.player);
    const [top, bottom] = id === 'gate' ? [GATE.top - 18, GATE.bottom + 10] : [SERVICE.top, SERVICE.bottom + 8];
    if (y < top || y > bottom) return false;
    const early = this.world.state.riding ? this.world.speed * WARNING : 0;
    if (x > WALL.x) return x < WALL.x + REACH.out + early;
    return !!this.allowed(id) && x > WALL.x - early - (id === 'gate' && this.familiar ? REACH.known : REACH.other);
  }

  private get familiar(): boolean { return verdict(this.world.state) === 'known'; }

  update(dt: number): void {
    for (const id of ['gate', 'service'] as const) this.swing(id, dt);
    const { x, y } = local(this.world.player);
    const before = x < WALL.x && x > WALL.x - 60 && y < 296 && y > GATE.top - 20;
    if (!before) this.hailed = this.hailed && x > 0 && x < WALL.x + 60;
    else if (!this.hailed && this.world.free) this.hail();
    if (x > WALL.x + 10 && !this.talk.hands.busy && this.world.free) this.notice(x < WALL.x + INDOORS);
  }

  /** Whoever is inside has a reason to be, or came in with a car that had one. */
  private notice(justNow: boolean): void {
    const { state } = this.world;
    if (enclaveOf(state).pass?.day === state.day) return;
    const way = mayEnter(state) ?? (justNow ? null : 'front');
    if (way) return this.world.apply(now => admit(now, way));
    if (!slipsBehind(state)) return this.putOut();
    this.world.apply(now => admit(did(now, 'tailed'), 'tailed'));
    this.world.shout(this.welcome('tailed'), this.guard.at, this.guard.name, 4200);
  }

  private putOut(): void {
    this.world.rideTo(place({ x: WALL.x - 30, y: 0 }).x, this.world.player.y);
    this.world.apply(turnAway);
    converse(this.world, ['Not behind a car twice, sir.', 'Number 3 rang down. He says that something followed him home.'], this.guard);
  }

  private swing(id: PoleId, dt: number): void {
    const open = this.wants(id);
    const before = this.lift[id];
    const now = this.lift[id] = Math.max(0, Math.min(1, before + (open ? dt : -dt) * QUICK));
    if (now === before) return;
    if (!before || before === 1) this.world.audio.cue('clank', { volume: 0.05, rate: open ? 1.5 : 1.2 });
    this.poles[id].setFrame(`arm-${id}:${Math.round(now * 4)}`);
    this.bodies[id].enable = now < 0.6;
  }

  private hail(): void {
    this.hailed = true;
    const way = this.allowed('gate');
    const { state } = this.world;
    if (!way) return this.world.shout(didIt(state, 'turned') ? 'Still me, sir. Still the same gate.' : 'Good day. Which house, please?', this.guard.at, this.guard.name);
    const first = enclaveOf(state).pass?.day !== state.day;
    this.world.apply(now => admit(now, way));
    if (first) this.world.shout(this.welcome(way), this.guard.at, this.guard.name, 3600);
  }

  private welcome(way: WayIn): string {
    const { state } = this.world;
    if (way === 'front' && state.riding && inCar(state) && read(state).clothes < 2) return CAR_WELCOME;
    const all = WELCOMES[way];
    return all[state.day % all.length].replace('%', state.life.body.name);
  }

  // --- At the cabin ---

  /** What the guard can be asked while the pole is down. */
  offers(): void {
    const outside = (): boolean => local(this.world.player).x < WALL.x && !this.allowed('gate');
    const early = (state: SimState): boolean => outside() && during(state.minuteOfDay, 'jog') && !state.riding;
    this.talk.offer(
      { id: 'book', who: 'mahipal', label: () => 'Sign the visitors’ book (15 minutes)', when: state => outside() && verdict(state) === 'book', run: by => this.signBook(by) },
      { id: 'jog', who: 'mahipal', label: () => 'Jog past, looking at nobody', when: early, run: by => this.slip('jog', by) },
      { id: 'bluff', who: 'mahipal', label: () => 'Walk past as if you lived here', when: state => outside() && !state.riding && !didIt(state, 'bluff'), run: by => this.slip('bluff', by) },
      { id: 'why', who: 'mahipal', label: () => 'Ask what the guard sees', run: () => this.explain() },
      { id: 'how', who: 'mahipal', label: () => 'Ask how people get in', when: outside, run: by => this.advise(by) },
    );
  }

  private signBook(by: Speaker): void {
    pass(this.world, state => admit(advanceMinutes(state, BOOK_MINUTES), 'book'), () => {
      this.world.audio.cue('stamp', { volume: 0.1 });
      this.world.shout(this.welcome('book'), by.at, by.name);
    });
  }

  /** The secret of a gate is that nobody stops a man who is late for his own house. */
  private slip(how: 'jog' | 'bluff', by: Speaker): void {
    const from = { x: place({ x: WALL.x - 26, y: 0 }).x, y: place({ x: 0, y: 222 }).y };
    this.world.apply(state => did(state, 'bluff'));
    this.talk.hands.start({
      work: how === 'jog' ? { verb: 'turns', count: 12 } : { verb: 'balance', seconds: 5 }, from, to: { x: from.x + WALK_IN + WALL.w, y: from.y },
      done: outcome => outcome === 'spoilt' ? this.caught(from, by) : this.slipped(how, by),
    });
  }

  private slipped(how: 'jog' | 'bluff', by: Speaker): void {
    this.world.apply(state => admit(state, how));
    this.world.shout(this.welcome(how), by.at, by.name);
    this.world.float('Inside', 'good');
  }

  private caught({ x, y }: Point, by: Speaker): void {
    this.world.teleport(x, y);
    this.world.apply(turnAway);
    converse(this.world, ['You looked at me, sir.', 'Residents never look at me.'], by);
  }

  private explain(): void {
    const seen = read(this.world.state);
    const lines = (Object.keys(LOOKS) as (keyof typeof LOOKS)[]).map(id => {
      const [name, ...what] = LOOKS[id];
      return `${name}: ${what[Math.min(what.length - 1, Math.floor(seen[id]))]}.`;
    });
    const total = Math.floor(seen.score);
    const says = total >= WAVED ? 'The pole goes up.' : total >= SIGNED ? 'The book comes out.' : 'The pole stays where it is.';
    this.world.hud({ type: 'card', card: { kicker: 'In four seconds, from the shoes up', title: 'What the guard sees', lines: [...lines, ...(seen.clean ? [] : ['Nose: has one. A shower and a toothbrush come before any jacket.']), `That makes ${total} of the ${WAVED} it takes. ${says}`], icon: 'orchid', tone: total >= WAVED ? 'good' : 'info', button: 'Stand up straight' } });
  }

  private advise(by: Speaker): void {
    converse(this.world, [
      'By being expected, sir. Or by looking as if they were.', 'Parcels go in by the hatch, there, below the lawn. So do the tailor’s jackets, on Tuesdays and Fridays.',
      'Every second Wednesday the gardens are open to everybody. And before eight in the morning I have never stopped a man who was running.', '> Why are you telling me?', 'I am paid to watch the gate. Nobody has ever paid me to dislike you.',
    ], by);
  }

  destroy(): void {
    for (const body of Object.values(this.bodies)) this.world.removeWall(body);
  }
}
