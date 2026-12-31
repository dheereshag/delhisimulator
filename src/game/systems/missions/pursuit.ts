import { CALLER_LOOKS } from '../../art/missions.ts';
import { LINKS, NODES, route, type NodeId } from '../../city/paths.ts';
import { rupees } from '../../format.ts';
import { isMission, planOf } from '../../life/missions.ts';
import { chased, pressing, pressureOf, ring, settleClaim, shakeOff, SHOE_LEATHER, TIME, trouble, type Claim, type Pursuer } from '../../life/pressure.ts';
import { tierIn } from '../../life/respect.ts';
import { stageAt } from '../../places.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { strangers } from '../bystanders.ts';
import { inPicture } from '../../view.ts';
import { Actor, type Look } from '../encounters/actor.ts';
import type { Point, Spot, World } from '../world.ts';
import { inSight, lane, tracker } from './kit.ts';
import { away } from './run.ts';

const STRANGERS: Record<Pursuer, Look> = { aunty: 'm-aunty', bank: 'bank', boss: 'm-boss', police: 'm-police', friend: 'follower' };
/** Whoever was promised something in a mission comes in person. */
export function lookOf({ id, look }: Claim): Look {
  const mission = id.replace('promise:', '');
  return isMission(mission) ? CALLER_LOOKS[planOf(mission).caller] : STRANGERS[look];
}
/** Where each of them would wait for anybody: where he sleeps, drinks, works and drives. */
const POSTS: Record<Pursuer, Point> = { aunty: lane(208, 164), bank: { x: 700, y: 334 }, boss: { x: 1486, y: 1044 }, police: { x: 1156, y: 512 }, friend: { x: 1038, y: 442 } };
const HOURS = { from: 9 * 60, to: 21 * 60 } as const;
/** Pixels at which somebody who waits has noticed him, and how far from his post he will walk for it. */
const [NOTICE, LEASH, TOUCH] = [96, 170, 18] as const;
/** Slower than a man who walks quickly, and nobody here runs. */
const PACE = { waiting: 40, following: 45 } as const;
/** Seconds left alone after a word with somebody. */
const TRUCE = 40;

const HAILS: Record<Pursuer, string> = {
  aunty: 'There he is! I am only standing here. I have been only standing here since nine.', bank: 'Sir! Sir. I have walked from the bank. In these shoes.',
  boss: 'Aman. A word. It is a long word.', police: 'You, with the scooter. Papers. All of them, and slowly, my glasses are new.', friend: 'Hey! You said that you would come back!',
};

/** One tired person who would like a word. Paying, talking and walking away all work. */
class Hunter {
  readonly actor: Actor;
  hailed = false;

  constructor(readonly world: World, readonly claim: Claim, readonly post: Point) {
    this.actor = new Actor(world, lookOf(claim), post, claim.who, 'stand');
  }

  hail(): void {
    this.hailed = true;
    this.world.shout(HAILS[this.claim.look], this.actor, this.claim.who, 3400);
    this.actor.speak(1600);
  }

  destroy(): void {
    this.actor.destroy();
  }
}

/** The menu that everybody walks away from at first. */
function confront(world: World, claim: Claim, at: Point, done?: () => void): void {
  const { id, who, about, sum } = claim;
  const { state } = world;
  const total = (sum ?? 0) + SHOE_LEATHER;
  const rung = pressureOf(state).slips[id]?.rung ?? 0;
  const options: MenuOption[] = sum === null
    ? [{ id: 'listen', label: claim.look === 'boss' ? `Walk with him and hear all of it · ${TIME.talk} min` : `Say sorry, and mean it · ${TIME.talk} min` }]
    : [{ id: 'pay', label: `Pay it now · ${rupees(total)}, with ${rupees(SHOE_LEATHER)} for the walk`, icon: 'cash', disabled: state.balanceInr < total },
      { id: 'tomorrow', label: `Ask for one day more · ${TIME.talk} min${rung ? ' · they have heard it before' : ''}` }];
  world.menu({ title: `"It is about ${about}. I would also rather be at home."`, options }, choice => {
    world.pass(now => {
      const later = choice === 'pay' ? now : advanceMinutes(now, TIME.talk);
      return choice === 'tomorrow' ? ring(later, id) : settleClaim(later, id, sum === null ? 0 : SHOE_LEATHER);
    }, () => {
      world.audio.play(choice === 'pay' ? 'cash' : 'switch');
      world.shout(choice === 'pay' ? 'Thank you. You have no idea how rarely I get to say that.' : choice === 'tomorrow' ? 'Tomorrow. I will write “tomorrow”. I have a whole page of it.' : 'Good. That was all. It was mostly that nobody had said it.', at, who, 3600);
      done?.();
    });
  }, { cancel: 'Walk on, quickly', onCancel: done, from: { at, speaker: who } });
}

