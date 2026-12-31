import type Phaser from 'phaser';
import { DOORS, ROAD_END } from '../../art/gali/plan.ts';
import type { NeighbourId } from '../../art/gali/neighbours.ts';
import { didToday, kindness, loanDue, outlook } from '../../life/lane.ts';
import type { MenuOption } from '../../types.ts';
import { powerCut, wetness } from '../../weather.ts';
import { othersBusy } from '../missions/busy.ts';
import { elsewhere } from '../missions/elsewhere.ts';
import type { Point, Spot, World } from '../world.ts';
import { Actor, type Facing } from './actor.ts';
import { earn } from './earn.ts';
import type { Hands } from './hands.ts';
import { giveTo, offerFrom, type Kindness } from './kindnesses.ts';
import { inClass, postAt, ROUTINE, type Post } from './routine.ts';
import { lineFor, NEIGHBOURS, PASSING, type Now } from './talk.ts';

/** Which door each of them goes in by. */
const HOMES: Partial<Record<NeighbourId, Point>> = {
  kanta: DOORS.kanta, qadir: DOORS.tailor, ramphal: { x: 40, y: 150 }, harbans: DOORS.phones, shabnam: DOORS.phones, pinky: DOORS.pinky, gudiya: DOORS.kanta, sonu: DOORS.pinky,
  baldev: DOORS.scrap, lovely: DOORS.parlour, ashok: DOORS.ashok, alok: DOORS.alok, leela: DOORS.pinky, firoz: DOORS.hostel, omprakash: DOORS.hostel, presser: ROAD_END, barber: ROAD_END, rekha: ROAD_END,
};
const CROWD_PACE = 40;
const EARSHOT = 38;
/** Nobody comments on somebody who is only standing there, or twice in a row. */
const HUSH = 8;
/** On the very first morning only these three have come out to look at him, and none of them can wait. */
const FIRST_HUSH = 2.5;
const WELCOME: readonly NeighbourId[] = ['qadir', 'harbans', 'kanta'];
/** Nobody disturbs these three once the blackboard is out. */
const PUPILS: readonly NeighbourId[] = ['pinky', 'gudiya', 'sonu'];

interface Resident { who: NeighbourId; actor: Actor; post: Post | null; borrowed: boolean; turns: number; remarked: number; spot: Spot }

/** Everybody who has a name in the lane, where they are and what they say. */
export class Residents {
  private readonly all: Resident[];
  private hush = 0.5;
  private check = 0;
  /** Whether something more pressing is going on at this point. Chatting can wait. */
  pressing: (at: Point) => boolean = () => false;

  constructor(private readonly world: World, private readonly hands: Hands) {
    this.all = (Object.keys(ROUTINE) as NeighbourId[]).map(who => this.settleIn(who));
  }

  get images(): Phaser.GameObjects.Image[] { return this.all.filter(({ actor }) => actor.visible).map(({ actor }) => actor.image); }

  private settleIn(who: NeighbourId): Resident {
    const { world } = this;
    const post = this.postOf(who);
    const actor = new Actor(world, who, post ?? HOMES[who]!, { facing: post?.face, pose: post?.pose }).show(!!post);
    const resident: Resident = {
      who, actor, post, borrowed: false, turns: 0, remarked: 0,
      spot: world.addSpot({ id: 'gali-' + who, radius: 19, at: actor.image, speaker: NEIGHBOURS[who]!.name, prompt: () => this.promptOf(resident), use: () => this.greet(resident) }),
    };
    return resident;
  }

  private postOf(who: NeighbourId): Post | null {
    const { day, minuteOfDay } = this.world.state;
    return elsewhere(this.world, who) ? null : postAt(who, day, minuteOfDay, powerCut(day, minuteOfDay));
  }

  // --- Where they are ---

  /** After a night, or on a jump in time, nobody is seen walking to where they already are. */
  settle(jumped: boolean): void {
    for (const each of this.all) {
      if (each.borrowed) continue;
      const post = this.postOf(each.who);
      if (post === each.post) continue;
      const before = each.post;
      each.post = post;
      if (jumped) this.stand(each);
      else this.walk(each, before);
    }
  }

  private stand({ who, actor, post }: Resident): void {
    actor.show(!!post).put(post ?? HOMES[who]!);
    if (post) actor.stand(post.pose ?? null, post.face ?? 'down');
  }

  private walk({ who, actor, post }: Resident, before: Post | null = null): void {
    if (post) {
      if (!actor.visible) actor.put(post.comes ? ROAD_END : HOMES[who]!).show(true);
      actor.go(post, CROWD_PACE, () => actor.stand(post.pose ?? null, post.face ?? 'down'));
    } else actor.go(before?.goes ? ROAD_END : HOMES[who]!, CROWD_PACE, () => actor.show(false));
  }

  find(who: string): Actor | undefined {
    return this.all.find(each => each.who === who)?.actor;
  }

  /** A neighbour with something in his way today is not also sitting on his step. */
  borrow(who: string, at: Point, pose: number | null, facing: Facing): boolean {
    const found = this.all.find(each => each.who === who);
    if (!found) return false;
    found.borrowed = true;
    found.actor.show(true).put(at).stand(pose, facing);
    return true;
  }

