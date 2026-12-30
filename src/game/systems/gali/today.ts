import type Phaser from 'phaser';
import { bikes, type BikeId } from '../../art/gali/bikes.ts';
import { passers, people } from '../../art/gali/neighbours.ts';
import { place, placeRect } from '../../art/gali/plan.ts';
import { keep, respectBy, settle, TIERS, type MorningId } from '../../life/lane.ts';
import type { Effects } from '../../life/effects.ts';
import { DEPTH_CEILING } from '../depth.ts';
import { othersBusy } from '../missions/busy.ts';
import type { Point, Spot, World } from '../world.ts';
import { Actor, LANE_ATLAS, type Facing } from './actor.ts';
import { earn } from './earn.ts';
import type { Hands } from './hands.ts';
import type { Outcome, Work } from './handwork.ts';
import { SCENES, type Choice, type Morning, type Prop } from './mornings/index.ts';
import type { Parked } from './parked.ts';
import type { Residents } from './residents.ts';

const HAIL = 78;
const POINTS = 4;
const FLICKER = 0.42;
const PACE = 46;
/** Frames 0 to 11 are three steps in each of four directions. */
const FACING: readonly Facing[] = ['down', 'up', 'left', 'right'];

interface Piece { prop: Prop; image: Phaser.GameObjects.Image; actor?: Actor; name: string; clock: number }
type Ending = { say: string; who?: string; points: number; effects?: Effects };

const isPerson = (name: string): boolean => name in people || name in passers;
const poseOf = (frame: string): { pose: number | null; facing: Facing } => {
  const n = Number(frame.split(':')[1]);
  return n < 12 ? { pose: null, facing: FACING[Math.floor(n / 3)] } : { pose: n, facing: 'down' };
};

/** What is in his way this morning, for as long as it is. */
export class Today {
  private id: MorningId | null = null;
  private morning: Morning | null = null;
  private pieces: Piece[] = [];
  private walls: Phaser.Physics.Arcade.StaticBody[] = [];
  private solids: Phaser.Physics.Arcade.StaticBody[] = [];
  private readonly spots: Spot[];
  private hailed = false;
  private fetched = false;
  private lowered = false;
  private open = false;
  private wheels: boolean | null = null;

  constructor(private readonly world: World, private readonly hands: Hands, private readonly parked: Parked, private readonly residents: Residents) {
    this.spots = [
      world.addSpot({ id: 'gali-today', riding: true, radius: 0, at: { x: 0, y: 0 }, prompt: () => this.prompt(), use: () => this.use() }),
      world.addSpot({ id: 'gali-errand', riding: true, radius: 22, at: { x: 0, y: 0 }, prompt: () => this.errand()?.prompt ?? null, use: () => this.errand()?.use() }),
    ];
    residents.pressing = at => this.prompt() !== null && Math.hypot(at.x - this.spots[0].at.x, at.y - this.spots[0].at.y) < this.spots[0].radius;
  }

  /** Whether today is made of this, so that it is not also somewhere else. */
  uses(name: string): boolean {
    return this.pieces.some(piece => piece.name === name);
  }

  get images(): Phaser.GameObjects.Image[] { return this.pieces.flatMap(({ actor }) => actor ? [actor.image] : []); }

  // --- Setting it up ---

  deal(): void {
    this.clear();
    const { morning, state } = this.world.state.life.gali.today;
    if (!morning || state === 'done') return;
    this.id = morning as MorningId;
    this.morning = SCENES[this.id];
    this.open = state === 'open';
    [this.hailed, this.fetched, this.lowered] = [false, false, false];
    const { at, props, radius = 24, solid = [], wheels = [], clears } = this.morning;
    Object.assign(this.spots[0], { at: place(at), radius: this.open ? radius : 0 });
    this.pieces = props.flatMap(prop => this.build(prop));
    if (!this.open) return;
    if (clears) this.parked.clear(clears);
    this.solids = solid.map(rect => this.world.addWall(placeRect(rect)));
    this.walls = wheels.map(rect => this.world.addWall(placeRect(rect)));
    this.wheels = null;
  }

