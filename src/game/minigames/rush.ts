import { Howler } from 'howler';
import Phaser from 'phaser';
import { star } from '../art/stall/counter.ts';
import type { PlaceId } from '../art/stall/backdrop.ts';
import type { MinigameView, Tone } from '../bridge.ts';
import { seasonOf } from '../calendar.ts';
import { MusicPlayer } from '../music/player.ts';
import type { StationId } from '../music/stations.ts';
import { daylight } from '../simulation.ts';
import { registerSprite } from '../textures.ts';
import { skyAt } from '../weather.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { lamplight } from './kite/backdrop.ts';
import { Hob, Kettle, registerBench, Shelf, Till } from './rush/bench.ts';
import { Dust } from './rush/dust.ts';
import type { Guest } from './rush/guest.ts';
import { Hands, type Doer } from './rush/hands.ts';
import { PRIZE, type DareId } from './rush/dare.ts';
import { layoutFor, type Layout } from './rush/layout.ts';
import { Lesson } from './rush/lesson.ts';
import { EXTRAS, type Pantry } from './rush/orders.ts';
import { Service, starsFor, type RushEvent } from './rush/service.ts';
import { Queue, registerStand, Stand } from './rush/stand.ts';
import { Street } from './rush/street.ts';
import { TRAY } from './rush/tray.ts';
import { TrayView } from './rush/trayView.ts';

/** What whoever starts a rush decides about it. */
export interface RushSetup {
  title: string;
  place: PlaceId;
  pantry?: Pantry;
  level?: number;
  calm?: number;
  heat?: number;
  /** True the first time, when somebody tells him what to do. */
  lesson?: boolean;
  dare?: DareId;
  wedding?: boolean;
  best?: number;
  cloth?: readonly [color: string, stripe: string];
  station?: StationId;
}

const HUD_EVERY = 0.1;
/** Seconds that the dare stays on screen. */
const OPENING = 8;
const CLOTH = ['#2f7d88', '#f6e8cc'] as const;
const STREAKS: Record<number, string> = { 5: 'Five in a row', 10: 'Ten in a row', 15: 'Fifteen. They are telling others', 20: 'Twenty in a row' };
const POURED = { perfect: 'Perfect', good: 'Good', brim: 'To the brim', short: '' } as const;

type Handlers = { [T in RushEvent['type']]: (event: Extract<RushEvent, { type: T }>) => void };

/** A minute and a half behind the counter of a chai stall. */
export class Rush extends Minigame {
  private setup!: RushSetup;
  private service!: Service;
  private lesson!: Lesson;
  private hands!: Hands;
  private at!: Layout;
  private street!: Street;
  private dust!: Dust;
  private stands: Stand[] = [];
  private queue!: Queue;
  private hob!: Hob;
  private shelf!: Shelf;
  private till!: Till;
  private slate!: Phaser.GameObjects.Image;
  private kettle!: Kettle;
  private tray: TrayView | null = null;
  private music: MusicPlayer | null = null;
  private clock = 0;
  private pace = 1;
  private hudIn = 0;
  private lastHud = '';
  private tickIn = 0;
  private word: { text: string; tone: Tone; until: number } = { text: '', tone: 'gold', until: 0 };
  private stars = 0;

  constructor() {
    super('rush');
  }

  protected begin(): void {
    this.setup = this.options as unknown as RushSetup;
    Object.assign(this, { clock: 0, pace: 1, hudIn: 0, lastHud: '', tickIn: 0, tray: null, stars: 0, word: { text: '', tone: 'gold', until: 0 } });
    const { pantry = EXTRAS, level = 0, calm, heat, dare, wedding, lesson = false } = this.setup;
    this.service = new Service({ pantry, level, calm, heat, dare, wedding });
    this.lesson = new Lesson(!lesson);
    this.paint();
    this.hands = new Hands(this, (keys, callback) => this.press(keys, callback), this.doer());
    this.listen();
  }

  protected score(): number {
    return this.service.points;
  }

  // --- The picture ---

