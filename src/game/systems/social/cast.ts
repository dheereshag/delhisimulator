import type Phaser from 'phaser';
import type { Neighbour } from '../../art/friends.ts';
import { friendOf, type FriendId } from '../../life/social.ts';
import { FRIEND_IDS, isFamily } from '../../life/stories/index.ts';
import { SPOTS } from '../../life/stories/spots.ts';
import { openNow, postOf, spotOfStep, stepOf } from '../../life/stories/story.ts';
import type { Where } from '../../life/stories/whereabouts.ts';
import { stageAt } from '../../places.ts';
import type { Point, World } from '../world.ts';
import { Figure } from './figure.ts';
import { Trail } from './trail.ts';

type Picture = Phaser.GameObjects.Image;

export const NEIGHBOURS = FRIEND_IDS.filter(id => !isFamily(id)) as Neighbour[];

/**
 * Behind a counter that somebody else has painted. While they have something new to say it is said right in `front` of them;
 * after that the front belongs to the shop again, and a chat is had at the side. The words come from the `head`.
 */
const COUNTERS: Partial<Record<Neighbour, Record<'front' | 'chat' | 'head', Point>>> = {
  chai_tapri: { front: { x: 744, y: 336 }, chat: { x: 733, y: 336 }, head: { x: 744, y: 322 } },
  general_store: { front: { x: 437, y: 321 }, chat: { x: 409, y: 320 }, head: { x: 437, y: 304 } },
  mobile_shop: { front: { x: 622, y: 321 }, chat: { x: 603, y: 321 }, head: { x: 622, y: 304 } },
};
const IN_THE_PASSAGE: Point = { x: 182, y: 233 };
/** Near enough to be seen arriving, and near enough to be drawn at all. */
const [SEEN, DRAWN] = [270, 420];
const HOME: Point = { x: 1054, y: 438 };

const away = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** A spot that much nearer to somebody than it is, so that E chooses it before its neighbours. */
export function nearer(spot: Point, to: Point, by: number): Point {
  const far = away(spot, to);
  const share = far > by ? by / far : 1;
  return { x: spot.x + (to.x - spot.x) * share, y: spot.y + (to.y - spot.y) * share };
}

/** Everybody he knows, wherever they are: on the street as themselves, or in a picture that belongs to the market, the house or the cricket. */
export class Cast {
  private readonly world: World;
  private readonly figures = new Map<Neighbour, Figure>();
  /** Friends that somebody else is looking after for the moment, such as an evening out. */
  private readonly held = new Set<Neighbour>();
  /** Friends whom another feature draws for the moment, and how many of them do. */
  private readonly lent = new Map<Neighbour, number>();
  /** Seconds until those who have only just finished talking go on with their evening. */
  private readonly lingering = new Map<Neighbour, number>();
  /** Where he is taking the friend who is with him. */
  goal: Point | null = null;
  /** Something is going on that nobody talks through, such as fireworks: E belongs to that. */
  hushed = false;
  /** Friends who have come to a festival. They chat there, but their own story waits, because its words belong to another place. */
  readonly guests = new Set<Neighbour>();
  private readonly uncle?: Picture;
  private readonly aunty?: Picture;
  private readonly players: Partial<Record<Neighbour, Picture>>;
  /** Where everybody should be, worked out again whenever the clock or a friendship has moved. */
  private posts = new Map<Neighbour, Where>();
  private seen: readonly unknown[] = [];

  constructor(world: World) {
    this.world = world;
    this.uncle = this.picture('person-uncle');
    this.aunty = this.picture('person-aunty');
    this.players = { rohit: this.picture('cricket-evening', 'Rohit:'), imran: this.picture('cricket-evening', 'Imran:') };
  }

  private picture(key: string, frame = ''): Picture | undefined {
    return this.world.scene.children.list.find((child): child is Picture => {
      const { texture, frame: shown } = child as Picture;
      return texture?.key === key && String(shown.name).startsWith(frame);
    });
  }

  // --- Where somebody is ---

  /** Where he goes to talk to them, or null when they cannot be met. */
  spotOf(id: Neighbour): Point | null {
    if (this.lent.has(id)) return null;
    const figure = this.figures.get(id);
    if (figure) return figure.sprite;
    const where = this.posts.get(id);
    if (!where || !('inside' in where)) return null;
    switch (where.inside) {
      case 'counter': return COUNTERS[id]![this.hasNews(id) ? 'front' : 'chat'];
      case 'round': return this.uncle ?? null;
      case 'house': return this.aunty ? IN_THE_PASSAGE : null;
      case 'cricket': return this.players[id]?.visible ? this.players[id] : null;
      default: return null;
    }
  }

  /** The conversation of the day, or their story. */
  private hasNews(id: Neighbour): boolean {
    const { state } = this.world;
    return friendOf(state, id).talkedOn !== state.day || openNow(state, id);
  }

  /** Where a step is done that he does alone: at its place, or with whoever is waiting for him there. */
  goalOf(id: FriendId): Point {
    const { state } = this.world;
    const [host] = stepOf(state, id)?.with ?? [];
    return (host && !isFamily(host) && this.spotOf(host as Neighbour)) || spotOfStep(state, id)!;
  }

