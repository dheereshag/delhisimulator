import type Phaser from 'phaser';
import { encounterProps, PEOPLE_ATLAS, PROPS_ATLAS } from '../../art/encounters.ts';
import { dusk } from '../../city/hours.ts';
import { rupees } from '../../format.ts';
import type { Effects } from '../../life/effects.ts';
import { canChoose, end, labelOf, type EncounterId } from '../../life/encounters.ts';
import type { Sprite } from '../../art/pix.ts';
import { vehicles } from '../../art/vehicles.ts';
import { headingFrame } from '../../art/voxel.ts';
import type { Cue } from '../../audio.ts';
import type { Rect } from '../../map.ts';
import { registerSprite, registerTurntable } from '../../textures.ts';
import type { MenuOption } from '../../types.ts';
import { DEPTH_CEILING, DEPTH_GLOW } from '../depth.ts';
import type { Hands, Job } from '../gali/hands.ts';
import { readingTime } from '../gig/lines.ts';
import type { Point, Spot, World } from '../world.ts';
import { Actor } from './actor.ts';
import type { Finish, Line, Person, Scene, Thing } from './scene.ts';

type Image = Phaser.GameObjects.Image;

const REACH = 42;
/** Too fast to say good morning. */
const HURRY = 130;
/** From the footpath to the middle of the road. */
const LANE = 52;
/** A long wait passes behind a fade. */
const FADE_FROM = 8;
const TRACKED = 'encounter';

/** One scene in the street, with everybody in it. */
export class Stage {
  readonly world: World;
  readonly hands: Hands;
  readonly at: Point;
  readonly people: Record<string, Actor> = {};
  readonly things: Record<string, Image> = {};
  /** What has to be in sight for the scene to go on. */
  focus: Point;
  /** How it ended, once it has. */
  ended: string | null = null;
  private readonly id: EncounterId;
  private readonly scene: Scene;
  private readonly spots: Spot[] = [];
  private readonly lights: Array<{ image: Image; strength: number }> = [];
  private readonly walls: Phaser.Physics.Arcade.StaticBody[] = [];
  private jobs: Array<(dt: number) => boolean | void> = [];
  private lines: Line[] = [];
  private pause = 0;
  private after: (() => void) | null = null;
  /** What the thing he is doing will cost him once it is done. */
  private owed: Effects | undefined;
  /** In the middle of something, so E has nothing to offer. */
  busy = false;
  /** How far along the work of his hands is, for whatever goes along with it. */
  progress = 0;
  private gone = false;

  constructor(world: World, hands: Hands, id: EncounterId, scene: Scene, at: Point) {
    [this.world, this.hands, this.id, this.scene, this.at] = [world, hands, id, scene, at];
    for (const [key, thing] of Object.entries(scene.things ?? {})) this.put(key, thing);
    for (const [key, person] of Object.entries(scene.people)) this.enter(key, person);
    const [who, prompt] = scene.talk;
    this.focus = this.people[who] ?? this.things[who];
    this.offer({
      id: TRACKED, radius: REACH, at: this.people[who] ?? this.things[who], riding: true, speaker: this.speaker?.name,
      prompt: () => this.busy || this.ended || world.speed > HURRY ? null : prompt,
      use: () => this.use(),
    });
    scene.begin?.(this);
  }

  /** Whoever asks the question. Nobody, when Aman only sees for himself. */
  private get speaker(): Actor | undefined {
    return this.scene.seen ? undefined : this.people[this.scene.talk[0]];
  }

  /** Something for E that is gone when the scene is. */
  offer(spot: Spot): Spot {
    this.spots.push(this.world.addSpot({ ...spot, at: this.within(spot.at, spot.radius) }));
    return this.spots.at(-1)!;
  }

  withdraw(spot: Spot): void {
    this.world.removeSpot(spot);
  }

  /** What E is for counts as nearer than it is, so that nobody who happens to walk past gets the conversation. */
  private within(who: Point, reach: number): Point {
    const { player } = this.world;
    const near = (from: number, to: number, other: number): number => Math.hypot(to - from, other) < reach ? from + (to - from) * 0.35 : to;
    return {
      get x() { return near(player.x, who.x, who.y - player.y); },
      get y() { return near(player.y, who.y, who.x - player.x); },
    };
  }

  // --- Putting it on ---

  place({ x, y }: Point): Point {
    return { x: this.at.x + x, y: this.at.y + y };
  }

  enter(key: string, { look, name, act = 'stand', ...offset }: Person): Actor {
    this.people[key]?.destroy();
    return this.people[key] = new Actor(this.world, look, this.place(offset), name, act);
  }

  /** He is somewhere else now, and nobody saw him go. */
  leave(key: string): void {
    this.people[key].destroy();
    delete this.people[key];
  }

