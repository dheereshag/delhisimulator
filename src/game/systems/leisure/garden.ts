import type Phaser from 'phaser';
import { little } from '../../art/treats/little.ts';
import { rupees } from '../../format.ts';
import { breathe, breathOf, finished, firstBreath, theirs, together, type Breath } from '../../life/treats/breath.ts';
import { cannotNap, fedDucks, GRAIN, lapped, LAPS, laughed, laughing, listened, musicHours, NAP, napped, read } from '../../life/treats/leisure.ts';
import { doneToday, treatsOf } from '../../life/treats/state.ts';
import { BOOK, CHAPTERS } from '../../life/treats/story.ts';
import { registerSprite } from '../../textures.ts';
import { daylight } from '../../simulation.ts';
import { raining } from '../../weather.ts';
import { DEPTH_AIR } from '../depth.ts';
import { Figure } from '../crowd/figure.ts';
import { LANE_ATLAS } from '../gali/actor.ts';
import type { Hands } from '../gali/hands.ts';
import { wanted } from '../gali/wanted.ts';
import type { World } from '../world.ts';
import { BREATHER, curtain, Moment, onFoot, pick, quote, type Seat } from './kit.ts';
import { GARDEN } from './lines.ts';
import { GARDEN_AT, GATES, SINGERS } from './spots.ts';

const { club: CLUB, bench: BENCH, pond: POND } = GARDEN_AT;
const TOUCH = 20;
/** Further away than this he is not walking his round any more. */
const LOST = 230;
const TRACK = 'treats-lap';
const TIP = 20;
const LISTENS = 7;
const CIRCLE = 15;
/** Seconds of walking away before he has left the circle. */
const BACK = 0.3;
const [INK, PAPER, GOLD, BLUE] = [0x1d1719, 0xfff6e2, 0xf0c84a, 0x7fb0e0];

/** Pavilion Garden: laughing at seven, a round before work, a chapter on a bench, ducks, a nap, and songs in the evening. */
export class Garden {
  private readonly world: World;
  private readonly hands: Hands;
  private readonly moment: Moment;
  private readonly seat: Seat;
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly key: Phaser.Input.Keyboard.Key;
  private readonly cap: Phaser.GameObjects.Image;
  private readonly stone: Phaser.GameObjects.Image;
  private readonly band: readonly Figure[];
  private readonly notes: Phaser.GameObjects.Particles.ParticleEmitter;
  private breath: Breath | null = null;
  private ready = 0;
  /** Null until he has let go of the keys he came with. */
  private away: number | null = null;
  private pause = 0;
  private lap: { next: number; seconds: number } | null = null;
  private clock = 0;

  constructor(world: World, hands: Hands, seat: Seat) {
    [this.world, this.hands, this.seat] = [world, hands, seat];
    const { scene } = world;
    this.moment = new Moment(world);
    for (const key of ['crumb', 'ripple', 'note', 'stone']) registerSprite(scene, 'little-' + key, little[key]);
    this.ring = scene.add.graphics().setDepth(DEPTH_AIR + 5);
    this.key = scene.input.keyboard!.addKey('E', false);
    this.cap = scene.add.image(0, 0, LANE_ATLAS, 'key-e:0').setDepth(DEPTH_AIR + 6).setVisible(false);
    this.stone = scene.add.image(0, 0, 'little-stone').setOrigin(0.5, 1).setVisible(false);
    this.band = [new Figure(scene), new Figure(scene)];
    this.notes = scene.add.particles(SINGERS.x, SINGERS.y - 24, 'little-note', { speedX: { min: -9, max: 9 }, speedY: { min: -18, max: -10 }, lifespan: 2400, alpha: { start: 1, end: 0 }, frequency: 700, emitting: false }).setDepth(DEPTH_AIR + 1);
    this.spots();
  }

