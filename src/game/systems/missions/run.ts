import type Phaser from 'phaser';
import type { Neighbour } from '../../art/friends.ts';
import { encounterProps, PROPS_ATLAS } from '../../art/encounters.ts';
import { MISSION_PROPS, missionProps } from '../../art/missions.ts';
import { vehicles } from '../../art/vehicles.ts';
import { headingFrame } from '../../art/voxel.ts';
import type { Tone } from '../../bridge.ts';
import { dusk } from '../../city/hours.ts';
import type { Rect } from '../../map.ts';
import { CALLERS, choiceIn, finish, leeway, missionsOf, planOf, remember, toBeat, type MissionId, type Result } from '../../life/missions.ts';
import { applyEffects, type Effects } from '../../life/effects.ts';
import { advanceMinutes } from '../../simulation.ts';
import { registerTurntable } from '../../textures.ts';
import type { MenuOption } from '../../types.ts';
import { DEPTH_AIR, DEPTH_CEILING, DEPTH_GLOW } from '../depth.ts';
import { Actor, type Act, type Look } from '../encounters/actor.ts';
import type { Hands, Job } from '../gali/hands.ts';
import { wanted } from '../gali/wanted.ts';
import { readingTime } from '../gig/lines.ts';
import { perform, pass, type Line } from '../office/script.ts';
import { castOf } from '../social/cast.ts';
import type { Point, Spot, World } from '../world.ts';
import { giveBack, lend } from './elsewhere.ts';
import { SCRIPTS } from './scenes.ts';

type Image = Phaser.GameObjects.Image;
type Told<T> = T | ((run: Run) => T);

/** One part of a mission: what he has to do, where, and what sets it going. It can be begun again after a reload. */
export interface Beat {
  goal: Told<string>;
  detail?: Told<string>;
  at?: Told<Point>;
  begin(run: Run): void;
}

export interface Script {
  icon: string;
  /** What stands there from the first beat to the last. */
  dress?(run: Run): void;
  beats: readonly Beat[];
}

export interface Prop { frame?: number; flat?: boolean; over?: boolean; solid?: boolean; depth?: number }
/** Something said in a scene: who, by their name on the stage, and the words. `me` thinks aloud. */
export type Words = readonly [who: string, words: string];
export interface Choice extends MenuOption { run: () => void }

const TRACKED = 'mission';
const WITHIN_EARSHOT = 130;
/** Seconds of up or down that count as walking off. */
const BACK = 0.3;
const NOWHERE: Point = { x: -600, y: -600 };
export const away = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const told = <T>(what: Told<T>, run: Run): T => typeof what === 'function' ? (what as (run: Run) => T)(run) : what;

/** One mission being played: its people, its things, and the beat he is in. */
export class Run {
  readonly people: Record<string, Actor> = {};
  readonly things: Record<string, Image> = {};
  readonly script: Script;
  gone = false;
  /** Something is being said or done, so nobody else should start anything. */
  talking = false;
  private settled = false;
  private jobs: Array<(dt: number) => boolean | void> = [];
  /** Goes up with every beat that begins, the same one over again included, and leaves the work of the last one behind. */
  private turn = 0;
  /** Puts away what a scene has set up while it holds him. */
  private leaving: (() => void) | null = null;
  /** How long he has been walking off. Null until he has let go of the keys he came with. */
  private off: number | null = null;
  private spots: Spot[] = [];
  private readonly walls: Phaser.Physics.Arcade.StaticBody[] = [];
  private readonly lights: Array<{ image: Image; strength: number }> = [];
  /** Bars, cones and lines on the ground, wiped before every frame and gone with the beat. */
  private ink: Phaser.GameObjects.Graphics | null = null;
  readonly keys: Record<'e' | 'a' | 'd' | 'left' | 'right', Phaser.Input.Keyboard.Key>;
  private readonly voices: Record<string, { at: Point; name: string }> = {};
  private readonly lent: Neighbour[] = [];
  private readonly missed: string[] = [];
  /** What he has in his hands. He puts it down at the end of every beat. */
  readonly carried = new Set<string>();
  private shown = '';