  private paint(): void {
    this.at = layoutFor(this.scale.width, this.scale.height);
    registerBench(this);
    registerStand(this);
    registerSprite(this, 'rush-star', star);
    const { day, minuteOfDay } = this.state;
    const setting = {
      place: this.setup.place, light: lamplight(minuteOfDay), dark: Math.max(0, 1 - daylight(minuteOfDay) * 1.15),
      rain: skyAt(day, minuteOfDay).rain, cloth: this.setup.cloth ?? CLOTH,
    };
    this.dust = new Dust(this);
    this.street = new Street(this, this.at, setting);
    this.queue = new Queue(this, this.at);
    this.stands = this.at.glasses.map((_, slot) => new Stand(this, this.at, slot));
    this.hob = new Hob(this, this.at, this.dust);
    this.shelf = new Shelf(this, this.at, this.service.pantry);
    this.till = new Till(this, this.at);
    this.slate = this.add.image(this.at.slate.x, this.at.slate.y, 'rush-slate').setOrigin(0.5, 1).setDepth(5);
    this.kettle = new Kettle(this);
  }

  private repaint(): void {
    this.tweens.killAll();
    this.children.removeAll(true);
    this.tray = null;
    this.paint();
    if (this.service.tray) this.tray = new TrayView(this, this.at);
    this.service.coins.forEach((coin, i) => this.till.drop(coin, i));
  }

