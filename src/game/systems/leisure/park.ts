import type Phaser from 'phaser';
import { little } from '../../art/treats/little.ts';
import { playtime } from '../../city/hours.ts';
import { tilt } from '../../city/motion.ts';
import { kicked, seesawed, swung, told } from '../../life/treats/leisure.ts';
import { doneToday, treatsOf } from '../../life/treats/state.ts';
import { PARTS, reaction, TALES } from '../../life/treats/tales.ts';
import { registerSprite } from '../../textures.ts';
import { dayRoll, raining } from '../../weather.ts';
import { Figure } from '../crowd/figure.ts';
import type { Hands } from '../gali/hands.ts';
import type { World } from '../world.ts';
import { BREATHER, Moment, onFoot, pick, quote, type Seat } from './kit.ts';
import { PARK } from './lines.ts';
import { LOST_BALLS, PARK_AT, PLANK, THROWER } from './spots.ts';

const EARSHOT = 150;
const CLOSE = 13;
/** Seconds between two reminders that the ball is still where it is. */
const REMINDS = 9;
/** Round his feet, where nothing he says hangs in front of them. */
const LISTENERS = [['girl', -27, 3], ['patkaBoy', 3, 17], ['schoolgirl', 28, 5]] as const;
const LINE = 3.2;
/** How far his feet are off the ground in the middle of a turn, and how much the plank adds or takes away. */
const [LEGS, PLANK_GOES] = [3, 5];

/** The children's park, where grown-ups may do everything if they ask first. */
export class Park {
  private readonly world: World;
  private readonly hands: Hands;
  private readonly moment: Moment;
  private readonly seat: Seat;
  private readonly ball: Phaser.GameObjects.Image;
  private readonly listeners: readonly Figure[];
  private flying = false;
  private called = 0;
  private clock = 0;
  private pause = 0;
  private telling = false;
  private aboard = false;

  constructor(world: World, hands: Hands, seat: Seat) {
    [this.world, this.hands, this.seat] = [world, hands, seat];
    this.moment = new Moment(world);
    registerSprite(world.scene, 'little-football', little.football);
    this.ball = world.scene.add.image(0, 0, 'little-football', 0).setOrigin(0.5, 1).setVisible(false);
    this.listeners = LISTENERS.map(() => new Figure(world.scene));
    const add = (id: string, at: { x: number; y: number }, radius: number, prompt: () => string | null, use: () => void, speaker = 'Pihu, seven'): void => {
      world.addSpot({ id: 'park-' + id, at, radius, speaker, use, prompt: () => onFoot(world.state) && !hands.busy && !this.moment.busy && !this.telling && this.pause <= 0 ? prompt() : null });
    };
    // Whoever has heard it before may say the next line early.
    world.scene.input.keyboard!.on('keydown-E', ({ repeat }: KeyboardEvent) => { if (this.telling && !repeat) this.moment.skip(); });
    add('swing', PARK_AT.swing, 17, () => this.children ? 'Ask for a turn on the swing' : 'Sit on the swing', () => this.swing());
    add('seesaw', PARK_AT.seesaw, 15, () => this.children ? 'Get on the seesaw' : null, () => this.seesaw());
    add('story', PARK_AT.story, 18, () => this.children ? 'Tell them a story' : null, () => this.ask());
  }

  private get children(): boolean {
    return playtime(this.world.state);
  }

  // --- The swing ---

  private swing(): void {
    const { world } = this;
    const { day, minuteOfDay } = world.state;
    if (raining(day, minuteOfDay)) return world.speak(PARK.wet, 3000);
    const title = this.children ? quote(pick(PARK.swing, doneToday(world.state, 'swing') + day)) : PARK.alone;
    const { jump } = treatsOf(world.state).park;
    world.menu({ title, options: [{ id: 'go', label: `Three jumps · 8 min${jump ? ` · best ${(jump / 100).toFixed(2)} m` : ''}`, icon: 'tr-swing' }] }, () => this.fly(), { cancel: 'I am too old. Probably' });
  }

  private fly(): void {
    const { world } = this;
    world.play('swing', {}, ({ finished, score }) => {
      if (!finished) return;
      let best = false;
      world.apply((state) => {
        const result = swung(state, score);
        best = result.best;
        return result.state;
      });
      if (!best) return world.speak(`${(score / 100).toFixed(2)} metres. My knees have filed a complaint.`, 3400);
      world.toast(`${(score / 100).toFixed(2)} metres off the swing`, { text: PARK.best, tone: 'gold', icon: 'tr-swing' });
    });
  }

  private seesaw(): void {
    const { world } = this;
    this.aboard = true;
    this.seat.sit(PLANK, 'bench');
    world.speak('', 1);
    this.hands.start({ work: { verb: 'catch', times: 5 }, done: () => {
      this.getOff();
      world.apply(seesawed);
      world.speak(pick(PARK.seesaw, world.state.day), 3600);
    } });
  }

  /** Up and down with the plank that everybody can see. */
  private rock(): void {
    if (!this.aboard) return;
    if (!this.hands.busy) return this.getOff();
    this.seat.lift(LEGS - (tilt(this.world.scene.time.now / 1000) - 1) * PLANK_GOES);
  }

  private getOff(): void {
    this.aboard = false;
    this.pause = BREATHER;
    if (!this.seat.taken) return;
    this.seat.rise();
    this.world.teleport(PARK_AT.seesaw.x, PARK_AT.seesaw.y);
  }

  // --- The ball ---