  private spots(): void {
    const { world } = this;
    const add = (id: string, at: { x: number; y: number }, radius: number, prompt: () => string | null, use: () => void, speaker?: string): void => {
      world.addSpot({ id: 'garden-' + id, at, radius, speaker, use, prompt: () => onFoot(world.state) && !this.hands.busy && !this.moment.busy && !this.breath && this.pause <= 0 ? prompt() : null });
    };
    add('laugh', CLUB, 26, () => laughing(world.state) ? 'Laugh with the club' : null, () => this.join(), 'Mr. Bhalla');
    add('walk', GATES[0], 17, () => this.lap ? null : 'Walk a round of the garden', () => this.setOff());
    add('bench', BENCH, 18, () => this.light ? 'Read a chapter' : null, () => this.sitAndRead());
    add('ducks', POND, 20, () => this.light ? `Feed the ducks · ${rupees(GRAIN)}` : null, () => this.feed());
    add('nap', GARDEN_AT.tree, 18, () => 'Lie down in the shade', () => this.nap());
    add('music', { x: SINGERS.x, y: SINGERS.y + 10 }, 24, () => musicHours(world.state) ? 'Listen to the song' : null, () => this.listen(), 'The singer');
  }

  private get light(): boolean {
    const { day, minuteOfDay } = this.world.state;
    return daylight(minuteOfDay) > 0.35 && !raining(day, minuteOfDay);
  }

  // --- The laughing club ---

  private join(): void {
    const { world } = this;
    world.speak(quote(doneToday(world.state, 'laugh') ? 'Again? Good. Twice is for heart patients and politicians.' : 'Hold E while we breathe in. Let go when we laugh. The joke is that there is no joke.'), 3600);
    world.occupy(true);
    world.player.setFrame(0);
    this.breath = firstBreath();
    this.ready = 3;
    this.away = null;
  }

  private breatheIn(dt: number): void {
    const { breath, world } = this;
    if (!breath) return;
    if (this.walksOff(dt)) return this.wander();
    if ((this.ready -= dt) > 0) return this.lungs(breath);
    const next = this.breath = breathe(breath, this.key.isDown, dt);
    if (next.phase !== breath.phase) this.turn(next, breath);
    world.player.setFrame(next.phase === 'out' && !this.key.isDown ? Math.floor(next.t * 8) % 2 : 0);
    if (finished(next)) return this.stop(next);
    this.lungs(next);
  }

  private walksOff(dt: number): boolean {
    const { x, y } = wanted(this.world);
    if (!x && !y) this.away = 0;
    else if (this.away !== null) this.away += dt;
    return (this.away ?? 0) > BACK;
  }

  private wander(): void {
    this.disperse();
    this.world.speak(GARDEN.wandered, 3000);
  }

  private disperse(): void {
    this.breath = null;
    this.pause = BREATHER;
    this.ring.clear();
    this.cap.setVisible(false);
    this.world.occupy(false);
  }

  /** Everybody lets go at once, or starts again. */
  private turn({ phase, round, marks }: Breath, { mine }: Breath): void {
    const { world } = this;
    if (phase === 'out') {
      world.shout('HA HA HA HA!', { x: CLUB.x, y: CLUB.y - 34 }, 'Everybody', 1500);
      world.audio.cue('cheer', { volume: 0.06, rate: 1.1 });
      if (mine > 0.8) world.scene.cameras.main.shake(200, 0.0015);
      return;
    }
    world.audio.cue('tick', { volume: 0.06 });
    const poor = marks[marks.length - 1] < 0.3;
    world.shout(poor ? pick(GARDEN.late, round) : pick(GARDEN.laugh, round), { x: CLUB.x - 24, y: CLUB.y - 26 }, 'Mr. Bhalla', 1200);
  }