  constructor(readonly world: World, readonly hands: Hands, readonly id: MissionId, private readonly over: (run: Run, result: Result, pay: number) => void) {
    this.script = SCRIPTS[id];
    this.keys = world.scene.input.keyboard!.addKeys({ e: 'E', a: 'A', d: 'D', left: 'LEFT', right: 'RIGHT' }, false) as typeof this.keys;
    this.script.dress?.(this);
    this.begin();
  }

  get index(): number { return missionsOf(this.world.state).active?.beat ?? 0; }
  get beat(): Beat { return this.script.beats[Math.min(this.index, this.script.beats.length - 1)]; }
  get target(): Point | undefined { return this.beat.at && told(this.beat.at, this); }
  /** How much longer than usual he gets, by how it has been going. */
  get leeway(): number { return leeway(this.world.state); }

  // --- One beat after another ---

  private begin(): void {
    this.turn++;
    this.shown = '';
    this.task();
    this.beat.begin(this);
  }

  next(to = this.index + 1): void {
    if (this.gone) return;
    this.clear();
    this.world.apply(state => toBeat(state, to));
    this.world.audio.cue('tick', { volume: 0.12 });
    this.begin();
  }

  /** Everything that belonged to the beat that is over. */
  private clear(): void {
    this.jobs = [];
    this.ink?.destroy();
    this.ink = null;
    for (const key of this.carried) this.remove(key);
    this.carried.clear();
    for (const spot of this.spots.splice(0)) this.world.removeSpot(spot);
  }

  recall = (key: string, otherwise = 0): number => missionsOf(this.world.state).active?.memo[key] ?? otherwise;

  note(key: string, value: number): void {
    if (this.recall(key, NaN) !== value) this.world.apply(state => remember(state, key, value));
  }

  /** The end of it. Whatever he chose is kept with it. */
  finish(result: Result, choice?: string): void {
    if (this.gone || this.settled) return;
    this.settled = true;
    this.clear();
    const settled = finish(this.world.state, result, choice);
    this.world.apply(() => settled.state);
    this.over(this, result, settled.pay);
  }

  /** The line in the corner, with whatever is being measured at the moment. */
  task(detail?: string, progress?: number, tone: Tone = 'gold'): void {
    const text = detail ?? (this.beat.detail && told(this.beat.detail, this));
    const share = progress === undefined ? undefined : Math.round(Math.max(0, Math.min(1, progress)) * 20) / 20;
    const line = [text, share, tone].join();
    if (line === this.shown) return;
    this.shown = line;
    this.world.track(TRACKED, { title: told(this.beat.goal, this), detail: text, progress: share, tone, icon: this.script.icon, target: this.target, order: 5 });
  }

  // --- People and things ---

  /** Brings somebody on, or finds them where they already are. */
  enter(key: string, look: Look, at: Point, name: string, act: Act = 'stand'): Actor {
    const there = this.people[key];
    if (there?.look === look) return there;
    there?.destroy();
    return this.people[key] = new Actor(this.world, look, at, name, act);
  }

  /** Somebody whom another part of the city has already drawn, so that only the words are missing. */
  voice(key: string, at: Point, name: string): void {
    this.voices[key] = { at, name };
  }

  /** A friend cannot be in two places. The one who walks about on his own keeps out of the way for as long as this lasts. */
  borrow(friend: Neighbour): void {
    const cast = castOf(this.world);
    const at = cast?.spotOf(friend);
    if (!cast || (at && away(at, this.world.player) < 300)) return;
    this.lent.push(friend);
    cast.send(friend, NOWHERE);
  }

  /** The same for whoever lives in the lane or in the village. */
  absent(...people: string[]): void {
    for (const who of people) lend(this.world, who);
    this.missed.push(...people);
  }

  private speaker = (who: string): { at: Point; name: string } | undefined => {
    const actor = this.people[who];
    return actor ? { at: actor, name: actor.name } : this.voices[who];
  };

