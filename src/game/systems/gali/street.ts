import type Phaser from 'phaser';
import { DOORS, ROAD_END, place, type DoorId } from '../../art/gali/plan.ts';
import { passers } from '../../art/gali/neighbours.ts';
import { powerCut, wetness } from '../../weather.ts';
import type { Point, World } from '../world.ts';
import { Actor, LANE_ATLAS } from './actor.ts';
import type { Hands } from './hands.ts';
import type { Residents } from './residents.ts';
import type { Today } from './today.ts';

type PasserId = keyof typeof passers;
interface Tide { from: number; to: number; who: readonly PasserId[]; out: boolean; every: number }

/** Who comes and goes at which hour, and which way. */
const TIDES: readonly Tide[] = [
  { from: 425, to: 495, who: ['schoolboy', 'schoolgirl', 'schoolboy'], out: true, every: 5 },
  { from: 480, to: 600, who: ['clerk', 'student', 'salwar', 'clerk'], out: true, every: 9 },
  { from: 600, to: 1020, who: ['salwar', 'student'], out: true, every: 24 },
  { from: 810, to: 900, who: ['schoolgirl', 'schoolboy'], out: false, every: 7 },
  { from: 1050, to: 1260, who: ['clerk', 'salwar', 'student', 'clerk'], out: false, every: 10 },
];
const FROM_DOORS: readonly DoorId[] = ['tailor', 'ashok', 'alok', 'kanta', 'pinky', 'mill', 'hostel'];
const MOST = 4;
const [STROLL, HURRY] = [34, 62];

/** People with somewhere to be, and no names yet. */
class Passers {
  private readonly walking: Actor[] = [];
  private next = 1;
  private count = 0;

  constructor(private readonly world: World) {}

  get images(): Phaser.GameObjects.Image[] { return this.walking.map(({ image }) => image); }

  update(dt: number): void {
    for (const actor of [...this.walking]) actor.update(dt);
    if ((this.next -= dt) > 0) return;
    const { minuteOfDay, day } = this.world.state;
    const tide = TIDES.find(({ from, to }) => minuteOfDay >= from && minuteOfDay < to);
    this.next = (tide?.every ?? 15) * (0.7 + Math.random() * 0.6) * (wetness(day, minuteOfDay) > 0.3 ? 2 : 1);
    if (tide && this.walking.length < MOST) this.send(tide);
  }

  private send({ who, out }: Tide): void {
    const id = who[this.count++ % who.length];
    const door = DOORS[FROM_DOORS[Math.floor(Math.random() * FROM_DOORS.length)]];
    const [from, to] = out ? [door, ROAD_END] : [ROAD_END, door];
    const actor = new Actor(this.world, id, { x: from.x, y: from.y + 2 });
    this.walking.push(actor);
    actor.go(to, id.startsWith('school') && out ? HURRY : STROLL + Math.random() * 10, () => this.leave(actor));
  }

  private leave(actor: Actor): void {
    this.walking.splice(this.walking.indexOf(actor), 1);
    actor.destroy();
  }

  clear(): void {
    for (const actor of this.walking.splice(0)) actor.destroy();
  }
}

const BEDS: readonly Point[] = [{ x: 466, y: 184 }, { x: 306, y: 188 }, { x: 716, y: 184 }, { x: 860, y: 180 }];
const EXCUSES = [
  'He has considered it.', 'He moved one ear. That was the reply.', 'He was here before the scooter, and he will be here after it.', 'He is guarding something. It may be the sun.', 'You blinked first.',
];
const PATIENCE = 1.4;
const NEAR = 26;

/** He sleeps in the middle, because the middle is warm. */
class Dog {
  private readonly actor: Actor;
  private bed = 0;
  private asked = 0;
  private waited = 0;
  /** Feet go round him. Wheels do not. */
  private body: Phaser.Physics.Arcade.StaticBody | null = null;