  private build(prop: Prop): Piece[] {
    const name = prop.frame.split(':')[0];
    // Already dealt with: only what was put somewhere is still to be seen.
    if (!this.open && (!prop.then || isPerson(name) || prop.layer === 'over')) return [];
    const at = this.open ? prop : prop.then!;
    const piece = isPerson(name) ? this.person(prop, name) : { prop, name, clock: 0, image: this.thing(prop, name, at) };
    if (prop.runs) this.send(piece);
    return [piece];
  }

  private person(prop: Prop, name: string): Piece {
    const { pose, facing } = poseOf(prop.frame);
    if (this.residents.borrow(name, prop, pose, facing)) return { prop, name, clock: 0, image: this.residents.find(name)!.image };
    const actor = new Actor(this.world, name, prop, { facing, pose });
    return { prop, name, clock: 0, image: actor.image, actor };
  }

  private thing(prop: Prop, name: string, at: Point): Phaser.GameObjects.Image {
    const { x, y } = place(at);
    const image = this.world.scene.add.image(x, y, LANE_ATLAS, prop.frame).setFlipX(prop.flip ?? false).setOrigin(0.5, name in bikes ? bikes[name as BikeId].originY : 1);
    if (prop.layer === 'ground') return image.setDepth(2).setOrigin(0.5, 1);
    if (prop.layer === 'over') return image.setDepth(DEPTH_CEILING);
    this.world.shadow(image, true);
    return image.setDepth(y + (name in bikes ? 3 : 0));
  }

  /** Things that go to and fro all morning. */
  private send(piece: Piece): void {
    const { runs, x, y } = piece.prop;
    if (!runs || piece.actor) return this.runAgain(piece);
    const [from, to] = [place({ x, y }), place(runs.to)];
    this.world.scene.tweens.add({ targets: piece.image.setPosition(from.x, from.y), x: to.x, y: to.y, duration: runs.seconds * 1000, yoyo: !runs.again, repeat: -1, repeatDelay: 700 });
  }

  private runAgain(piece: Piece): void {
    const { actor, prop: { runs, x, y } } = piece;
    if (!actor || !runs) return;
    const pace = Math.hypot(runs.to.x - x, runs.to.y - y) / runs.seconds;
    actor.put({ x, y }).go(runs.to, pace, () => this.runAgain(piece));
  }

  // --- Meeting it ---

  private get anyName(): string { return this.morning?.who ?? ''; }

  private shout(words: string, at: Point = this.morning!.at, who = this.anyName): void {
    if (!words) return;
    const { x, y } = this.mouth(who) ?? place(at);
    this.residents.quieten(6);
    this.world.shout(words, { x, y: y - 25 }, who, 2000 + words.length * 38);
  }

  /** Whoever is called that, if they are out here, and otherwise the first person who came with it. */
  private mouth(who: string): Point | null {
    const known = this.residents.find(who.toLowerCase().replace(' ', ''));
    const { at } = this.morning!;
    if (known?.visible && Math.hypot(known.here.x - at.x, known.here.y - at.y) < HAIL + 20) return known.at;
    return this.pieces.find(({ name }) => isPerson(name))?.image ?? null;
  }

  private hail(): void {
    const { morning, world } = this;
    if (!morning || this.hailed || !world.free || othersBusy(world, 'gali')) return;
    const at = place(morning.at);
    if (Math.hypot(world.player.x - at.x, world.player.y - at.y) > (this.id === 'nothing' ? 30 : HAIL)) return;
    this.hailed = true;
    if (this.id === 'nothing') {
      world.speak('Nothing in the way. Not one thing. I do not trust it.', 3400);
      return world.apply(state => settle(state, 0));
    }
    this.shout(this.open ? morning.hello : morning.eased ?? '');
    if (!this.open) world.apply(state => settle(state, 0));
  }

  private prompt(): string | null {
    if (!this.open || !this.morning || this.hands.busy || this.lowered) return null;
    return this.morning.prompt || null;
  }