/** Those who wait where he is bound to come past. */
export class Waiters {
  private hunters: Hunter[] = [];
  private readonly spots = new Map<Hunter, Spot>();
  private truce = 0;
  private seen: unknown;
  private moment = '';

  /** `walking` is the matter of whoever is on foot behind him, and cannot wait somewhere as well. */
  constructor(private readonly world: World, private readonly undisturbed: () => boolean, private readonly walking: () => string | null) {}

  /** Whoever it is, and where, for people who have friends in the lane. */
  get places(): Array<{ claim: Claim; at: Point }> {
    return this.hunters.map(({ claim, post }) => ({ claim, at: post }));
  }

  private wanted(): Claim[] {
    const { state } = this.world;
    const count = trouble(state);
    if (count < 2 || state.minuteOfDay < HOURS.from || state.minuteOfDay >= HOURS.to) return [];
    // Told in the market that he has gone abroad for good.
    if (tierIn(state, 'market') >= 3 && dayRoll(state.day, 1720) < 0.5) return [];
    // The bank sends its own two men for anything that it can drive away.
    const heavy = (id: string): boolean => state.life.loans.active.some(one => `loan:${one.id}` === id && one.asset && one.late >= 2);
    const faces = new Set<Pursuer>();
    return pressing(state).filter(({ id, look }) => id !== this.walking() && !heavy(id) && !faces.has(look) && !!faces.add(look)).slice(0, count >= 3 ? 2 : 1);
  }

  private sync(): void {
    const { state } = this.world;
    const moment = `${Math.floor(state.minuteOfDay / 10)}${this.walking()}`;
    if (state.life.pressure === this.seen && moment === this.moment) return;
    [this.seen, this.moment] = [state.life.pressure, moment];
    const wanted = this.wanted();
    for (const one of this.hunters.filter(({ claim }) => !wanted.some(({ id }) => id === claim.id))) this.dismiss(one);
    for (const claim of wanted) if (!this.hunters.some(one => one.claim.id === claim.id)) this.post(claim);
  }

  private post(claim: Claim): void {
    const hunter = new Hunter(this.world, claim, POSTS[claim.look]);
    this.hunters.push(hunter);
    this.spots.set(hunter, this.world.addSpot({ id: 'claim-' + claim.id, prompt: `Talk to ${claim.who}`, radius: 26, first: true, at: hunter.actor, speaker: claim.who, use: () => this.meet(hunter) }));
  }

  private meet({ claim, actor }: Hunter): void {
    actor.stay();
    this.truce = TRUCE;
    confront(this.world, claim, actor);
  }

  update(dt: number): void {
    this.sync();
    if (this.world.free) this.truce = Math.max(0, this.truce - dt);
    for (const hunter of [...this.hunters]) {
      hunter.actor.update(dt);
      if (this.world.free) this.watch(hunter);
    }
  }

  private watch(hunter: Hunter): void {
    const { actor, post } = hunter;
    const { player, state } = this.world;
    const gap = away(actor, player);
    if (gap > 260) hunter.hailed = false;
    const chase = !this.truce && this.undisturbed() && player.visible && gap < (hunter.hailed ? 150 : NOTICE) && away(player, post) < LEASH && !state.riding;
    if (!chase) {
      if (away(actor, post) > 4) actor.walk(post, PACE.waiting);
      return;
    }
    if (!hunter.hailed) hunter.hail();
    if (gap < TOUCH) return this.meet(hunter);
    actor.walk(player, PACE.waiting);
  }

  private dismiss(hunter: Hunter): void {
    this.hunters.splice(this.hunters.indexOf(hunter), 1);
    const spot = this.spots.get(hunter);
    if (spot) this.world.removeSpot(spot);
    this.spots.delete(hunter);
    hunter.destroy();
  }

  destroy(): void {
    for (const hunter of [...this.hunters]) this.dismiss(hunter);
  }
}

