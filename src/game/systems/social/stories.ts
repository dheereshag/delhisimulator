import type { Neighbour } from '../../art/friends.ts';
import { affords } from '../../life/effects.ts';
import { friendOf, FRIENDS, patchSocial, type FriendId } from '../../life/social.ts';
import { FRIEND_IDS, isFamily, PEOPLE } from '../../life/stories/index.ts';
import { spotOf } from '../../life/stories/spots.ts';
import { finishStep, looked, meetingAt, opensWhen, openNow, sceneOf, searching, spotOfStep, stepOf, storyOver, waiting } from '../../life/stories/story.ts';
import type { Along, Step } from '../../life/stories/types.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { Hands } from '../gali/hands.ts';
import { declare, othersBusy } from '../missions/busy.ts';
import type { Point, World } from '../world.ts';
import { nearer, type Cast } from './cast.ts';
import { warm } from './talks.ts';
import type { Telling } from './telling.ts';

const REACH = 20;
/** An errand comes before whatever else lies about in the same place. */
const SOONER = 9;
/** Near enough to say "here", and slow enough to have noticed. */
const [THERE, SLOW] = [54, 60];
const NOWHERE: Point = { x: -9999, y: -9999 };
const TRACK = 'social-story';
const BLACKOUT = 3;
/** Minutes before somebody who was going to walk with him goes home, and seconds they stay after a scene. */
const [PATIENCE, LINGER] = [240, 9];
/** Milliseconds after a scene in which E still belongs to its last line. */
const CURTAIN = 1400;

const clockOf = ({ day, minuteOfDay }: SimState): number => day * 1440 + minuteOfDay;

interface Walk { id: Neighbour; step: Along; since: number; far: number; told: number }

/** The scenes of thirteen lives, one step after another. */
export class Stories {
  private readonly world: World;
  private readonly cast: Cast;
  private readonly telling: Telling;
  private readonly hands: Hands;
  private walk: Walk | null = null;
  /** Whose scene is being told at this moment. */
  private told: FriendId | null = null;
  private endedAt = -CURTAIN;

  constructor(world: World, cast: Cast, telling: Telling, hands: Hands) {
    this.world = world;
    this.cast = cast;
    this.telling = telling;
    this.hands = hands;
    declare(world, 'story', () => !!this.walk || !!this.told);
    for (const id of FRIEND_IDS) this.place(id);
  }

  /** Somewhere to go alone: an errand, or a place to look. */
  private place(id: FriendId): void {
    const { world } = this;
    const here = (): Point => this.alone(id) ? nearer(this.cast.goalOf(id), world.player, SOONER) : NOWHERE;
    world.addSpot({
      id: 'social-errand-' + id, radius: REACH, speaker: FRIENDS[id],
      at: { get x() { return here().x; }, get y() { return here().y; } },
      prompt: () => this.alone(id) ? (stepOf(world.state, id) as Step & { prompt: string }).prompt : null,
      use: () => this.run(id),
    });
  }

  private alone(id: FriendId): boolean {
    const step = stepOf(this.world.state, id);
    return (step?.do === 'errand' || step?.do === 'search') && openNow(this.world.state, id);
  }

  get justOver(): boolean {
    return this.world.scene.time.now - this.endedAt < CURTAIN;
  }

  /** What E would do beside a friend whose story goes on here and now, or null. */
  prompt(id: Neighbour): string | null {
    const { state } = this.world;
    const step = stepOf(state, id);
    if (!step || this.walk || othersBusy(this.world, 'story') || this.cast.guests.has(id) || this.alone(id) || step.do === 'phone' || !openNow(state, id)) return null;
    if (step.do === 'along') return `Set off with ${FRIENDS[id]}`;
    return step.do === 'work' ? step.prompt : `${FRIENDS[id]} · ${sceneOf(state, id)!.title}`;
  }

  run(id: FriendId): void {
    const step = stepOf(this.world.state, id);
    if (!step || !openNow(this.world.state, id)) return;
    switch (step.do) {
      case 'errand': return this.errand(id, step.price ?? 0);
      case 'search': return this.search(id);
      case 'work': return this.work(id as Neighbour);
      case 'along': return this.setOut(id as Neighbour, step);
      default: return this.finish(id);
    }
  }

  private errand(id: FriendId, price: number): void {
    const { world } = this;
    if (!affords(world.state, { cash: -price })) return world.speak('My pocket says no. It says it quite clearly.', 2600);
    if (price) world.float(`−₹${price}`, 'bad');
    world.audio.cue(price ? 'coin' : 'pop');
    this.finish(id);
  }

  private search(id: FriendId): void {
    const { line, last } = searching(this.world.state, id)!;
    this.telling.say([{ by: '*', text: line }], () => {
      if (last) return this.finish(id);
      this.world.apply(state => looked(state, id));
      this.track();
    });
  }

  private work(id: Neighbour): void {
    const step = stepOf(this.world.state, id);
    if (step?.do !== 'work') return;
    this.hands.start({
      work: step.work,
      done: how => how === 'spoilt' ? this.world.shout('Once more. It was nearly something.', this.cast.headOf(id), FRIENDS[id], 2600) : this.finish(id),
    });
  }

  // --- Walking together ---

  private setOut(id: Neighbour, step: Along): void {
    const goal = spotOf(step.at);
    const { player } = this.world;
    this.walk = { id, step, since: clockOf(this.world.state), far: Math.max(60, Math.hypot(goal.x - player.x, goal.y - player.y)), told: 0 };
    this.cast.bring(id);
    this.cast.goal = goal;
    this.world.audio.cue('pop');
    this.follow(id);
  }

