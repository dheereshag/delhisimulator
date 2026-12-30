import type Phaser from 'phaser';
import type { IconId } from '../../art/icons.ts';
import type { Tracked } from '../../bridge.ts';
import { ACTS, type ActId, type Pose } from '../../city/acts.ts';
import type { Bed } from '../../audio.ts';
import { carries, doneFor, finish, keepsake, pack, type Occasion } from '../../life/festivals.ts';
import type { Effects } from '../../life/effects.ts';
import { kindness } from '../../life/lane.ts';
import { hearts, type FriendId } from '../../life/social.ts';
import type { SimState } from '../../types.ts';
import { raining } from '../../weather.ts';
import { LIFE_ATLAS, type Figure, type Wardrobe } from '../crowd/figure.ts';
import { people } from '../../art/gali/neighbours.ts';
import { LANE_ATLAS } from '../gali/actor.ts';
import { earn } from '../gali/earn.ts';
import type { Hands } from '../gali/hands.ts';
import { castOf } from '../social/cast.ts';
import type { Neighbour } from '../../art/friends.ts';
import type { Point, Spot, World } from '../world.ts';
import { FESTIVAL_ATLAS, type Show } from './show.ts';

/** Something that is going on now. Nothing else of the festival can be started meanwhile. */
export interface Act {
  update(dt: number): void;
  /** Leaves everything as it should be, finished or not. */
  stop(): void;
}

/** One thing to do. */
export interface Moment {
  id: string;
  /** Days from the festival on which it can be done: 0 is the day itself, -3 three days before. */
  when: readonly [from: number, to: number];
  /** Hours of the day, as decimals. */
  hours: readonly [from: number, to: number];
  /** Up to about 27 letters fit into the list. */
  title: string;
  icon: IconId;
  /** May move along, when it is about several people in turn. */
  at: Point;
  /** Whose turn it is, or which one, under the title. */
  detail?: () => string;
  /** What E does. Without one it happens by itself, and is only listed. */
  prompt?: string;
  speaker?: string;
  radius?: number;
  /** Has to have been done before. */
  after?: string;
  /** Something from the cart, which has to be in his bag. */
  needs?: string;
  /** Any other condition. */
  ready?: (state: SimState) => boolean;
  /** Not in the rain. */
  dry?: boolean;
  start?: (party: Party) => void;
}

/** Somebody who has come for it, and what he does with himself. */
export interface Guest { who: string; x: number; y: number; act: ActId; hours?: readonly [number, number]; says?: readonly string[]; name?: string; sheltered?: boolean }

/** A guest who has arrived. `pose` and `tint` belong to whatever is going on. */
export interface Standing extends Guest { figure: Figure; n: number; jump: number; pose: Pose | null; tint: number; shown: number }

export interface Plan {
  moments: readonly Moment[];
  update?: (dt: number) => void;
  /** What he writes on the back of the photograph. */
  note: () => string;
  /** What is still to be said once the day is over. */
  over?: (state: SimState) => SimState;
  /** Whatever the party itself does not know about. */
  destroy?: () => void;
}
/** Puts up whatever one day of a festival needs, and says what there is to do. */
export type Planner = (party: Party) => Plan;

/** A glow, how bright it is at night, and whether anybody has lit it. */
export interface Light { image: Phaser.GameObjects.Image; strength: number; burning: boolean }

const DRAWN = 330;
const EARSHOT = 300;
const BREATH = 1.4;
/** Nobody is there from one moment to the next, or gone. Shares of a second. */
const COMES = 1.6;

/** What stays from one festival to the next. */
export interface Crew { show: Show; wardrobe: Wardrobe; hands: Hands }

/** One day of a festival: everything put up for it, everybody who has come, and what is being done just now. */
export class Party {
  readonly world: World;
  readonly occasion: Occasion;
  readonly hands: Hands;
  readonly show: Show;
  /** Everything there is to do today. */
  moments: readonly Moment[] = [];
  act: Act | null = null;
  /** Seconds until something new can begin, so that the last press of one thing is not the first of the next. */
  breath = 0;
  /** Friends who turned up. */
  readonly came = new Set<FriendId>();
  readonly images: Phaser.GameObjects.Image[] = [];
  private readonly spots: Spot[] = [];
  private readonly bodies: Phaser.Physics.Arcade.StaticBody[] = [];
  readonly guests: Standing[] = [];
  private readonly wardrobe: Wardrobe;
  private readonly lights: Light[] = [];
  private dark = 0;
  private readonly sent = new Set<Neighbour>();
  private readonly beds = new Set<Bed>();
  private readonly lines = new Map<string, string>();
  /** What the guests go by. It stands still while something is going on, so that nobody leaves in the middle of it. */
  private seen: { hour: number; wet: boolean };
  private clock = 0;