  private listen(): void {
    const { day, minuteOfDay, muted } = this.state;
    this.audio.bed('crowd', 0.09);
    this.audio.bed('rain', skyAt(day, minuteOfDay).rain * 0.2);
    if (!muted && Howler.ctx) {
      this.music = new MusicPlayer(Howler.ctx, () => ({ hour: Math.floor(minuteOfDay / 60), season: seasonOf(day).id, raining: false }));
      this.music.tune(this.setup.station ?? 'dhol');
      this.music.setVolume(0.16);
    }
    const resize = (): void => this.repaint();
    this.scale.on('resize', resize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', resize);
      this.music?.destroy();
      this.music = null;
      this.audio.quiet();
    });
  }

  // --- His hands ---

  private doer(): Doer {
    const { service } = this;
    return {
      pour: on => on ? this.startPouring() : service.release(),
      move: (way) => {
        service.move(way);
        this.lesson.did('choose');
        this.audio.cue('tick', { volume: 0.06 });
      },
      add: extra => service.add(extra),
      lift: () => service.lift(),
      sweep: () => service.sweep(),
      remind: () => service.remind(),
      touch: (x, y) => this.touch(x, y),
      hover: (x, y) => this.hover(x, y),
    };
  }

  private startPouring(): void {
    this.service.press();
    if (this.service.pours) this.audio.cue('pour', { volume: 0.14, rate: 0.95 + Math.random() * 0.1 });
  }

  private touch(x: number, y: number): void {
    const { service, at } = this;
    if (service.tray) return this.startPouring();
    if (this.hob.pan.getBounds().contains(x, y)) return service.lift();
    if (Math.abs(x - at.slate.x) < 24 && y < at.slate.y && y > at.slate.y - 54) return service.remind();
    if (this.till.under(x, y)) return service.sweep();
    const extra = this.shelf.under(x, y);
    if (extra) return service.add(extra);
    service.choose(this.slotAt(x));
    this.startPouring();
  }

  private slotAt(x: number): number {
    const far = this.at.glasses.map(glass => Math.abs(glass.x - x));
    return far.indexOf(Math.min(...far));
  }

  private hover(x: number, y: number): void {
    const slot = this.till.slotUnder(x, y, this.service.coins);
    if (slot !== null) this.service.sweep(slot);
  }

  // --- Time ---

  update(_time: number, delta: number): void {
    const real = Math.min(delta / 1000, 0.05);
    this.clock += real;
    this.pace = Math.min(1, this.pace + real * 1.6);
    const dt = real * this.pace;
    for (const event of this.service.step(dt)) (this.handlers[event.type] as (event: RushEvent) => void)(event);
    this.draw(dt);
    this.hudIn -= real;
    if (this.hudIn <= 0) this.tell();
  }

  private draw(dt: number): void {
    const { service } = this;
    this.street.update(dt);
    this.queue.update(dt, service.queue);
    this.stands.forEach((stand, i) => stand.update(dt, service.slots[i], service.pantry.includes('sugar'), Boolean(service.tray)));
    this.hob.update(dt, service.stove);
    this.till.update(dt, service.coins);
    this.shelf.hide(Boolean(this.tray));
    if (this.tray && !this.tray.update(dt, service.tray, service.pours, this.dust)) this.tray = null;
    this.hold(dt);
    this.trickle(dt);
  }

  /** The kettle goes where he looks. */
  private hold(dt: number): void {
    const { service } = this;
    if (service.tray || service.over) return this.kettle.hide();
    const guest = service.slots[service.chosen];
    this.kettle.update(dt, this.stands[service.chosen].rim, this.at.glasses[service.chosen], guest?.fill ?? 0, service.pours, this.dust);
  }

  /** A filling glass climbs the scale, so that he can pour with his ears. */
  private trickle(dt: number): void {
    const { service } = this;
    this.tickIn -= dt;
    if (!service.pours || service.tray || this.tickIn > 0) return;
    this.tickIn = 0.1;
    this.audio.cue('tick', { volume: 0.035, rate: 0.7 + (service.guest?.fill ?? 0) * 1.1 });
  }

  // --- What happens ---

  private readonly handlers: Handlers = {
    act: ({ name }) => {
      this.exclaim(name, 'info', 1.5);
      this.audio.cue('bell', { volume: 0.1 });
    },
    arrive: ({ guest }) => {
      this.audio.cue('pop', { volume: 0.06, rate: 0.9 + guest.slot * 0.08 });
      if (guest.usual) this.say(guest, 'The usual', 'info');
    },
    poured: ({ guest, how }) => this.poured(guest, how),
    add: event => this.added(event),
    wrong: ({ guest }) => {
      this.stands[guest.slot].shiver();
      this.audio.cue('error', { volume: 0.12 });
      this.say(guest, 'Not in mine', 'bad');
    },
    spill: ({ guest }) => {
      this.spillAt(this.at.glasses[guest.slot]);
      this.stands[guest.slot].shiver();
      this.say(guest, 'Spilled', 'bad');
    },
    served: event => this.served(event),
    walks: ({ guest }) => {
      this.slateWobble();
      this.say(guest, 'He turns to go', 'bad');
      this.audio.cue('grunt', { volume: 0.12 });
    },
    reminded: ({ guest }) => {
      this.audio.cue('applause', { volume: 0.12 });
      this.exclaim('He pays. The queue claps', 'good', 1.5);
      this.stands.forEach(stand => stand.hop());
      this.dust.sparkle(this.at.glasses[guest.slot].x, this.at.edge - 30, 16);
    },
    forgiven: ({ guest }) => this.say(guest, 'Free tea, then', 'bad'),
    left: ({ guest }) => {
      this.audio.cue('groan', { volume: 0.1 });
      this.say(guest, 'Left without chai', 'bad');
    },
    paid: ({ coin }) => {
      this.till.drop(coin, this.service.coins.filter(({ slot }) => slot === coin.slot).length - 1);
      this.time.delayedCall(200, () => this.audio.cue('tick', { volume: 0.1, rate: 1.8 }));
    },
    rolled: ({ coin }) => {
      this.till.roll(coin);
      this.floatAt(this.at.glasses[coin.slot].x - 24, this.at.edge, 'Rolled away', 'bad');
    },
    swept: ({ coins, value }) => this.swept(coins, value),
    lift: ({ how }) => this.lifted(how),
    over: () => {
      this.hob.spill();
      this.audio.cue('sizzle', { volume: 0.25 });
      this.audio.cue('splash', { volume: 0.18 });
      this.cameras.main.shake(260, 0.012);
      this.exclaim('Boiled over', 'bad', 1.3);
    },
    dry: () => {
      this.audio.cue('clank', { volume: 0.1, rate: 1.3 });
      this.floatAt(this.at.stove.x, this.at.stove.y - 74, 'Kettle empty', 'bad');
    },
    tray: () => {
      this.tray = new TrayView(this, this.at);
      this.exclaim(this.setup.wedding ? 'Twelve for the wedding' : 'Twelve for the office', 'gold', 1.7);
      this.audio.cue('bell', { volume: 0.16 });
      this.audio.cue('clank', { volume: 0.1 });
    },
    filled: ({ glass, well }) => {
      this.tray?.bounce(glass);
      const spot = this.tray!.spot(glass);
      this.dust.sparkle(spot.x, spot.y, well ? 5 : 2);
      this.audio.cue('pop', { volume: 0.1, rate: 0.8 + glass * 0.06 });
    },
    dribble: () => {
      this.audio.cue('splash', { volume: 0.06, rate: 1.5 });
      this.cameras.main.shake(60, 0.003);
    },
    'tray-done': ({ filled, points }) => {
      this.audio.cue(filled === TRAY ? 'cheer' : 'applause', { volume: 0.14 });
      this.exclaim(filled === TRAY ? `All twelve · +${points}` : `${filled} of 12 · +${points}`, filled > 8 ? 'good' : 'info', 1.6);
      this.stands.forEach(stand => stand.hop());
    },
    dare: () => {
      this.exclaim(`Dare won · +${PRIZE.points}`, 'gold', 1.6);
      this.audio.cue('level-up', { volume: 0.14 });
      this.dust.sparkle(this.at.w / 2, this.at.h * 0.35, 30);
      this.stands.forEach(stand => stand.hop());
    },
    last: () => {
      this.exclaim('Last orders', 'info', 1.3);
      this.audio.cue('bell', { volume: 0.12, rate: 1.2 });
    },
    end: () => this.wrapUp(),
  };

  private poured(guest: Guest, how: keyof typeof POURED): void {
    this.lesson.did('pour');
    const { x, y } = this.stands[guest.slot].rim;
    if (how === 'perfect') {
      this.dust.sparkle(x, y, 12);
      this.audio.cue('coin', { volume: 0.05, rate: 1.7 });
    } else this.audio.cue('tick', { volume: 0.08, rate: how === 'brim' ? 0.6 : 1 });
    if (POURED[how]) this.floatAt(x, y - 6, POURED[how], how === 'perfect' ? 'gold' : how === 'good' ? 'good' : 'info');
  }

  private added({ guest, extra, blow }: Extract<RushEvent, { type: 'add' }>): void {
    if (extra !== 'ginger' || guest.left('ginger') === 0) this.lesson.did(extra);
    this.shelf.use(extra);
    const from = this.shelf.top(extra);
    const { x, y } = this.stands[guest.slot].rim;
    if (extra === 'ginger') {
      this.audio.cue('clank', { volume: blow === 'crisp' ? 0.12 : 0.05, rate: blow === 'crisp' ? 1.5 + guest.crisp * 0.12 : 0.8 });
      this.dust.crumble('ginger', from.x, from.y, blow === 'crisp' ? 9 : 2);
      if (blow === 'slip') this.floatAt(from.x, from.y - 8, 'Steady', 'info');
      if (guest.left('ginger') === 0) this.dust.crumble('ginger', x, y - 4, 8);
      return;
    }
    if (extra === 'bun' || extra === 'samosa') this.audio.cue('crunch', { volume: 0.12 });
    else this.audio.cue('pop', { volume: 0.1, rate: extra === 'sugar' ? 1.5 : 1.1 });
    const kind = extra === 'sugar' ? 'sugar' : extra === 'bun' || extra === 'samosa' ? 'ginger' : 'spice';
    this.dust.crumble(kind, from.x, from.y, 4);
    this.dust.crumble(kind, x, y - 6, 7);
  }

  private served({ guest, points, tip }: Extract<RushEvent, { type: 'served' }>): void {
    const stand = this.stands[guest.slot];
    const { combo } = this.service;
    stand.hop();
    this.audio.cue('slurp', { volume: 0.1, rate: 0.9 + Math.random() * 0.25 });
    this.audio.cue('pop', { volume: 0.12, rate: 1 + Math.min(10, combo) * 0.07 });
    this.dust.love(this.at.glasses[guest.slot].x + 16, this.at.edge - 56);
    this.say(guest, tip ? `+${points} · tip ${tip}` : `+${points}`, tip > 2 ? 'gold' : 'good');
    if (!STREAKS[combo]) return;
    this.exclaim(STREAKS[combo], 'gold', 1.2);
    this.audio.cue('level-up', { volume: 0.12 });
    this.dust.sparkle(this.at.w / 2, this.at.h * 0.4, 26);
  }

  private swept(coins: Extract<RushEvent, { type: 'swept' }>['coins'], value: number): void {
    this.lesson.did('sweep');
    coins.forEach((coin, i) => this.till.fly(coin, i, () => this.audio.cue('coin', { volume: 0.1, rate: 1 + i * 0.1 })));
    const { x, y } = this.till.mouth;
    this.time.delayedCall(330, () => {
      this.dust.sparkle(x, y, 4 + coins.length * 3);
      this.floatAt(x, y - 12, coins.length > 2 ? `₹${value} · ${coins.length} at once` : `₹${value}`, 'gold');
    });
  }

  private lifted(how: 'early' | 'caught' | 'rim'): void {
    if (how === 'early') return this.audio.cue('error', { volume: 0.06, rate: 1.4 });
    this.lesson.did('lift');
    this.hob.lift();
    this.audio.cue('sizzle', { volume: 0.14, rate: 1.3 });
    this.audio.cue('pour', { volume: 0.12 });
    const { x, y } = this.at.stove;
    this.floatAt(x, y - 78, how === 'rim' ? 'Caught at the rim' : 'Kettle filled', how === 'rim' ? 'gold' : 'good');
    if (how !== 'rim') return;
    this.dust.sparkle(x, y - 66, 18);
    this.pace = 0.35;
  }

  private spillAt({ x, y }: { x: number; y: number }): void {
    this.dust.splash(x, y - 26, 26);
    this.audio.cue('splash', { volume: 0.2 });
    this.cameras.main.shake(140, 0.007);
    const puddle = this.add.image(x, y - 2, 'rush-puddle').setDepth(7);
    this.tweens.add({ targets: puddle, alpha: 0, delay: 1600, duration: 900, onComplete: () => puddle.destroy() });
  }

  private slateWobble(): void {
    this.tweens.add({ targets: this.slate, y: this.slate.y - 5, duration: 110, yoyo: true, repeat: 7 });
  }

  // --- The end ---

  private wrapUp(): void {
    this.stars = starsFor(this.service.points, this.setup.wedding);
    const best = !this.setup.wedding && this.service.points > (this.setup.best ?? 0);
    this.exclaim(best ? 'Your best yet' : `${this.service.points} points`, best ? 'gold' : 'info', 3);
    this.stands.forEach(stand => stand.hop());
    for (let i = 0; i < 3; i++) this.time.delayedCall(450 + i * 420, () => this.showStar(i));
    this.time.delayedCall(3100, () => this.finish({ finished: true, won: this.stars >= 2, score: this.service.points }));
  }

  private showStar(i: number): void {
    const [x, y] = [this.at.w / 2 + (i - 1) * 44, Math.round(this.at.h * 0.55) - (i === 1 ? 8 : 0)];
    const earned = i < this.stars;
    const image = this.add.image(x, y, 'rush-star', earned ? 1 : 0).setDepth(40).setScale(earned ? 2 : 1);
    if (!earned) return;
    this.tweens.add({ targets: image, scale: 1, duration: 220, ease: 'Back.easeOut' });
    this.dust.sparkle(x, y, 18);
    this.audio.cue('coin', { volume: 0.16, rate: 1 + i * 0.2 });
    if (i === 2) this.audio.cue('cheer', { volume: 0.14 });
  }

  protected finish(result: MinigameResult): void {
    const { served, missed, perfect, tips, tin, bestCombo, trayFilled } = this.service;
    super.finish({ ...result, extra: { served, missed, perfect, tips, tin, bestCombo, trayFilled, stars: this.stars } });
  }

  // --- What he reads ---

  private exclaim(text: string, tone: Tone, seconds: number): void {
    this.word = { text, tone, until: this.clock + seconds };
  }

  private say(guest: Guest, text: string, tone: Tone): void {
    this.floatAt(this.at.glasses[guest.slot].x, this.at.edge - 46, text, tone);
  }

  private get summary(): string {
    const { points, served, perfect, missed } = this.service;
    return `${points} points · ${served} served · ${perfect} perfect pours${missed ? ` · ${missed} left thirsty` : ''}`;
  }

  /** Today’s dare, and the score to beat, while the first glass is still empty. */
  private get opening(): string {
    const { dare } = this.service;
    const { best = 0 } = this.setup;
    return dare && this.clock < OPENING ? `Today’s dare: ${dare.rule.says}${best ? ` · Your best is ${best} points` : ''}` : '';
  }

  private floatAt(x: number, y: number, text: string, tone: Tone): void {
    const { zoom } = this.scale;
    this.bridge.emit({ type: 'float', text, x: x * zoom, y: y * zoom, tone });
  }

  private tell(): void {
    this.hudIn = HUD_EVERY;
    const { points, combo, secondsLeft, tin, over, dare } = this.service;
    const view: MinigameView = {
      title: this.setup.title,
      stats: [
        ['Points', String(points)], ['In a row', String(combo)], ['Tin', `₹${tin}`],
        ['Time', `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`],
        ...(dare ? [[dare.rule.short, dare.tally] as const] : []),
      ],
      hint: over ? this.summary : this.lesson.hint(this.service, this.hands.mouse) || this.opening,
      shout: this.word.until > this.clock ? this.word.text : '',
      tone: this.word.tone,
    };
    const now = JSON.stringify(view);
    if (now === this.lastHud) return;
    this.lastHud = now;
    this.hud(view);
  }
}