  update(): void {
    const { walk, world: { player, speed, free, state } } = this;
    if (!walk) return;
    if (clockOf(state) - walk.since > PATIENCE) return this.drop();
    const goal = spotOf(walk.step.at);
    const left = Math.hypot(goal.x - player.x, goal.y - player.y);
    if (left < THERE && speed < SLOW && free) return this.arrive(walk);
    const { lines: riding, onFoot = riding } = walk.step;
    const lines = state.riding ? riding : onFoot;
    // Not before they are on their way, so that he has had time to fetch the scooter.
    const due = 1 - left / walk.far >= (walk.told + 0.5) / (lines.length + 0.5);
    if (!free || state.speech || walk.told >= lines.length || !due) return;
    this.world.shout(lines[walk.told++], state.riding ? player : this.cast.headOf(walk.id), FRIENDS[walk.id], 5200);
  }

  private arrive({ id, step }: Walk): void {
    if (this.world.state.riding) this.world.dismount();
    this.walk = this.cast.goal = null;
    this.cast.send(id, spotOf(step.at));
    this.finish(id);
  }

  // --- Ends ---

  /** Tells what happens in this step, and then it has happened. */
  private finish(id: FriendId): void {
    const { world } = this;
    const { beats = [], minutes = 0 } = stepOf(world.state, id)!;
    this.told = id;
    this.track();
    this.telling.perform(sceneOf(world.state, id)!.title, id, beats, () => {
      const done = (state: SimState): SimState => finishStep(minutes ? advanceMinutes(state, minutes) : state, id);
      if (minutes < BLACKOUT) return this.close(id, done);
      world.occupy(true);
      world.pass(state => state, () => {
        world.occupy(false);
        this.close(id, done);
      });
    });
  }

  private close(id: FriendId, change: (state: SimState) => SimState): void {
    const { world } = this;
    const { scenes } = friendOf(world.state, id);
    const { title } = sceneOf(world.state, id)!;
    this.told = null;
    this.endedAt = world.scene.time.now;
    warm(world, id as Neighbour, change);
    if (!isFamily(id)) this.cast.dismiss(id as Neighbour, LINGER);
    if (friendOf(world.state, id).scenes > scenes) this.applaud(id, title);
    else world.audio.cue('tick');
    this.track();
  }

  /** The end of a scene, and the end of a story. */
  applaud(id: FriendId, title: string): void {
    const { world } = this;
    const { length } = PEOPLE[id].story;
    const { scenes } = friendOf(world.state, id);
    world.audio.cue('quest');
    if (!storyOver(world.state, id)) return world.toast(title, { text: `${FRIENDS[id]} · ${scenes} of ${length}`, tone: 'gold', icon: 'heart' });
    world.hud({ type: 'card', card: { title: FRIENDS[id], lines: [`“${title}” was the last page of this story. The rest is only life, and you are in it.`], icon: 'heart', tone: 'gold', button: 'Good' } });
  }

  /** The one story he follows, in the objectives. */
  track(): void {
    const { state } = this.world;
    const open = waiting(state);
    const id = open.find(one => one === state.life.social.followed) ?? open[0];
    const step = id && stepOf(state, id);
    if (!step || this.told) return this.world.track(TRACK, null);
    const together = this.walk?.id === id;
    const target = together ? spotOf(this.walk!.step.at) : this.standing(id) ?? spotOfStep(state, id);
    this.world.track(TRACK, {
      title: this.headline(id, step), detail: together ? `To ${spotOf(this.walk!.step.at).name}` : opensWhen(state, id) || this.whereTo(id, step),
      icon: step.do === 'errand' && step.icon || 'heart', order: 10, target,
    });
  }

  /** Behind a counter or on a round, people are not exactly where the step says. */
  private standing(id: FriendId): Point | undefined {
    const { state } = this.world;
    if (isFamily(id) || !openNow(state, id)) return undefined;
    const spot = this.alone(id) ? this.cast.goalOf(id) : this.cast.spotOf(id as Neighbour);
    return spot ? { x: spot.x, y: spot.y } : undefined;
  }

  /** Short enough for the corner of the screen. Contacts has the whole sentence. */
  private headline(id: FriendId, step: Step): string {
    return 'prompt' in step ? step.prompt.split(' · ')[0] : `${FRIENDS[id]} · ${sceneOf(this.world.state, id)!.title}`;
  }

  private whereTo(id: FriendId, step: Step): string {
    if (step.do === 'phone') return `Call ${FRIENDS[id]} from Contacts`;
    const { state } = this.world;
    const at = step.do === 'search' ? searching(state, id)!.at : meetingAt(state, id);
    if (step.do === 'along' && at !== step.at) return `From ${spotOf(at!).name} to ${spotOf(step.at).name}`;
    return at ? `At ${spotOf(at).name}` : FRIENDS[id];
  }

  follow(id: FriendId): void {
    this.world.apply(state => patchSocial(state, { followed: id }));
    this.track();
  }

  /** He has slept or worked in between: whoever was with him has gone home, and the walk can begin again. */
  private drop(): void {
    const { id } = this.walk!;
    this.world.toast(`${FRIENDS[id]} has gone home`, { text: 'You can set out again another time.', icon: 'heart' });
    this.cast.release(id);
    this.walk = this.cast.goal = null;
    this.track();
  }

  /** He is asleep, or has fainted. Whatever had begun can begin again another day. */
  halt(): void {
    this.hands.drop();
    if (this.walk) this.drop();
    if (!this.told) return;
    if (!isFamily(this.told)) this.cast.release(this.told as Neighbour);
    this.told = null;
    this.track();
  }

  /** A step that happened on the telephone. */
  hungUp(id: FriendId): void {
    if (stepOf(this.world.state, id)?.do !== 'phone' || !openNow(this.world.state, id)) return;
    this.close(id, state => finishStep(state, id));
  }
}