  leave(key: string): void {
    this.people[key]?.destroy();
    delete this.people[key];
  }

  put(key: string, art: string, { x, y }: Point, { frame = 0, flat, over, solid, depth = flat ? 2.6 : over ? DEPTH_CEILING : y }: Prop = {}): Image {
    this.remove(key);
    const [atlas, piece] = art in missionProps ? [MISSION_PROPS, missionProps[art]] : [PROPS_ATLAS, encounterProps[art as keyof typeof encounterProps]];
    const { scene } = this.world;
    const image = this.things[key] = scene.add.image(Math.round(x), Math.round(y), atlas, `${art}:${frame}`).setOrigin(0.5, 1).setDepth(depth);
    if (solid) this.walls.push(this.world.addWall([Math.round(x - image.width / 2) + 3, Math.round(y) - 8, image.width - 6, 8]));
    if (piece.lit) this.light(key, scene.add.image(image.x, image.y, atlas, art + ':lit:0').setOrigin(0.5, 1).setDepth(DEPTH_GLOW), 1);
    return image;
  }

  /** Something on wheels, pointing along an angle. */
  vehicle(key: string, model: string, { x, y }: Point, angle: number): Image {
    this.remove(key);
    const texture = 'vehicle-' + model;
    registerTurntable(this.world.scene, texture, vehicles[texture]);
    return this.things[key] = this.world.scene.add.image(x, y, texture, headingFrame(angle, 32)).setDepth(y + 8);
  }

  remove(key: string): void {
    for (const one of [key, key + ':lit']) {
      this.things[one]?.destroy();
      delete this.things[one];
    }
  }

  frame(key: string, art: string, frame: number): void {
    this.things[key].setFrame(`${art}:${frame}`).setOrigin(0.5, 1);
  }

  glow(key: string, { x, y }: Point, scale: number, strength = 0.6, tint = 0xffc070): void {
    this.light(key, this.world.scene.add.image(x, y, 'glow').setScale(scale).setDepth(DEPTH_GLOW).setBlendMode('ADD').setTint(tint), strength);
  }

  private light(key: string, image: Image, strength: number): void {
    this.things[key + ':lit'] = image.setAlpha(dusk(this.world.state) * strength);
    this.lights.push({ image, strength });
  }

  relight(): void {
    const lamps = dusk(this.world.state);
    for (const { image, strength } of this.lights) if (image.active) image.setAlpha(lamps * strength);
  }

  wall(rect: Rect): void {
    this.walls.push(this.world.addWall(rect));
  }

  /** Something for E, until this beat is over. */
  spot(id: string, prompt: string | (() => string | null), at: Point, use: () => void, more: Partial<Spot> = {}): Spot {
    const spot = this.world.addSpot({
      id: 'mission-' + id, radius: 34, first: true, at, use, ...more,
      prompt: () => this.talking || this.hands.busy ? null : typeof prompt === 'string' ? prompt : prompt(),
    });
    this.spots.push(spot);
    return spot;
  }

  // --- Time ---

  /** Runs every frame until it returns true, or until the beat is over. */
  every(job: (dt: number) => boolean | void): void {
    this.jobs.push(job);
  }

  after(seconds: number, then: () => void): void {
    let left = seconds;
    this.every(dt => {
      if ((left -= dt) > 0) return false;
      then();
      return true;
    });
  }

  /** Once he is there. */
  arrive(at: Told<Point>, radius: number, then: () => void): void {
    this.every(() => {
      if (!this.world.free || away(this.world.player, told(at, this)) > radius) return false;
      then();
      return true;
    });
  }

  update(dt: number): void {
    const { state } = this.world;
    for (const actor of Object.values(this.people)) actor.update(dt);
    if (state.menu || state.incident || state.phase !== 'exploring') return;
    if (this.leaving && this.walksOff(dt)) return this.standDown(this.leaving);
    const { jobs, turn } = this;
    this.jobs = [];
    const left = jobs.filter(job => turn === this.turn && !this.gone && !this.settled && !job(dt));
    if (turn === this.turn && !this.settled) this.jobs = [...left, ...this.jobs];
  }

