import type Phaser from 'phaser';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { bubble } from '../../art/landmarks/bubble.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import { stride } from '../../city/acts.ts';
import { pickParty } from '../../city/schedule.ts';
import { has } from '../../life/stall/gear.ts';
import { stallOf, wanted } from '../../life/stall/trade.ts';
import { directionOf, personFrame } from '../../walkers.ts';
import { Figure, Wardrobe } from '../crowd/figure.ts';
import { inPicture } from '../../view.ts';
import { between, pick } from '../crowd/street.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';
import { siteOf, type Site } from './sites.ts';

const WORDS = 'stall-words';
const SAYINGS = [
  'Same again.', 'Less sugar. No, more.', 'My boss thinks I am in a meeting.', 'This is the good one.', 'Hot. Hot. Hot.',
  'One more and then I go.', 'He pours like my uncle.', 'I only came for the bench.', 'Is it five already?', 'Put it on my tab.',
  'You should try the ginger.', 'The office machine is not chai.',
] as const;
const PACE = 34;
const FAR = 330;
const COMES_FROM = 190;
/** Cups an hour that keep one more person standing here. */
const EACH = 4.5;
const MOST = 7;
/** Sitting height of a bench, and the two places on it. */
const SEAT = { lift: 4, at: [-7, 7] } as const;

interface Place extends Point { seat: boolean; taken: boolean }

export function registerGuestWords(scene: Phaser.Scene): void {
  registerAtlas(scene, WORDS, Object.fromEntries(SAYINGS.map(words => [words, bubble(words)])), 512);
}

/** Somebody who comes along the footpath, drinks a glass, and goes on. */
class Guest {
  readonly place: Place;
  done = false;
  private readonly who: string;
  private readonly figure: Figure;
  private readonly cup: Phaser.GameObjects.Image;
  private x: number;
  private y: number;
  private readonly way: Point[];
  private left: number;
  private clock = Math.random() * 9;
  private readonly out: number;

  constructor(who: string, place: Place, site: Site, figure: Figure, cup: Phaser.GameObjects.Image, arrived: boolean) {
    [this.who, this.place, this.figure, this.cup] = [who, place, figure, cup];
    place.taken = true;
    this.out = site.at.x + pick(site.sides) * COMES_FROM;
    const lane = site.at.y + site.lane;
    [this.x, this.y] = arrived ? [place.x, place.y] : [site.at.x + pick(site.sides) * COMES_FROM, lane];
    this.way = arrived ? [] : [{ x: place.x, y: lane }, place];
    this.left = between(9, 26) * (arrived ? 0.2 + Math.random() * 0.8 : 1);
  }

  /** Free to say something. */
  get chatting(): boolean {
    return !this.way.length && this.left > 4 && !this.done;
  }

  get head(): Point {
    return { x: this.x, y: this.y - 25 };
  }

  update(dt: number, site: Site): void {
    this.clock += dt;
    if (this.way.length) this.walk(dt);
    else if (this.left > 0) this.drink(dt, site);
    else this.done = true;
  }

  private walk(dt: number): void {
    const [goal] = this.way;
    const [dx, dy] = [goal.x - this.x, goal.y - this.y];
    const far = Math.hypot(dx, dy);
    const step = Math.min(far, PACE * dt);
    if (far > 0) [this.x, this.y] = [this.x + dx / far * step, this.y + dy / far * step];
    if (far <= 1) this.way.shift();
    const alpha = Math.min(1, (COMES_FROM - Math.abs(this.x - this.place.x)) / 60);
    this.figure.show({ frame: `${this.who}:${stride(this.clock, personFrame(directionOf(dx, dy), 0), 4.8)}`, x: Math.round(this.x), y: Math.round(this.y), alpha: Math.max(0, alpha) });
    this.cup.setVisible(false);
  }

  private drink(dt: number, { at, lane }: Site): void {
    this.left -= dt;
    const { seat } = this.place;
    const sipping = Math.sin(this.clock * 0.9) > 0.72;
    const frame = seat ? POSE.sit : personFrame(this.y < at.y + 14 && this.left > 20 ? 'up' : Math.sin(this.clock * 0.31) > 0.2 ? 'left' : 'down', 0);
    const lift = seat ? SEAT.lift : 0;
    this.figure.show({ frame: `${this.who}:${frame}`, x: this.x, y: this.y, lift, depth: this.y, shade: seat ? 0 : 17 });
    this.cup.setPosition(this.x + 4, this.y - lift - (sipping ? 13 : seat ? 7 : 9)).setDepth(this.y + 0.02).setVisible(true);
    if (this.left > 0) return;
    this.cup.setVisible(false);
    this.way.push({ x: this.x, y: at.y + lane }, { x: this.out, y: at.y + lane });
    this.place.taken = false;
  }
}