  put(key: string, { art, frame = 0, solid, flat, over, glow, ...offset }: Thing): Image {
    const { scene } = this.world;
    const { x, y } = this.place(offset);
    this.things[key]?.destroy();
    const depth = flat ? 2.5 : over ? DEPTH_CEILING : y;
    const image = this.things[key] = scene.add.image(x, y, PROPS_ATLAS, `${art}:${frame}`).setOrigin(0.5, 1).setDepth(depth);
    if (solid) this.block([Math.round(x - image.width / 2) + 3, y - 7, image.width - 6, 7]);
    if (encounterProps[art].lit) this.light(scene.add.image(x, y, PROPS_ATLAS, `${art}:lit:0`).setOrigin(0.5, 1).setDepth(DEPTH_GLOW), 1);
    if (glow) this.light(scene.add.image(x, y - image.height * 0.6, 'glow').setScale(glow).setDepth(DEPTH_GLOW).setBlendMode('ADD').setTint(0xffc070), 0.5);
    return image;
  }

  /** Something too large for the atlas, drawn when it is first needed. */
  large(key: string, sprite: Sprite, { x, y }: Point): Image {
    registerSprite(this.world.scene, 'encounter-' + key, sprite);
    return this.things[key] = this.world.scene.add.image(x, y, 'encounter-' + key).setOrigin(0.5, 1).setDepth(y);
  }

  /** Something on wheels that is standing, pointing along an angle. */
  vehicle(key: string, model: string, { x, y }: Point, angle: number): Image {
    const texture = 'vehicle-' + model;
    registerTurntable(this.world.scene, texture, vehicles[texture]);
    return this.things[key] = this.world.scene.add.image(x, y, texture, headingFrame(angle, 32)).setDepth(y + 8);
  }

  private light(image: Image, strength: number): void {
    this.lights.push({ image: image.setAlpha(dusk(this.world.state) * strength), strength });
  }

  private block(rect: Rect): void {
    this.walls.push(this.world.addWall(rect));
  }

  // --- Time ---

  /** Runs every frame until it returns true. */
  every(job: (dt: number) => boolean | void): void {
    this.jobs.push(job);
  }

  wait(seconds: number, then: () => void): void {
    let left = seconds;
    this.every(dt => {
      if ((left -= dt) > 0) return false;
      then();
      return true;
    });
  }

  /** A sound that goes on for as long as the scene does, and is louder nearby. */
  loop(cue: Cue, seconds: number, volume = 0.1): void {
    let left = 0;
    this.every(dt => {
      if ((left -= dt) > 0 || this.ended) return this.ended !== null;
      left = seconds;
      const { audio, player } = this.world;
      const near = 1 - Math.hypot(this.focus.x - player.x, this.focus.y - player.y) / 360;
      if (near > 0) audio.cue(cue, { volume: volume * near });
      return false;
    });
  }

  /** Takes whatever is driving over this ground off the road before anybody has seen it. */
  clearRoad(half: number): void {
    const { traffic } = this.world;
    for (const vehicle of traffic.vehicles.filter(({ x, y }) => Math.abs(x - this.at.x) < half && Math.abs(y - this.at.y) < 110)) traffic.remove(vehicle);
  }

  /** Keeps the near side of the road free for whoever has taken it over. What is in the picture already may drive on. */
  closeLane(half = 460): void {
    const { scene: { cameras }, traffic } = this.world;
    this.clearRoad(half / 2);
    this.every(() => {
      const { x: left, right } = cameras.main.worldView;
      for (const vehicle of traffic.vehicles.filter(({ x, y }) => Math.abs(x - this.at.x) < half && y > this.at.y - LANE && y < this.at.y && (x < left - 40 || x > right + 40))) traffic.remove(vehicle);
    });
  }

  /** Drivers brake for people and for nothing else, so a large thing on the road is a row of people nobody can see. */
  cordon(at: () => Point, from: number, to: number): void {
    const row = Array.from({ length: Math.ceil((to - from) / 26) + 1 }, (_, i) => {
      const image = this.world.scene.add.image(0, 0, PEOPLE_ATLAS, 'mother:0').setOrigin(0.5, 1).setAlpha(0);
      this.things['cordon' + i] = image;
      return { image, x: from + i * 26 };
    });
    this.every(() => {
      const { x, y } = at();
      for (const one of row) one.image.setPosition(x + one.x, y);
    });
  }

  update(dt: number): void {
    for (const actor of Object.values(this.people)) actor.update(dt);
    // A menu stops the clock, and so it stops everybody else.
    if (this.world.state.menu || this.world.state.incident) return;
    const { jobs } = this;
    this.jobs = [];
    this.jobs = [...jobs.filter(job => !job(dt)), ...this.jobs];
    this.recite(dt);
  }

  relight(): void {
    const lamps = dusk(this.world.state);
    for (const { image, strength } of this.lights) image.setAlpha(lamps * strength);
  }

  // --- Talking ---

  say(who: string, words: string): number {
    const { world, people } = this;
    const ms = readingTime(words);
    const actor = people[who];
    if (!actor) world.speak(words, ms);
    else {
      world.shout(words, actor, actor.name, ms);
      actor.speak(ms * 0.6);
    }
    return ms;
  }