  /** Where their words hang. */
  headOf(id: FriendId): Point {
    if (isFamily(id)) return this.world.player;
    const spot = this.spotOf(id as Neighbour);
    const counter = COUNTERS[id as Neighbour];
    if (counter && (!spot || spot === counter.chat || spot === counter.front)) return counter.head;
    return spot === IN_THE_PASSAGE ? this.aunty! : spot ?? this.world.player;
  }

  // --- For stories and dates ---

  /** They come along, on foot and on the back seat, until told otherwise. */
  bring(id: Neighbour): void {
    const { world: { player } } = this;
    const figure = this.figures.get(id) ?? this.add(id, this.spotOf(id) ?? { x: player.x - 20, y: player.y });
    this.hold(id);
    figure.company = new Trail(figure);
  }

  /** Walks to a place by the footpaths, and stays there until released. */
  send(id: Neighbour, to: Point, then: (() => void) | null = null): void {
    const figure = this.figures.get(id) ?? this.add(id, to);
    this.hold(id);
    figure.company = null;
    if (away(figure, this.world.player) < SEEN) figure.go(to, then);
    else {
      figure.put(to);
      then?.();
    }
  }

  /** Another feature draws them, because nobody is in two places at once. Answers how to give them back. */
  lend(id: Neighbour): () => void {
    this.lent.set(id, (this.lent.get(id) ?? 0) + 1);
    this.figures.get(id)?.vanish();
    this.figures.delete(id);
    return () => {
      const others = this.lent.get(id)! - 1;
      if (others) this.lent.set(id, others);
      else this.lent.delete(id);
      this.sync();
    };
  }

  private hold(id: Neighbour): void {
    this.held.add(id);
    this.lingering.delete(id);
  }

  /** Back to their own evening. */
  release(id: Neighbour): void {
    this.held.delete(id);
    this.lingering.delete(id);
    const figure = this.figures.get(id);
    if (figure) figure.company = null;
    this.sync();
  }

  /** The same, but they stand about for some seconds first. */
  dismiss(id: Neighbour, after: number): void {
    const figure = this.figures.get(id);
    if (!figure) return this.release(id);
    figure.company = null;
    this.hold(id);
    this.lingering.set(id, after);
  }

  private letGo(dt: number): void {
    for (const [id, left] of this.lingering) {
      const figure = this.figures.get(id);
      if (left <= dt || !figure || away(figure, this.world.player) > SEEN) this.release(id);
      else this.lingering.set(id, left - dt);
    }
  }

  /** Whoever is with him now. */
  get companion(): Neighbour | null {
    return [...this.figures].find(([, { company }]) => company)?.[0] ?? null;
  }

  // --- Every minute and every frame ---

  /** Sends everybody where they should be now. */
  sync(): void {
    this.posts = new Map(NEIGHBOURS.map(id => [id, this.post(id)]));
    for (const id of NEIGHBOURS) if (!this.held.has(id) && !this.lent.has(id)) this.settle(id);
    this.uncle?.setVisible(!this.figures.has('uncle'));
  }

  /** Rent is paid to the aunty in the passage, so she is out at the gate only while he is out as well. */
  private post(id: Neighbour): Where {
    const { state } = this.world;
    const indoors = state.zone === 'room' || state.zone === 'corridor';
    return id === 'aunty' && indoors && !openNow(state, id) ? { inside: 'house' } : postOf(state, id);
  }

  private settle(id: Neighbour): void {
    const where = this.posts.get(id)!;
    const figure = this.figures.get(id);
    if (!('at' in where)) return figure && this.retire(id, figure);
    const goal = SPOTS[where.at];
    if (!figure) return void this.add(id, goal);
    const onTheWay = away(figure.bound, goal) < 3;
    if (onTheWay && !figure.walking) return;
    const { player } = this.world;
    if (away(figure, player) >= SEEN && away(goal, player) >= SEEN) return figure.put(goal);
    if (!onTheWay) figure.go(goal);
    figure.hasten(at => away(at, player) > SEEN);
  }

  private retire(id: Neighbour, figure: Figure): void {
    if (away(figure, this.world.player) < SEEN) figure.leave(HOME);
    else this.remove(id);
  }

  private add(id: Neighbour, at: Point): Figure {
    const figure = new Figure(this.world, id, at);
    this.figures.set(id, figure);
    return figure;
  }

  private remove(id: Neighbour): void {
    this.figures.get(id)?.destroy();
    this.figures.delete(id);
  }

  update(dt: number): void {
    const { player, state } = this.world;
    this.letGo(dt);
    const now = [state.minuteOfDay, state.day, state.life.social];
    if (now.some((value, i) => value !== this.seen[i])) this.sync();
    this.seen = now;
    const outside = state.zone === 'street' && !stageAt(player.x, player.y);
    for (const [id, figure] of this.figures) {
      const near = figure.company ? outside : away(figure, player) < DRAWN;
      // On the back seat they are drawn with the scooter.
      figure.sprite.setVisible(near && !(figure.company && state.riding));
      if (figure.company || near || figure.walking) figure.update(dt);
      if (figure.gone) this.remove(id);
    }
  }

  destroy(): void {
    for (const id of [...this.figures.keys()]) this.remove(id);
  }
}

const casts = new WeakMap<Phaser.Scene, Cast>();
/** The people he knows, for other features: `castOf(world)?.bring('priya')`. */
export const castOf = ({ scene }: World): Cast | undefined => casts.get(scene);
export const enlist = ({ scene }: World, cast: Cast): void => void casts.set(scene, cast);