  private use(): void {
    const { morning } = this;
    if (!morning) return;
    this.hailed = true;
    if (morning.fetch && !this.fetched) return this.shout(morning.fetch.first);
    const choices = morning.ask?.(this.world.state.day);
    const friends = this.world.state.life.gali.respect >= TIERS[3].at;
    if (!choices && !friends) return this.attempt(morning.work!, () => ({ say: morning.clean, points: morning.points ?? POINTS, effects: morning.effects }));
    const options: readonly Choice[] = choices?.choices ?? [{ id: 'do', label: morning.prompt, icon: 'walk', work: morning.work, reply: '' }];
    const call: readonly Choice[] = friends ? [{ id: 'call', label: 'Call the neighbours', icon: 'argue', reply: 'He called! Who called? Number 11 called! Everybody, one hand each!', points: 1 }] : [];
    const all = [...options, ...call];
    this.world.menu({ title: choices?.title ?? morning.hello, options: all.map(({ id, label, icon }) => ({ id, label, icon })) }, id => this.choose(all.find(each => each.id === id)!));
  }

  private choose({ id, no, reply, who, work, points, effects }: Choice): void {
    const { morning } = this;
    if (!morning) return;
    if (no) return this.shout(reply, morning.at, who);
    if (id === 'do') return this.attempt(work!, () => ({ say: morning.clean, points: morning.points ?? POINTS, effects: morning.effects }));
    const ending = { say: reply, who, points: points ?? POINTS, effects: effects ?? morning.effects };
    if (work) return this.attempt(work, () => ending);
    this.finish(ending);
  }

  private attempt(work: Work, reward: () => Ending): void {
    const morning = this.morning!;
    const { player } = this.world;
    const ends = morning.across?.map(place);
    const near = (p: Point): number => Math.hypot(p.x - player.x, p.y - player.y);
    const [from, to] = ends ? (near(ends[0]) <= near(ends[1]) ? ends : [...ends].reverse()) : [];
    this.hands.start({
      work, from, to, along: () => this.follow(),
      done: how => {
        if (to) this.world.rideTo(to.x, to.y);
        this.finish(this.ending(how, reward()));
        if (how === 'spoilt') this.goWrong(morning);
      },
    });
  }

  private ending(how: Outcome, { say, points, effects }: Ending): Ending {
    const { done, spoilt, cost } = this.morning!;
    if (how === 'clean') return { say, points, effects };
    if (how === 'done') return { say: done || say, points: Math.max(1, points - 1), effects };
    return { say: spoilt || done || say, points: 1, effects: cost };
  }

  private goWrong({ mishap }: Morning): void {
    this.world.audio.cue('groan', { volume: 0.1 });
    if (mishap === 'tyre') this.world.apply(state => keep(state, 'tyre'));
    if (mishap === 'topple') this.world.scene.time.delayedCall(500, () => this.parked.toppleRow());
  }

  private follow(): void {
    const { player } = this.world;
    for (const { prop, image } of this.pieces) {
      if (!prop.follows) continue;
      const [x, y] = [player.x + prop.follows.x, player.y + prop.follows.y];
      image.setPosition(x, y).setDepth(y).setFrame(prop.frame.replace(/:\d$/, ':' + Math.floor(Math.abs(x) / 5) % 4));
    }
  }

  // --- And past it ---

  private finish({ say, who, points, effects }: Ending): void {
    this.open = false;
    this.shout(say, this.morning!.at, who);
    this.world.audio.cue('quest', { volume: 0.08 });
    earn(this.world, state => settle(state, points, effects));
    this.letWheelsBy();
    if (!this.morning!.stays) this.openUp();
    for (const piece of this.pieces) this.dismiss(piece);
  }

  private letWheelsBy(): void {
    for (const wall of this.walls) this.world.removeWall(wall);
    this.walls = [];
  }

  private openUp(): void {
    for (const wall of this.solids) this.world.removeWall(wall);
    this.solids = [];
  }