  constructor(private readonly world: World, hands: Hands) {
    this.actor = new Actor(world, 'dog-cream', BEDS[0], { beast: true, pose: 3 });
    world.addSpot({ id: 'gali-dog', radius: 17, at: this.actor.image, riding: true, prompt: () => this.actor.walking || hands.busy ? null : 'Ask the dog to move', use: () => this.ask() });
  }

  get image(): Phaser.GameObjects.Image { return this.actor.image; }

  private ask(): void {
    this.world.audio.cue('bark', { volume: 0.05, rate: 0.8 });
    if (++this.asked < 3) return this.world.speak(EXCUSES[(this.world.state.day + this.asked) % EXCUSES.length], 2200);
    this.world.speak('He has got up. Not for you. He was going anyway.', 2600);
    this.move();
  }

  private solid(wheels: boolean, near: boolean): void {
    const { actor, world } = this;
    if (this.body && (!wheels || actor.walking)) {
      world.removeWall(this.body);
      this.body = null;
    } else if (!this.body && wheels && !actor.walking && !near) this.body = world.addWall([actor.at.x - 11, actor.at.y - 8, 22, 7]);
  }

  private move(): void {
    [this.asked, this.waited] = [0, 0];
    this.bed = (this.bed + 1) % BEDS.length;
    this.actor.go(BEDS[this.bed], 24, () => this.actor.stand(3));
  }

  /** Every morning somewhere else, and always in the way of something. */
  settle(): void {
    this.solid(false, false);
    this.bed = this.world.state.day % BEDS.length;
    this.actor.put(BEDS[this.bed]).stand(3);
  }

  update(dt: number): void {
    const { actor, world } = this;
    const { player, state, speed } = world;
    actor.update(dt);
    const wheels = state.riding || state.pushing;
    const near = Math.hypot(player.x - actor.at.x, player.y - actor.at.y) < NEAR;
    this.solid(wheels, near);
    if (actor.walking || !wheels) return;
    this.waited = near && speed < 60 ? this.waited + dt : 0;
    if (this.waited < PATIENCE) return;
    world.speak('He has got up. He would like it known that he was going to.', 2600);
    this.move();
  }
}

const CRUMBS: readonly Point[] = [{ x: 548, y: 202 }, { x: 556, y: 196 }, { x: 583, y: 204 }, { x: 564, y: 205 }, { x: 545, y: 190 }, { x: 590, y: 194 }];

/** On the square until somebody needs the square. */
class Pigeons {
  private readonly birds: Array<{ image: Phaser.GameObjects.Image; home: Point; away: number }>;
  private clock = 0;

  constructor(private readonly world: World) {
    this.birds = CRUMBS.map(crumb => {
      const home = place(crumb);
      return { home, away: 0, image: world.scene.add.image(home.x, home.y, LANE_ATLAS, 'pigeon:0').setOrigin(0.5, 1).setDepth(home.y) };
    });
  }

  update(dt: number, crowded: boolean): void {
    this.clock += dt;
    const { player, state } = this.world;
    const day = state.minuteOfDay > 380 && state.minuteOfDay < 1080 && !crowded;
    const scared = this.birds.some(({ home, away }) => !away && Math.hypot(player.x - home.x, player.y - home.y) < 26);
    if (scared) this.world.audio.cue('wings', { volume: 0.09 });
    for (const [i, bird] of this.birds.entries()) {
      if (scared) bird.away = Math.max(bird.away, 0.001);
      this.fly(bird, i, dt, day);
    }
  }