  /** The ring is everybody's breath. What fills it is his. */
  private lungs(now: Breath): void {
    const { player } = this.world;
    const [x, y] = [Math.round(player.x), Math.round(player.y) + 30];
    const all = 4 + (CIRCLE - 4) * theirs(now);
    const his = 3 + (CIRCLE - 4) * now.mine;
    this.cap.setFrame('key-e:' + Number(now.phase === 'in')).setPosition(x, y - CIRCLE - 10).setAlpha(now.phase === 'in' ? 1 : 0.4).setVisible(true);
    this.ring.clear().fillStyle(INK, 0.75).fillCircle(x, y, CIRCLE + 3).fillStyle(BLUE).fillCircle(x, y, his).fillStyle(PAPER, 0.7).fillCircle(x - his * 0.3, y - his * 0.35, his * 0.22);
    this.ring.lineStyle(2, now.phase === 'in' ? GOLD : PAPER).strokeCircle(x, y, all);
    this.ring.fillStyle(INK).fillRect(x - 16, y + CIRCLE + 5, 32, 4).fillStyle(GOLD).fillRect(x - 15, y + CIRCLE + 6, Math.round(30 * Math.min(1, now.phase === 'in' ? now.t / breathOf(now) : 1)), 2);
  }

  private stop(now: Breath): void {
    const { world } = this;
    const score = together(now);
    this.disperse();
    world.apply(state => laughed(state, score));
    if (score > 0.35) world.float('+fun', 'good');
    world.speak(score > 0.35 ? pick(GARDEN.after, world.state.day) : GARDEN.tooFew, 4400);
  }

  // --- A round ---

  private setOff(): void {
    this.lap = { next: 1, seconds: 0 };
    this.world.audio.cue('tick', { volume: 0.08 });
    this.show();
  }

  private show(): void {
    const { lap } = this;
    this.stone.setVisible(!!lap);
    if (!lap) return this.world.track(TRACK, null);
    const at = GATES[lap.next % GATES.length];
    this.stone.setPosition(at.x, at.y).setDepth(at.y - 4);
    const { laps, best } = treatsOf(this.world.state).garden;
    this.world.track(TRACK, { title: `Round ${laps + 1} of the garden`, detail: best ? `Best ${best.toFixed(1)} seconds` : 'From stone to stone', progress: (lap.next - 1) / GATES.length, icon: 'tr-shade', target: at, order: 1 });
  }

  private walk(dt: number): void {
    const { lap, world } = this;
    if (!lap) return;
    if (world.free) lap.seconds += dt;
    const at = GATES[lap.next % GATES.length];
    const away = Math.hypot(world.player.x - at.x, world.player.y - at.y);
    this.stone.setY(at.y - Math.round(Math.abs(Math.sin(this.clock * 4)) * 3));
    if (away > LOST || !onFoot(world.state)) {
      this.lap = null;
      return this.show();
    }
    if (away > TOUCH) return;
    world.audio.cue('tick', { volume: 0.08, rate: 0.9 + lap.next * 0.06 });
    if (++lap.next > GATES.length) this.round(lap.seconds);
    this.show();
  }

  private round(seconds: number): void {
    const { world } = this;
    let best = false;
    world.apply((state) => {
      const result = lapped(state, seconds);
      best = result.best;
      return result.state;
    });
    this.lap = { next: 1, seconds: 0 };
    const today = doneToday(world.state, 'lap');
    world.float(`${seconds.toFixed(1)} s${best ? ', your best' : ''}`, best ? 'gold' : 'info');
    if (today === LAPS) world.speak('Three rounds. In the opinion of the bench that is ten thousand steps.', 3600);
  }

  // --- Quiet things ---

  private sitAndRead(): void {
    const { world } = this;
    const { chapter } = treatsOf(world.state).garden;
    if (chapter >= CHAPTERS.length) return world.speak(GARDEN.done, 3800);
    if (doneToday(world.state, 'read')) return world.speak(GARDEN.readAlready, 3600);
    const [title, first, second] = CHAPTERS[chapter];
    this.seat.sit(BENCH, 'bench');
    world.menu({ title: `${BOOK}, ${chapter + 1}. ${title}. ${first}`, options: [{ id: 'on', label: 'Turn the page', icon: 'tr-book' }] }, () => {
      world.menu({ title: second, options: [{ id: 'shut', label: 'Close the book · 20 min', icon: 'tr-book' }] }, () => {
        curtain(world, state => read(state, CHAPTERS.length), () => {
          this.seat.rise();
          world.speak(pick(GARDEN.read, chapter), 3400);
        });
      }, { cancel: null });
    }, { cancel: null });
  }