  /** Once a day it goes over the fence just as he walks by. */
  private lose(): void {
    const { state, player, free } = this.world;
    const missing = !this.flying && !this.ball.visible && this.children && doneToday(state, 'ball') < 1;
    if (!missing || !free || !onFoot(state) || Math.hypot(player.x - THROWER.x, player.y - THROWER.y) > EARSHOT) return;
    const at = LOST_BALLS[Math.floor(dayRoll(state.day, 431) * LOST_BALLS.length)];
    this.throwTo(THROWER, at, 34, () => this.call());
  }

  private call(): void {
    this.called = REMINDS;
    this.world.shout(pick(PARK.ball, this.world.state.day), { x: THROWER.x, y: THROWER.y - 24 }, 'Everybody', 2400);
  }

  /** It only needs a foot, and he has two. */
  private meet(dt: number): void {
    const { ball, world } = this;
    if (!ball.visible || this.flying) return;
    if (!this.children) return void ball.setVisible(false);
    const { player, state } = world;
    const [dx, dy] = [player.x - ball.x, player.y - ball.y];
    if (Math.hypot(dx, dy) < EARSHOT && world.free && !this.telling && (this.called -= dt) <= 0) this.call();
    if (Math.hypot(dx, dy) > CLOSE || !onFoot(state) || !world.free) return;
    world.audio.cue('bounce', { volume: 0.16 });
    this.throwTo(ball, THROWER, 46, () => {
      ball.setVisible(false);
      world.apply(kicked);
      world.speak(pick(PARK.kicked, treatsOf(world.state).park.balls), 3400);
      world.audio.cue('cheer', { volume: 0.06, rate: 1.3 });
    });
  }

  private throwTo(from: { x: number; y: number }, to: { x: number; y: number }, high: number, then: () => void): void {
    const { ball, world } = this;
    const start = { x: from.x, y: from.y };
    const flight = { t: 0 };
    this.flying = true;
    ball.setVisible(true);
    world.scene.tweens.add({
      targets: flight, t: 1, duration: 760,
      onUpdate: () => {
        const y = start.y + (to.y - start.y) * flight.t;
        ball.setPosition(start.x + (to.x - start.x) * flight.t, y - Math.sin(flight.t * Math.PI) * high).setDepth(y).setFrame(Math.floor(flight.t * 9) % 2);
      },
      onComplete: () => {
        this.flying = false;
        world.audio.cue('bounce', { volume: 0.08 });
        then();
      },
    });
  }

  // --- A story ---

  private ask(): void {
    const { world } = this;
    if (doneToday(world.state, 'story') > 1) return world.speak(quote(PARK.tired), 3200);
    this.telling = true;
    this.seat.sit(PARK_AT.story, 'front');
    this.part([], pick(PARK.story, world.state.day));
  }

  private part(chosen: readonly string[], words: string): void {
    const { ask, options } = PARTS[chosen.length];
    const title = chosen.length ? ask : `${words} ${ask}`;
    this.world.menu({ title: quote(title), options: options.map(({ id, label }) => ({ id, label, icon: 'tr-book' })) }, (id) => {
      const next = [...chosen, id];
      if (next.length < PARTS.length) this.part(next, '');
      else this.tell(next);
    }, { cancel: chosen.length ? null : 'I have forgotten all of them', onCancel: () => this.hush() });
  }

  /** He says all of it, one line after another, and they sit still for once. */
  private tell(chosen: readonly string[], line = 0): void {
    const { world } = this;
    if (line === PARTS.length) return this.applaud(chosen);
    const { options } = PARTS[line];
    world.speak(options.find(({ id }) => id === chosen[line])!.line, LINE * 1000);
    this.moment.start(LINE, () => this.tell(chosen, line + 1));
  }

  private hush(): void {
    this.telling = false;
    this.seat.rise();
  }

  private applaud(chosen: readonly string[]): void {
    const { world } = this;
    let fresh = false;
    world.apply((state) => {
      const result = told(state, chosen.join('-'));
      fresh = result.fresh;
      return result.state;
    });
    this.hush();
    this.pause = BREATHER;
    this.called = REMINDS;
    world.audio.cue('cheer', { volume: 0.07, rate: 1.3 });
    world.shout(fresh ? reaction(chosen) : pick(PARK.heard, world.state.day), { x: PARK_AT.story.x, y: PARK_AT.story.y - 34 }, 'Pihu, seven', 3600);
    const { stories } = treatsOf(world.state).park;
    if (fresh) world.toast(`Story ${stories.length} of ${TALES}`, { text: stories.length === TALES ? 'You have told them all of them. They are telling them to each other now.' : 'They will want another one tomorrow.', tone: stories.length === TALES ? 'gold' : undefined, icon: 'tr-book' });
  }

  private gather(): void {
    this.listeners.forEach((figure, i) => {
      if (!this.telling) return figure.hide();
      const [who, dx, dy] = LISTENERS[i];
      const leans = Math.floor(this.clock * 0.8 + i * 1.7) % 4 === 0;
      figure.show({ frame: `${who}:${leans ? 13 : 12}`, x: PARK_AT.story.x + dx, y: PARK_AT.story.y + dy, shade: 13 });
    });
  }

  update(dt: number): void {
    const { world } = this;
    this.clock += dt;
    this.pause -= dt;
    this.moment.update(dt);
    // Whatever ended it, the children do not wait for a story that nobody is telling.
    if (this.telling && world.free) this.hush();
    this.rock();
    this.lose();
    this.meet(dt);
    this.gather();
  }
}