  giveBack(who: string): void {
    const found = this.all.find(each => each.who === who);
    if (!found?.borrowed) return;
    found.borrowed = false;
    found.post = this.postOf(found.who);
    this.walk(found);
  }

  // --- What they say ---

  private promptOf({ who, actor, borrowed }: Resident): string | null {
    if (PUPILS.includes(who) && inClass(this.world.state.day, this.world.state.minuteOfDay)) return null;
    if (!actor.visible || actor.walking || borrowed || this.hands.busy || this.pressing(this.world.player)) return null;
    return this.offer(who)?.prompt ?? `Talk to ${NEIGHBOURS[who]!.name}`;
  }

  /** Nobody asks a stranger to hold the ladder. */
  private offer(who: NeighbourId): Kindness | null {
    return this.met(who) ? offerFrom(who, this.world.state) : null;
  }

  private say({ who, actor }: Resident, words: string): void {
    const { x, y } = actor.at;
    this.hush = this.world.state.day === 1 ? FIRST_HUSH : HUSH;
    this.world.shout(words, { x, y: y - (actor.pose === null ? 25 : 21) }, NEIGHBOURS[who]!.name, 1800 + words.length * 34);
  }

  private greet(each: Resident): void {
    const offer = this.offer(each.who);
    if (each.actor.pose === null) each.actor.lookAt(this.world.player);
    if (offer?.ask) return this.consider(each, offer);
    if (offer) return this.help(each, offer);
    this.chat(each);
  }

  private chat(each: Resident): void {
    this.say(each, this.met(each.who) ? lineFor(each.who, this.now(), each.turns++) ?? '' : NEIGHBOURS[each.who]!.hello);
    this.world.audio.cue('pop', { volume: 0.05 });
    this.meet(each.who);
    if (!didToday(this.world.state, 'talk-' + each.who)) earn(this.world, now => kindness(now, 'talk-' + each.who, 1));
  }

  /** Nobody parts with that much because he was leaning on a key. */
  private consider(each: Resident, offer: Kindness): void {
    const options: MenuOption[] = [{ id: 'yes', label: offer.prompt, icon: 'cash' }, { id: 'talk', label: 'Not this month', icon: 'argue' }];
    this.world.menu({ title: offer.ask!, options }, id => id === 'yes' ? this.help(each, offer) : this.chat(each), { cancel: null });
  }

  private help(each: Resident, offer: Kindness): void {
    const done = (clean: boolean): void => {
      if (offer.cue) this.world.audio.cue(offer.cue, { volume: 0.12 });
      earn(this.world, state => giveTo(state, offer, clean));
      this.meet(each.who);
      this.say(each, clean ? offer.say : offer.spoilt ?? offer.say);
    };
    if (!offer.work) return done(true);
    this.hands.start({ work: offer.work, done: how => done(how !== 'spoilt') });
  }

  private met(who: NeighbourId): boolean {
    return this.world.state.life.gali.did['met-' + who] !== undefined;
  }

  private meet(who: NeighbourId): void {
    if (!this.met(who)) this.world.apply(state => kindness(state, 'met-' + who, 0));
  }

  now(): Now {
    const { day, minuteOfDay, life: { gali } } = this.world.state;
    return {
      ...outlook(day, gali.respect), minute: minuteOfDay, wet: wetness(day, minuteOfDay) > 0.25, dark: minuteOfDay < 330 || minuteOfDay > 1140,
      loan: !!gali.loan && !loanDue(this.world.state), hot: day % 56 >= 34 && day % 56 <= 45, solved: gali.solved,
    };
  }

  /** People who are looking at him anyway, saying so. */
  private remark(each: Resident): void {
    const { state, player } = this.world;
    const { who, actor } = each;
    if (each.remarked === state.day || !actor.visible || actor.walking) return;
    if (Math.hypot(player.x - actor.at.x, player.y - actor.at.y) > EARSHOT) return;
    const first = !this.met(who);
    if (state.day === 1 && !WELCOME.includes(who)) return;
    const lines = first ? [NEIGHBOURS[who]!.hello] : PASSING[state.riding ? 'riding' : state.pushing ? 'pushing' : 'walking'][who];
    if (!lines) return;
    each.remarked = state.day;
    if (actor.pose === null) actor.lookAt(player);
    this.say(each, lines[(state.day + who.length) % lines.length]);
    if (first) this.meet(who);
  }

  update(dt: number): void {
    this.hush -= dt;
    this.check -= dt;
    for (const { actor } of this.all) actor.update(dt);
    if (this.check > 0 || this.hush > 0 || !this.world.free || this.world.state.speech) return;
    this.check = 0.25;
    if (othersBusy(this.world, 'gali')) return;
    const { x, y } = this.world.player;
    const away = ({ actor: { at } }: Resident): number => Math.hypot(at.x - x, at.y - y);
    this.remark(this.all.reduce((best, each) => (away(each) < away(best) && each.actor.visible ? each : best)));
  }

  quieten(seconds: number): void {
    this.hush = Math.max(this.hush, seconds);
  }

  destroy(): void {
    for (const { spot, actor } of this.all) {
      this.world.removeSpot(spot);
      actor.destroy();
    }
  }
}