  /** Calls him over, once nobody else is talking. */
  hail(): void {
    const [who, words] = this.scene.hail;
    this.every(() => {
      if (this.busy) return true;
      if (this.world.state.speech) return false;
      this.say(who, words);
      return true;
    });
  }

  /** Says these one after another, then goes on. */
  talk(lines: readonly Line[], then: () => void = () => {}): void {
    this.busy = true;
    this.lines = [...lines];
    this.pause = 0;
    this.after = then;
  }

  private recite(dt: number): void {
    if (!this.after || (this.pause -= dt) > 0) return;
    const line = this.lines.shift();
    if (line) {
      this.pause = this.say(line[0], line[1]) / 1000 + 0.15;
      return;
    }
    const then = this.after;
    this.after = null;
    then();
  }

  // --- Choosing ---

  /** What E does when it is not a question. */
  private use(): void {
    const { use, asks } = this.scene;
    if (use) return use(this);
    if (asks) this.ask(asks);
  }

  /** Offers every ending that has a label, or only these. */
  ask(question: string, only?: readonly string[]): void {
    const { world, speaker, scene: { endings } } = this;
    const { state } = world;
    const options: MenuOption[] = Object.entries(endings)
      .filter(([id, { label, when }]) => label && (!only || only.includes(id)) && (!when || when(state)))
      .map(([id, ending]) => ({ id, label: labelOf(ending), icon: ending.icon, disabled: !canChoose(state, ending) }));
    world.menu({ title: speaker ? `"${question}"` : question, options }, id => this.choose(id, endings[id]),
      { cancel: 'Walk on', ...(speaker && { from: { at: speaker, speaker: speaker.name } }) });
  }

  private choose(id: string, ending: Finish): void {
    this.busy = true;
    if (!ending.play) return this.end(id);
    this.owed = ending.cost;
    // Nobody can do anything useful from the saddle.
    if (this.world.state.riding) this.world.dismount();
    ending.play(this);
  }

  /** Work for his own two hands. Walking away from it leaves everything as it was, and `undo` puts back what he had moved. */
  work(job: Job, undo: () => void = () => {}): void {
    this.busy = true;
    this.hands.start({ ...job, along: (progress, effort) => {
      this.progress = progress;
      job.along?.(progress, effort);
    } });
    this.every(() => {
      if (this.hands.busy) return false;
      if (this.ended) return true;
      this.progress = 0;
      this.busy = false;
      this.owed = undefined;
      undo();
      return true;
    });
  }

  /** What he has to do now, in the corner of the screen. */
  task(title: string | null, detail = '', progress?: number, target?: Point): void {
    this.world.track(TRACKED, title === null ? null : { title, detail, progress, target, tone: 'gold', order: 0 });
  }

  /** That is how it went. Everybody stays until he has gone. `price` is for what nobody knew beforehand. */
  end(id: string, price?: Effects): void {
    if (this.ended) return;
    const { world, scene: { endings } } = this;
    const ending = { ...endings[id], cost: price ?? endings[id].cost ?? this.owed };
    this.ended = id;
    this.busy = true;
    this.task(null);
    const settle = (): void => {
      // He may have been carried off while the picture was dark.
      if (this.gone) return;
      ending.first?.(this);
      this.show(ending);
      this.talk(ending.says ?? [], () => ending.then?.(this));
    };
    const change: Parameters<World['apply']>[0] = state => end(state, this.id, id, ending);
    if ((ending.minutes ?? 0) >= FADE_FROM) world.pass(change, settle);
    else {
      world.apply(change);
      settle();
    }
  }

  private show({ cost = {}, brings = {} }: Finish): void {
    const { world } = this;
    const cash = (cost.cash ?? 0) + (brings.cash ?? 0);
    const groceries = (cost.groceries ?? 0) + (brings.groceries ?? 0);
    if (cash) world.audio.cue('coin');
    if (cash) world.float((cash > 0 ? '+' : '−') + rupees(Math.abs(cash)), cash > 0 ? 'good' : 'bad');
    else if (groceries) world.float(`${groceries > 0 ? '+' : '−'}${Math.abs(groceries)} groceries`, groceries > 0 ? 'good' : 'bad');
    else if (brings.hp) world.float(`${brings.hp > 0 ? '+' : '−'}${Math.abs(brings.hp)} HP`, brings.hp > 0 ? 'good' : 'bad');
    else if ((brings.fun ?? 0) >= 6) world.float('That was good', 'gold');
  }

  // --- Going home ---

  destroy(): void {
    const { world } = this;
    this.gone = true;
    if (this.busy && this.hands.busy) this.hands.drop();
    this.task(null);
    for (const spot of this.spots) world.removeSpot(spot);
    for (const body of this.walls) world.removeWall(body);
    for (const image of [...Object.values(this.things), ...this.lights.map(({ image: lamp }) => lamp)]) image.destroy();
    for (const actor of Object.values(this.people)) actor.destroy();
  }
}