const LINE = 'pursuit';
/** Seconds out of his sight that lose him, on foot after somebody before he needs a snack, and of the snack. */
const [UNSEEN, HUNGRY, SNACK, OUTDOORS] = [22, 15, 6, 12] as const;
const SIGHT = 150;
/** Seconds that he gives himself to find him at all. Until then nobody can say that he has been lost. */
const SEARCH = 30;
/** Three strangers near him, and he is one of four. */
const CROWD = { count: 3, near: 46 } as const;
const SNACKS = ['One moment. One plate. I will catch you up.', 'You go on. I have found something fried.', 'My knee. Also, that smells very good.'] as const;

/** Seconds that he stands where he lost him, and thinks. */
const GUESS = 2.5;

const nodeBy = (at: Point): NodeId => Object.keys(NODES).reduce((best, id) => away(NODES[id], at) < away(NODES[best], at) ? id : best);
/** People who know the street go round the next corner that looks right. */
const guess = (from: Point, him: Point): Point => LINKS[nodeBy(from)].map(({ to }) => NODES[to]).sort((a, b) => away(a, him) - away(b, him))[0] ?? from;

function wayTo(from: Point, to: Point): Point[] {
  const way = [...route(nodeBy(from), nodeBy(to)).map(id => NODES[id]), to];
  // Not back to a corner that he has already turned.
  return way.length > 1 && away(from, way[1]) < away(way[0], way[1]) ? way.slice(1) : way;
}

/** One man, on foot, once a day. He is not dangerous. He is only behind him. */
export class Follower {
  private hunter: Hunter | null = null;
  private age = 0;
  private unseen = 0;
  private walked = 0;
  private snack = 0;
  private outdoors = 0;
  private lost: Point = { x: 0, y: 0 };
  private way: Point[] = [];
  private guessing = 0;
  private misled = false;
  private found = false;
  /** He had him in his eye a moment ago. */
  private watching = false;
  private talking = false;
  private readonly line: ReturnType<typeof tracker>;

  constructor(private readonly world: World, private readonly undisturbed: () => boolean) {
    this.line = tracker(world, LINE);
  }

  get matter(): string | null { return this.hunter?.claim.id ?? null; }

  update(dt: number): void {
    if (!this.hunter) return this.look(dt);
    const { actor, claim } = this.hunter;
    actor.update(dt);
    if (!pressing(this.world.state).some(({ id }) => id === claim.id)) return this.clear();
    if (!this.world.free || this.talking) return;
    if (this.outside()) this.hunt(this.hunter, dt);
    else this.shelter(dt);
  }

  /** A door is the oldest corner there is. Nobody waits in front of one for long. */
  private shelter(dt: number): void {
    this.unseen += dt;
    this.report(false, false);
    if (this.unseen >= UNSEEN) this.giveUp();
  }

  private outside(): boolean {
    const { state, player } = this.world;
    return state.zone === 'street' && player.visible && !stageAt(player.x, player.y);
  }

  private look(dt: number): void {
    const { state } = this.world;
    if (!this.outside()) this.outdoors = 0;
    else if (this.world.free && this.undisturbed() && !state.riding) this.outdoors += dt;
    if (this.outdoors < OUTDOORS || trouble(state) < 3 || pressureOf(state).chasedOn === state.day || state.minuteOfDay < HOURS.from || state.minuteOfDay >= HOURS.to) return;
    const claim = pressing(state).find(({ look }) => look !== 'aunty') ?? pressing(state)[0];
    if (claim) this.begin(claim);
  }

  private begin(claim: Claim): void {
    const { world, world: { player } } = this;
    const from = Object.values(NODES).filter(at => away(at, player) > 235 && !inPicture(world.scene.cameras.main.worldView, at, 30)).sort((a, b) => away(a, player) - away(b, player))[0];
    world.apply(chased);
    const look: Claim = claim.look === 'aunty' ? { ...claim, look: 'friend', who: 'A nephew of the landlady' } : claim;
    this.hunter = new Hunter(world, look, from);
    [this.age, this.unseen, this.walked, this.snack, this.guessing] = [0, 0, 0, 0, 0];
    [this.misled, this.found, this.watching, this.talking] = [false, false, false, false];
    this.lost = { x: player.x, y: player.y };
    this.way = [];
    world.audio.cue('whoosh', { volume: 0.08, rate: 0.8 });
    world.toast('Somebody is walking behind you', { text: `It is about ${claim.about}. Tired, and not running.`, icon: 'slip-3' });
  }