  private feed(): void {
    const { world } = this;
    if (world.state.balanceInr < GRAIN) return world.speak(GARDEN.poor, 3000);
    let thrown = 0;
    world.speak('', 1);
    this.hands.start({
      work: { verb: 'catch', times: 4 },
      along: (progress) => {
        while (progress * 4 >= thrown + 1) this.scatter(++thrown);
      },
      done: () => {
        this.pause = BREATHER;
        world.apply(fedDucks);
        world.speak(pick(GARDEN.ducks, treatsOf(world.state).garden.ducks), 3600);
      },
    });
  }

  /** A handful of grain, and the rings it makes. */
  private scatter(n: number): void {
    const { scene, player, audio } = this.world;
    audio.cue('splash', { volume: 0.05, rate: 1.4 });
    for (let i = 0; i < 6; i++) {
      const [x, y] = [POND.x - 26 + (n * 17 + i * 11) % 54, 1336 + (n * 7 + i * 5) % 18];
      const crumb = scene.add.image(player.x, player.y - 14, 'little-crumb').setDepth(POND.y + 20);
      scene.tweens.add({ targets: crumb, x, duration: 420 + i * 30 });
      scene.tweens.add({ targets: crumb, y, duration: 420 + i * 30, ease: 'Quad.easeIn', onComplete: () => this.ripple(crumb, x, y) });
    }
  }

  private ripple(crumb: Phaser.GameObjects.Image, x: number, y: number): void {
    crumb.setTexture('little-ripple', 0).setPosition(x, y).setDepth(y);
    const tick = { frame: 0 };
    this.world.scene.tweens.add({ targets: tick, frame: 3.9, duration: 700, onUpdate: () => crumb.setFrame(Math.floor(tick.frame)), onComplete: () => crumb.destroy() });
  }

  private nap(): void {
    const { world } = this;
    const no = cannotNap(world.state);
    if (no) return world.speak(GARDEN.awake[no], 3200);
    curtain(world, napped, () => {
      world.float(`${NAP} min`, 'info');
      world.speak(pick(GARDEN.nap, world.state.day), 4000);
    });
  }

  // --- The evening ---

  private listen(): void {
    const { world } = this;
    this.seat.sit(GARDEN_AT.listener, 'back');
    this.moment.start(LISTENS, () => this.hat());
    world.speak(pick(GARDEN.music, world.state.day), LISTENS * 1000 - 400);
  }

  private hat(): void {
    const { world } = this;
    const end = (coin: number): void => {
      this.seat.rise();
      world.apply(state => listened(state, coin));
      if (!coin) return;
      world.audio.cue('coin');
      world.speak(quote(GARDEN.tip), 4000);
    };
    world.menu({ title: 'The song ends. There is a hat on the grass, and it is not for wearing.', options: [
      { id: 'tip', label: `Put ${rupees(TIP)} in the hat`, icon: 'tr-note', disabled: world.state.balanceInr < TIP }, { id: 'clap', label: 'Clap, and mean it' },
    ] }, id => end(id === 'tip' ? TIP : 0), { cancel: null });
  }

  private play(): void {
    const on = musicHours(this.world.state);
    const { player } = this.world;
    const near = on && Math.hypot(player.x - SINGERS.x, player.y - SINGERS.y) < 260;
    if (this.notes.emitting !== near) this.notes.emitting = near;
    this.band.forEach((figure, i) => {
      if (!near) return figure.hide();
      const beat = Math.floor(this.clock * (i ? 3 : 1.5)) % 2;
      figure.show({ frame: `${i ? 'uncleSweater' : 'salwarPink'}:${i && beat ? 14 : 12}`, x: SINGERS.x - 9 + i * 18, y: SINGERS.y, lift: i ? 0 : beat });
    });
  }

  update(dt: number): void {
    this.clock += dt;
    this.pause -= dt;
    this.moment.update(dt);
    this.breatheIn(dt);
    this.walk(dt);
    this.play();
  }

  destroy(): void {
    this.world.track(TRACK, null);
  }
}