  constructor(world: World, occasion: Occasion, { show, wardrobe, hands }: Crew) {
    this.wardrobe = wardrobe;
    this.world = world;
    this.occasion = occasion;
    this.show = show;
    this.hands = hands;
    this.seen = { hour: this.hour, wet: this.wet };
  }

  get since(): number { return this.occasion.since; }
  get today(): boolean { return this.occasion.since === 0; }
  get hour(): number { return this.world.state.minuteOfDay / 60; }
  get wet(): boolean { return raining(this.world.state.day, this.world.state.minuteOfDay); }
  /** One of several lines, a different one next year. */
  yearly<T>(lines: readonly T[]): T { return lines[(this.occasion.year - 1) % lines.length]; }
  /** What he writes on the back when he was there for all of it, and what when he was not. */
  recall(lines: readonly string[], needs: readonly string[], otherwise: string): string { return needs.every(id => this.did(id)) ? this.yearly(lines) : otherwise; }
  did(id: string): boolean { return doneFor(this.world.state, this.occasion.key).includes(id); }
  has(id: string): boolean { return carries(this.world.state, id) > 0; }
  /** Something is being done, whichever way. */
  get busy(): boolean { return !!this.act || this.hands.busy; }

  /** A line in his list. Can be called every frame: it is only sent on when it says something new. */
  track(id: string, item: Tracked | null): void {
    const line = JSON.stringify(item);
    if ((this.lines.get(id) ?? 'null') === line) return;
    this.lines.set(id, line);
    this.world.track(id, item);
  }

  // --- Putting things up ---

  put(name: string, { x, y }: Point, { depth = y, flat = false, frame = 0, solid = 0, shadow = true } = {}): Phaser.GameObjects.Image {
    const image = this.world.scene.add.image(Math.round(x), Math.round(y), FESTIVAL_ATLAS, `${name}:${frame}`).setOrigin(0.5, flat ? 0.5 : 1).setDepth(flat ? 2 : depth);
    this.images.push(image);
    // A shadow that follows is also one that goes away with whatever threw it.
    if (shadow && !flat) this.world.shadow(image, true);
    if (solid) this.bodies.push(this.world.addWall([x - solid / 2, y - 7, solid, 7]));
    return image;
  }

  /** A light that comes on by itself as the day goes, or one that somebody has to light. */
  light(x: number, y: number, scale: number, { tint = 0xffb45a, strength = 0.7, burning = true } = {}): Light {
    const image = this.world.glow(x, y, scale, { tint, always: true });
    this.images.push(image);
    const light = { image, strength, burning };
    this.lights.push(light);
    return light;
  }

  /** 0 at night, 1 in full daylight. */
  shade(day: number): void {
    this.dark = 1 - day;
    this.relight();
  }

  /** After somebody has lit one, or put one out. */
  relight(): void {
    for (const { image, strength, burning } of this.lights) image.setAlpha(burning ? strength * this.dark : 0);
  }

  spot(spot: Spot): Spot {
    this.spots.push(this.world.addSpot(spot));
    return spot;
  }

  /** A spot that comes before small talk and sleeping dogs. */
  first(spot: Spot): Spot {
    return this.spot({ ...spot, first: true });
  }

  drop(spot: Spot): void {
    this.world.removeSpot(spot);
    this.spots.splice(this.spots.indexOf(spot), 1);
  }

  remove(image: Phaser.GameObjects.Image): void {
    this.images.splice(this.images.indexOf(image), 1);
    image.destroy();
  }

  // --- People ---

  /** Strangers and neighbours. Whoever has something to say can be spoken to. */
  invite(guests: readonly Guest[]): void {
    for (const guest of guests) {
      const [figure] = this.wardrobe.take(1);
      figure.body.setTexture(guest.who in people ? LANE_ATLAS : LIFE_ATLAS, `${guest.who}:0`);
      const standing: Standing = { ...guest, figure, n: this.guests.length, jump: 0, pose: null, tint: 0xffffff, shown: 0 };
      this.guests.push(standing);
      if (guest.says) this.listen(standing, guest.says);
    }
  }

  private listen(guest: Standing, lines: readonly string[]): void {
    let next = this.occasion.year - 1;
    this.spot({
      id: `festival-${guest.name ?? guest.who}`, radius: 19, at: { x: guest.x, y: guest.y + 3 }, speaker: guest.name,
      prompt: () => this.present(guest) && !this.busy ? `Talk to ${guest.name}` : null,
      use: () => this.world.speak(`"${lines[next++ % lines.length]}"`, 4600),
    });
  }

  private present({ hours, sheltered, x, y }: Standing): boolean {
    const { hour, wet } = this.seen;
    return this.near({ x, y }) && (!hours || (hour >= hours[0] && hour < hours[1])) && (sheltered || !wet || this.occasion.id === 'rakhi');
  }

  private near({ x, y }: Point): boolean {
    return Math.abs(x - this.world.player.x) < DRAWN && Math.abs(y - this.world.player.y) < DRAWN;
  }