  /** People go home, things are put against the wall, and the rest waits until he has turned the corner. */
  private dismiss({ prop: { then, frame }, image, actor, name }: Piece): void {
    this.world.scene.tweens.killTweensOf(image);
    if (actor) return void actor.stand(null).go(then ?? { x: actor.here.x + 6, y: actor.here.y }, PACE);
    if (isPerson(name)) return this.residents.giveBack(name);
    if (!then) return;
    const { x, y } = place(then);
    image.setFrame(frame);
    this.world.scene.tweens.add({ targets: image, x, y, duration: 900, ease: 'Quad.out', onUpdate: () => image.depth < DEPTH_CEILING && image.setDepth(image.y) });
  }

  /** The second half of an errand: the thing that has to be fetched, or the pole nobody comes back for. */
  private errand(): { prompt: string; use: () => void } | null {
    const { morning } = this;
    if (!morning || this.hands.busy) return null;
    const { fetch, after } = morning;
    if (fetch && this.open && this.hailed && !this.fetched) return { prompt: fetch.prompt, use: () => this.fetch(fetch) };
    if (after && !this.open && !this.lowered && this.world.state.life.gali.today.state === 'done') return { prompt: after.prompt, use: () => this.lower(after) };
    return null;
  }

  private fetch({ say, who, at }: NonNullable<Morning['fetch']>): void {
    this.fetched = true;
    this.world.audio.cue('clank', { volume: 0.06, rate: 1.5 });
    this.shout(say, at, who);
  }

  private lower({ work, say, points, at }: NonNullable<Morning['after']>): void {
    this.hands.start({ work, done: () => {
      this.lowered = true;
      this.shout(say, at);
      earn(this.world, state => respectBy(state, points));
    } });
  }

  update(dt: number): void {
    if (!this.morning) return;
    const { state, player } = this.world;
    const wheels = state.riding || state.pushing;
    if (wheels !== this.wheels) for (const wall of this.walls) wall.enable = wheels;
    this.wheels = wheels;
    this.late();
    this.placeErrand(player);
    for (const piece of this.pieces) this.animate(piece, dt);
    this.hail();
    if (!this.open && this.hailed) this.sweep();
  }

  private placeErrand({ x, y }: Point): void {
    const { fetch, after } = this.morning!;
    const at = this.open ? fetch?.at : after?.at;
    if (at) Object.assign(this.spots[1], { at: place(at) });
    else Object.assign(this.spots[1], { at: { x: x + 999, y } });
  }

  private animate(piece: Piece, dt: number): void {
    piece.actor?.update(dt);
    const { also, frame } = piece.prop;
    if (!also || piece.prop.follows) return;
    piece.clock += dt;
    piece.image.setFrame(piece.clock % (FLICKER * 2) < FLICKER ? frame : also);
  }

  /** Whatever is out of sight and finished with is gone. */
  private sweep(): void {
    const { morning } = this;
    const view = this.world.scene.cameras.main.worldView;
    if (this.morning?.after && !this.lowered) return;
    const seen = this.pieces.some(({ image }) => image.visible && image.x > view.x - 24 && image.x < view.right + 24 && image.y > view.y && image.y < view.bottom + 40);
    if (!seen || !morning) this.clear();
  }

  /** By late morning somebody whose shop it was in front of has dealt with it. */
  private late(): void {
    if (!this.open || this.hands.busy || this.world.state.life.gali.today.state === 'open') return;
    [this.open, this.hailed, this.lowered] = [false, true, true];
    this.letWheelsBy();
    this.openUp();
  }

  clear(): void {
    for (const { image, actor, name } of this.pieces) {
      this.world.scene.tweens.killTweensOf(image);
      if (actor) actor.destroy();
      else if (isPerson(name)) this.residents.giveBack(name);
      else image.destroy();
    }
    this.letWheelsBy();
    this.openUp();
    if (this.morning?.clears) this.parked.clear(null);
    [this.pieces, this.morning, this.id, this.open] = [[], null, null, false];
    this.spots[0].radius = 0;
  }

  destroy(): void {
    this.clear();
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}