/** The people around his stall. As many as the hour, the sky and his price would bring. */
export class Guests {
  private readonly world: World;
  private readonly wardrobe: Wardrobe;
  private readonly cups: Phaser.GameObjects.Image[] = [];
  private readonly words: Phaser.GameObjects.Image;
  private here: { guest: Guest; figures: Figure[]; cup: Phaser.GameObjects.Image }[] = [];
  private places: Place[] = [];
  private laidOut = '';
  private nextIn = 0;
  private saysIn = 5;
  private wordsLeft = 0;

  constructor(world: World) {
    this.world = world;
    this.wardrobe = new Wardrobe(world.scene);
    this.words = world.scene.add.image(0, 0, WORDS).setOrigin(0.5, 1).setDepth(DEPTH_GLOW + 1).setVisible(false);
  }

  get count(): number {
    return this.here.length;
  }

  update(dt: number, served: boolean): void {
    const { state } = this.world;
    const stall = stallOf(state);
    const site = siteOf(stall);
    if (!stall.owned || this.isFar(site.at)) return this.sendAway();
    this.layOut(site, stall.spot + has(stall, 'bench'));
    this.nextIn -= dt;
    if (this.nextIn <= 0) this.invite(site, served);
    for (const { guest } of this.here) guest.update(dt, site);
    this.tidy();
    this.chat(dt);
  }

  private isFar(at: Point): boolean {
    const { scene, player } = this.world;
    return Math.max(Math.abs(player.x - at.x), Math.abs(player.y - at.y)) > FAR && !inPicture(scene.cameras.main.worldView, at, 120);
  }

  private layOut(site: Site, key: string): void {
    if (key === this.laidOut) return;
    this.sendAway();
    this.laidOut = key;
    const { at, stands, benches } = site;
    const seats = key.endsWith('true') ? benches.flatMap(bench => SEAT.at.map(dx => ({ x: at.x + bench.x + dx, y: at.y + bench.y, seat: true, taken: false }))) : [];
    this.places = [...stands.map(({ x, y }) => ({ x: at.x + x, y: at.y + y, seat: false, taken: false })), ...seats];
  }

  private invite(site: Site, served: boolean): void {
    const { day, minuteOfDay } = this.world.state;
    const hour = Math.floor(minuteOfDay / 60);
    const first = !this.here.length;
    const wish = served ? Math.min(MOST, Math.max(1, Math.round(wanted(stallOf(this.world.state), day, hour) / EACH))) : 0;
    this.nextIn = between(1.5, 5);
    // Whoever comes round the corner finds the place already busy.
    for (let i = this.here.length; i < (first ? wish : Math.min(wish, this.here.length + 1)); i++) this.bring(site, hour, day, first);
  }

  private bring(site: Site, hour: number, day: number, arrived: boolean): void {
    const free = this.places.filter(({ taken }) => !taken);
    const party = pickParty(day, hour, Math.random());
    if (!free.length || !party) return;
    const figures = this.wardrobe.take(1);
    const cup = this.cups.pop() ?? this.world.scene.add.image(0, 0, 'stall-cup', 0).setOrigin(0.5, 1).setVisible(false);
    this.here.push({ guest: new Guest(party.who[0], pick(free), site, figures[0], cup, arrived), figures, cup });
  }

  private tidy(): void {
    for (const one of this.here.filter(({ guest }) => guest.done)) this.put(one);
    this.here = this.here.filter(({ guest }) => !guest.done);
  }

  private put({ guest, figures, cup }: (typeof this.here)[number]): void {
    guest.place.taken = false;
    this.wardrobe.give(figures);
    this.cups.push(cup.setVisible(false));
  }

  /** Overheard at the counter. */
  private chat(dt: number): void {
    this.wordsLeft -= dt;
    this.words.setVisible(this.wordsLeft > 0);
    this.saysIn -= dt;
    if (this.saysIn > 0) return;
    this.saysIn = between(7, 15);
    const speaker = pick(this.here.filter(({ guest }) => guest.chatting));
    if (!speaker) return;
    const { x, y } = speaker.guest.head;
    this.words.setFrame(pick(SAYINGS) + ':0').setOrigin(0.5, 1).setPosition(Math.round(x), Math.round(y));
    this.wordsLeft = 2.6;
  }

  private sendAway(): void {
    if (!this.here.length) return;
    this.here.forEach(one => this.put(one));
    this.here = [];
    this.words.setVisible(false);
  }
}