  /** Everybody within sight leaves the ground for a moment. */
  cheer(): void {
    for (const guest of this.guests) guest.jump = 0.5 + Math.random() * 0.5;
    this.world.audio.cue('cheer', { volume: 0.11 });
  }

  /** Friends who like him enough come over and stay until the end. */
  gather(who: readonly Neighbour[], places: readonly Point[], enough: number): void {
    const cast = castOf(this.world);
    const coming = who.filter(id => hearts(this.world.state, id) >= enough).slice(0, places.length);
    for (const [i, id] of coming.entries()) {
      if (this.sent.has(id) || cast?.companion === id) continue;
      this.sent.add(id);
      this.came.add(id);
      cast?.guests.add(id);
      cast?.send(id, places[i]);
    }
  }

  /** Back to their own evening. */
  dismiss(): void {
    const cast = castOf(this.world);
    for (const id of this.sent) {
      cast?.guests.delete(id);
      if (cast?.companion !== id) cast?.release(id);
    }
    this.sent.clear();
  }

  private perform(guest: Standing, dt: number): void {
    const { figure, who, x, y, act, n, tint } = guest;
    guest.shown = this.near(guest) ? Math.max(0, Math.min(1, guest.shown + (this.present(guest) ? dt : -dt) * COMES)) : 0;
    if (!guest.shown) return figure.hide();
    guest.jump = Math.max(0, guest.jump - dt);
    const pose: Pose = guest.pose ? guest.pose : guest.jump ? ACTS.laugh(guest.jump, n) : ACTS[act](this.clock, n);
    figure.show({ frame: `${who}:${pose.frame}`, x: x + (pose.dx ?? 0), y: y + (pose.dy ?? 0), lift: pose.lift, carry: pose.carry, alpha: guest.shown });
    figure.body.setTint(tint);
  }

  // --- Sounds ---

  /** A sound that stays in one place and gets louder as he comes nearer. */
  bed(name: Bed, volume: number, at: Point): void {
    const { player: { x, y }, audio } = this.world;
    const near = Math.max(0, 1 - Math.hypot(x - at.x, y - at.y) / EARSHOT);
    if (!near && !this.beds.has(name)) return;
    this.beds.add(name);
    audio.bed(name, volume * near);
    if (!near) this.beds.delete(name);
  }

  // --- Doing things ---

  play(act: Act): void {
    this.act?.stop();
    this.act = act;
  }

  /** Whether he is still where it is happening. */
  within({ x, y }: Point, reach: number): boolean {
    return Math.hypot(this.world.player.x - x, this.world.player.y - y) < reach;
  }

  /** The act is over. */
  end(): void {
    const { act } = this;
    this.act = null;
    act?.stop();
  }

  /** Friends have a lot to say, but not while he is lighting a rocket, nor on the last press of it. */
  private hush(quiet: boolean): void {
    const cast = castOf(this.world);
    if (cast) cast.hushed = quiet;
  }

  /** Notes that it has been done, with everything it was good for. Only now is anything out of the bag used up: whoever walks off keeps it. */
  finish(id: string, effects: Effects = {}, { respect = 0, says = '', ms = 4200 } = {}): void {
    if (this.did(id)) return;
    this.breath = BREATH;
    const { world, occasion: { key } } = this;
    const { needs } = this.moments.find(moment => moment.id === id) ?? {};
    const change = (state: SimState): SimState => finish(needs ? pack(state, needs, -1) : state, key, id, effects);
    if (respect) earn(world, state => kindness(change(state), `${key}:${id}`, respect), true);
    else world.apply(change);
    if (effects.cash) world.float(`${effects.cash > 0 ? '+' : '−'}₹${Math.abs(effects.cash)}`, effects.cash > 0 ? 'good' : 'bad');
    if (says) world.speak(says, ms);
  }

  /** Something to keep, on the shelf in the Calendar. */
  treasure(id: string): void {
    this.world.apply(state => keepsake(state, id));
  }

  friends(points: number): Effects['friends'] {
    return Object.fromEntries([...this.came].map(id => [id, points]));
  }

  update(dt: number): void {
    this.clock += dt;
    this.breath -= dt;
    this.hush(this.busy || this.breath > 0);
    if (!this.busy) this.seen = { hour: this.hour, wet: this.wet };
    this.hands.update(dt);
    this.act?.update(dt);
    for (const guest of this.guests) this.perform(guest, dt);
  }

  destroy(): void {
    this.end();
    this.hands.drop();
    this.dismiss();
    this.hush(false);
    for (const name of this.beds) this.world.audio.bed(name, 0);
    for (const id of this.lines.keys()) this.world.track(id, null);
    for (const spot of this.spots) this.world.removeSpot(spot);
    for (const body of this.bodies) this.world.removeWall(body);
    for (const image of this.images) image.destroy();
    for (const { figure } of this.guests) figure.body.clearTint();
    this.wardrobe.give(this.guests.map(({ figure }) => figure));
  }
}