  private walksOff(dt: number): boolean {
    if (!wanted(this.world).y) this.off = 0;
    else if (this.off !== null) this.off += dt;
    return (this.off ?? 0) > BACK;
  }

  /** Nothing has been lost by it. It can be begun again from the start. */
  private standDown(tidy: () => void): void {
    this.hold(false);
    tidy();
    this.clear();
    this.begin();
  }

  // --- Talking ---

  say(who: string, words: string): void {
    const ms = readingTime(words);
    const by = this.speaker(who);
    if (!by) return this.world.speak(words, ms);
    this.world.shout(words, by.at, by.name, ms);
    this.people[who]?.speak(ms * 0.6);
  }

  /** They talk, he stands still, and E hurries them along. */
  talk(lines: readonly Words[], then: () => void = () => {}): void {
    this.talking = true;
    if (this.world.state.riding) this.world.dismount();
    perform(this.world, lines.map(([who, text]): Line => ({ text, by: this.speaker(who) })), () => {
      this.talking = false;
      if (!this.gone) then();
    });
  }

  /** A question with no wrong time to answer it: walking off leaves it where it is. */
  ask(who: string, title: string, choices: readonly Choice[], cancel: string | null = 'Think about it'): void {
    const by = this.speaker(who);
    this.world.menu({ title: by ? `“${title}”` : title, options: choices.map(({ run: _run, ...option }) => option) },
      id => choices.find(one => one.id === id)!.run(), { cancel, ...(by && { from: { at: by.at, speaker: by.name } }) });
  }

  /** A question now, and again whenever he comes back to it. */
  decide(prompt: string, at: Point, question: () => void): void {
    if (!this.spots.some(({ id }) => id === 'mission-decide')) this.spot('decide', prompt, at, question);
    // After a reload he may be on the other side of the city.
    if (away(at, this.world.player) < WITHIN_EARSHOT) question();
  }

  /** Work for his own two hands. Walking off costs nothing. */
  work(job: Job): void {
    if (this.world.state.riding) this.world.dismount();
    this.hands.start({ ...job, done: how => { if (!this.gone) job.done(how); } });
  }

  /** He stands still and his keys belong to the scene, until this is called again with false or he walks off, up or down. */
  hold(on: boolean, tidy = (): void => {}): void {
    [this.leaving, this.off] = [on ? tidy : null, null];
    if (on && this.world.state.riding) this.world.dismount();
    this.talking = on;
    this.world.occupy(on);
  }

  /** A clean sheet to draw on, over people and things or, with a depth, among them. */
  draw(depth = DEPTH_AIR + 4): Phaser.GameObjects.Graphics {
    this.ink ??= this.world.scene.add.graphics();
    return this.ink.clear().setDepth(depth);
  }

  /** Time goes by in the dark, and what it cost him. */
  spend(minutes: number, then: () => void, effects: Effects = {}): void {
    this.talking = true;
    pass(this.world, state => applyEffects(advanceMinutes(state, minutes), effects), () => {
      this.talking = false;
      if (!this.gone) then();
    });
  }

  chose = (id: MissionId): string | null => choiceIn(this.world.state, id);
  get caller(): string { return CALLERS[planOf(this.id).caller].name; }

  destroy(): void {
    this.gone = true;
    this.hands.drop();
    this.ink?.destroy();
    for (const friend of this.lent) castOf(this.world)?.release(friend);
    for (const who of this.missed) giveBack(this.world, who);
    if (this.talking) this.world.occupy(false);
    this.world.track(TRACKED, null);
    for (const actor of Object.values(this.people)) actor.destroy();
    for (const image of Object.values(this.things)) image.destroy();
    for (const spot of this.spots) this.world.removeSpot(spot);
    for (const wall of this.walls) this.world.removeWall(wall);
  }
}