  /** A quarter of the market says that he went left. */
  private mislead(): void {
    const { state, player } = this.world;
    if (this.misled || tierIn(state, 'market') < 2 || player.y > 480) return;
    this.misled = true;
    this.lost = { ...NODES.verge };
    this.unseen += UNSEEN / 2;
    this.world.shout('Him? He went that way. No, further.', { x: player.x - 60, y: player.y - 10 }, 'A shopkeeper', 3000);
  }

  private hunt(hunter: Hunter, dt: number): void {
    const { player, scene, state } = this.world;
    const { actor } = hunter;
    this.age += dt;
    const gap = away(actor, player);
    const crowd = strangers(scene).filter(one => away(one, player) < CROWD.near).length >= CROWD.count;
    // Whoever he has lost among other people he does not find again there, not even next to him.
    const sees = !this.snack && gap < SIGHT && (!crowd || this.watching && gap < 40) && inSight(this.world, actor, player);
    this.watching = sees;
    if (sees) {
      if (!hunter.hailed && gap < 110) hunter.hail();
      this.found = true;
      this.lost = { x: player.x, y: player.y };
      this.unseen = Math.max(0, this.unseen - dt * 2);
      this.way = [];
      this.mislead();
    } else if (this.found || this.age > SEARCH) this.unseen += dt * (state.riding ? 2 : 1);
    this.report(sees, crowd);
    if (this.unseen >= UNSEEN || gap > 900) return this.giveUp();
    if (this.rests(actor, dt)) return;
    if (sees && gap < TOUCH) return this.caught(hunter);
    this.walk(actor, sees, dt);
  }

  private rests(actor: Actor, dt: number): boolean {
    if (this.snack > 0) {
      this.snack -= dt;
      if (this.snack <= 0) actor.stay();
      return this.snack > 0;
    }
    this.walked += dt;
    if (this.walked < HUNGRY) return false;
    this.walked = 0;
    this.snack = SNACK;
    actor.stay('eat');
    this.world.shout(SNACKS[Math.floor(this.age) % SNACKS.length], actor, actor.name, 2600);
    return true;
  }

  /** Straight at him, or by the footpaths to where he was last, and then on by guessing. */
  private walk(actor: Actor, sees: boolean, dt: number): void {
    if (sees) return actor.walk(this.lost, PACE.following);
    if (!this.way.length && away(actor, this.lost) < 8) {
      actor.stay('fret');
      if (!this.guessing && away(actor, this.world.player) < 60) {
        this.found = true;
        this.world.shout('Excuse me. Have you seen a man who looks like everybody?', actor, actor.name, 2600);
      }
      this.guessing += dt;
      if (this.guessing < GUESS) return;
      this.guessing = 0;
      this.lost = guess(actor, this.world.player);
    }
    if (!this.way.length) this.way = wayTo(actor, this.lost);
    if (away(actor, this.way[0]) < 5) this.way.shift();
    if (this.way[0]) actor.walk(this.way[0], PACE.following);
  }

  private report(sees: boolean, crowd: boolean): void {
    this.line({
      title: sees ? 'You have been seen' : this.snack > 0 ? 'A stop for a snack' : 'Stay out of sight', icon: 'eye', order: 1, tone: sees ? 'bad' : 'good',
      detail: sees ? 'Walk round a corner, or into a crowd' : crowd ? 'You are one of many. Stay among them' : 'Looking the other way', progress: Math.round(this.unseen / UNSEEN * 20) / 20,
    });
  }

  private caught(hunter: Hunter): void {
    hunter.actor.stay();
    this.talking = true;
    confront(this.world, hunter.claim, hunter.actor, () => this.clear());
  }

  private giveUp(): void {
    const { world } = this;
    const before = world.state;
    world.apply(shakeOff);
    const text = world.state === before ? 'The note says “not found”. At four slips it stays in the file all the same.' : 'The note says “not found”. One slip goes back into the drawer.';
    world.toast('You have been lost', { text, tone: 'good', icon: 'slip-1' });
    this.clear();
  }

  clear(): void {
    this.line(null);
    this.hunter?.destroy();
    this.hunter = null;
    this.outdoors = 0;
  }
}