  private fly(bird: Pigeons['birds'][number], i: number, dt: number, day: boolean): void {
    const { image, home } = bird;
    if (bird.away) bird.away += dt;
    if (bird.away > 9 + i * 1.3 && day) bird.away = 0;
    const up = Math.min(1, bird.away * 1.3);
    image.setVisible(day || (up > 0 && up < 1)).setAlpha(1 - Math.max(0, up - 0.7) / 0.3);
    image.setPosition(home.x + up * (i % 2 ? 60 : -46) * (1 + i * 0.1), home.y - up * (70 + i * 9)).setDepth(home.y + up * 200);
    image.setFrame('pigeon:' + (up > 0 ? 2 + Math.floor(this.clock * 12 + i) % 2 : Number(Math.sin(this.clock * 2 + i * 1.9) > 0.5)));
  }
}

const YARD = { x: 58, y: 173 };
const [BOWLER, BATTER] = [{ x: 572, y: 188 }, { x: 552, y: 184 }];

/** Everything alive in the lane that has no name of its own, and Curly, who has. */
export class Street {
  private readonly passers: Passers;
  private readonly dog: Dog;
  private readonly pigeons: Pigeons;
  private readonly curly: Actor;
  private readonly cat: Phaser.GameObjects.Image;
  private readonly ball: Phaser.GameObjects.Image;
  private clock = 0;
  private moo = 12;

  constructor(private readonly world: World, private readonly residents: Residents, private readonly today: Today, hands: Hands) {
    this.passers = new Passers(world);
    this.dog = new Dog(world, hands);
    this.pigeons = new Pigeons(world);
    this.curly = new Actor(world, 'buffalo', YARD, { beast: true, facing: 'left', pose: 4 });
    const sill = place({ x: 366, y: 97 });
    this.cat = world.scene.add.image(sill.x, sill.y, LANE_ATLAS, 'cat:2').setOrigin(0.5, 1).setDepth(sill.y + 60);
    this.ball = world.scene.add.image(0, 0, LANE_ATLAS, 'ball:0').setVisible(false);
  }

  get images(): Phaser.GameObjects.Image[] { return [...this.passers.images, ...(this.curly.visible ? [this.curly.image] : []), this.dog.image]; }

  settle(jumped: boolean): void {
    const { minuteOfDay } = this.world.state;
    this.curly.show(!this.today.uses('buffalo') && (minuteOfDay < 600 || minuteOfDay >= 960));
    if (!jumped) return;
    this.dog.settle();
    this.passers.clear();
  }

  update(dt: number): void {
    this.clock += dt;
    this.passers.update(dt);
    this.dog.update(dt);
    this.pigeons.update(dt, ['cricket', 'cook', 'tent', 'drain'].includes(this.world.state.life.gali.today.morning ?? '') && this.world.state.life.gali.today.state === 'open');
    this.cat.setFrame('cat:' + (Math.sin(this.clock * 0.4) > 0.8 ? 3 : 2));
    this.chew(dt);
    this.play();
  }

  private chew(dt: number): void {
    const { curly, world: { player, audio } } = this;
    if (!curly.visible) return;
    curly.stand(Math.floor(this.clock * 1.6) % 2 ? 5 : 4);
    if ((this.moo -= dt) > 0 || Math.hypot(player.x - curly.at.x, player.y - curly.at.y) > 130) return;
    this.moo = 18 + Math.random() * 30;
    audio.cue('moo', { volume: 0.08, rate: 0.8 });
  }

  /** Pinky bowls, somebody misses, and it is never out. */
  private play(): void {
    const [pinky, sonu] = ['pinky', 'sonu'].map(who => this.residents.find(who)!);
    const { day, minuteOfDay } = this.world.state;
    const playing = pinky.visible && sonu.visible && !pinky.walking && !sonu.walking && !this.today.uses('pinky') && !powerCut(day, minuteOfDay);
    this.ball.setVisible(playing);
    if (!playing) return;
    const beat = this.clock % 2.6;
    const t = beat < 0.7 ? beat / 0.7 : beat < 1.5 ? 1 - (beat - 0.7) / 0.8 : 0;
    const [from, to] = [place(BOWLER), place(BATTER)];
    this.ball.setPosition(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 14).setDepth(from.y + 2);
  }
}
