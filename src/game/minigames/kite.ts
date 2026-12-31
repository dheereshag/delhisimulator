import { Howler } from 'howler';
import Phaser from 'phaser';
import { seasonOf } from '../calendar.ts';
import { SKINS } from '../life/look.ts';
import { mixColor } from '../light.ts';
import { MusicPlayer } from '../music/player.ts';
import { weatherOn } from '../weather.ts';
import type { Tone } from '../bridge.ts';
import { registerSprite } from '../textures.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { lint } from './kite/art.ts';
import { Backdrop, lamplight } from './kite/backdrop.ts';
import { Birds } from './kite/birds.ts';
import { Coach } from './kite/coach.ts';
import { Crowd } from './kite/crowd.ts';
import { counter, effective } from './kite/duel.ts';
import { SKY, Wind, type LineMove, type Point, type Stick } from './kite/flight.ts';
import { Gauges } from './kite/gauge.ts';
import { Hands } from './kite/hands.ts';
import { Lesson, type Cue } from './kite/lesson.ts';
import { Match, ROOFS, type Flier, type MatchEvent, type Tangle } from './kite/match.ts';
import { Papers } from './kite/papers.ts';
import { FLYERS, flyerOf } from './kite/rivals.ts';
import { drawPointer, drawRope, drawWind, MINE, THEIRS, type View } from './kite/ropes.ts';
import { roundTitle, rulesFor, type KiteRound } from './kite/rounds.ts';

const HUD_EVERY = 0.12;
/** Opponents against whom somebody still tells him what to do. */
const COACHED = 3;
/** Seconds into a round in which he still sizes up the other one. */
const WATCHING = 13;
const CRIES = ['Cut!', 'Off it goes!', 'Cut again!', 'Bye bye, kite!'] as const;
const ADVICE: Record<LineMove, readonly [keys: string, mouse: string]> = {
  pull: ['They are pulling. Let out: ↓', 'They are pulling. Let out: right button'],
  run: ['They are letting out. Hold firm: no keys at all', 'They are letting out. Hold firm: no buttons at all'],
  hold: ['Their hands have stopped. Pull: ↑', 'Their hands have stopped. Pull: left button'],
};
const REPLIES: Record<LineMove, Cue> = { pull: 'pull', run: 'run', hold: 'rest' };
const READING = ['The round sign is what their hands do. ↓ beats a pull, ↑ beats still hands, no keys beat letting out.',
  'The round sign is what their hands do. Right button beats a pull, left beats still hands, no button beats letting out.'] as const;
const CONTROLS = ['↑ pull · ↓ let out · ← → turn the nose · Esc go down', 'Left button pull · right button let out · the nose follows the pointer · Esc go down'] as const;

type Handler<T extends MatchEvent['type']> = (event: Extract<MatchEvent, { type: T }>) => void;

/** Kites over the PG: cut, get cut, and shout about it. */
export class KiteGame extends Minigame {
  private round!: KiteRound;
  private match!: Match;
  private hands!: Hands;
  private lesson!: Lesson;
  private coach!: Coach;
  private gauges!: Gauges;
  private backdrop!: Backdrop;
  private crowd!: Crowd;
  private papers!: Papers;
  private birds!: Birds;
  private ropes!: Phaser.GameObjects.Graphics;
  private marks!: Phaser.GameObjects.Graphics;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private music: MusicPlayer | null = null;
  private clock = 0;
  /** Share of normal speed, for the moment after a cut. */
  private pace = 1;
  private hudIn = 0;
  private lastHud = '';
  private sawIn = 0;
  private news = { text: '', until: 0 };
  private shout: { text: string; tone: Tone; until: number } = { text: '', tone: 'gold', until: 0 };

  constructor() {
    super('kite');
  }

  protected begin(): void {
    this.round = this.options as unknown as KiteRound;
    Object.assign(this, { clock: 0, pace: 1, hudIn: 0, lastHud: '', sawIn: 0, news: { text: '', until: 0 }, shout: { text: '', tone: 'gold', until: 0 } });
    const { day, minuteOfDay } = this.state;
    this.match = new Match(rulesFor(this.round, Math.random), new Wind(weatherOn(day).wind));
    this.lesson = new Lesson();
    this.hands = new Hands(this);
    this.paint(day, minuteOfDay);
    this.listen();
  }

  protected score(): number {
    return this.match.score;
  }

  private paint(day: number, minuteOfDay: number): void {
    const light = lamplight(minuteOfDay);
    this.backdrop = new Backdrop(this, day, minuteOfDay);
    this.crowd = new Crowd(this, this.round.texture, SKINS[this.state.life.body.look.skin], light);
    this.papers = new Papers(this, mixColor(light, 0xffffff, 0.5));
    this.birds = new Birds(this);
    this.coach = new Coach(this);
    this.ropes = this.add.graphics().setDepth(20);
    this.marks = this.add.graphics().setDepth(40);
    this.gauges = new Gauges(this, this.marks, ROOFS.length);
    registerSprite(this, 'kite-lint', lint);
    this.sparks = this.add.particles(0, 0, 'kite-lint', { frame: [0, 1, 2], speed: { min: 20, max: 90 }, lifespan: 420, gravityY: 90, emitting: false }).setDepth(24);
    this.cameras.main.setBounds(0, 0, SKY.w, SKY.h).setRoundPixels(true).setScroll(this.match.me.craft.x - this.scale.width / 2, SKY.h);
  }

  /** The wind, and a radio on the next roof if his own is silent. */
  private listen(): void {
    const { day, minuteOfDay, muted } = this.state;
    this.audio.bed('wind', 0.1 + Math.min(0.12, Math.abs(weatherOn(day).wind) / 300));
    this.audio.bed('crowd', 0.05);
    if (this.round.music && !muted && Howler.ctx) {
      this.music = new MusicPlayer(Howler.ctx, () => ({ hour: Math.floor(minuteOfDay / 60), season: seasonOf(day).id, raining: false }));
      this.music.tune('dhol');
      this.music.setVolume(0.28);
    }
    const resize = (): void => this.backdrop.build();
    this.scale.on('resize', resize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', resize);
      this.music?.destroy();
      this.music = null;
      this.audio.quiet();
    });
  }

  update(_time: number, delta: number): void {
    const real = Math.min(delta / 1000, 0.05);
    this.clock += real;
    this.pace = Math.min(1, this.pace + real * 1.1);
    const dt = real * this.pace;
    const stick = this.hands.read(this.match.me.craft);
    if (!this.match.over) this.teach(dt, stick);
    for (const event of this.match.step(dt, stick)) this.react(event);
    this.follow(real);
    this.draw(dt);
    this.grind(real);
    this.hudIn -= real;
    if (this.hudIn <= 0) this.tell();
  }

  /** A beginner is left alone until he has done everything once. Anybody else gets three seconds. */
  private teach(dt: number, stick: Stick): void {
    if (!this.match.truce) return;
    if (!this.round.lesson) this.match.truce = this.match.time < 3;
    else if (this.lesson.update(dt, this.match.me.craft, stick)) {
      this.audio.cue('pop', { volume: 0.12, rate: 1.2 });
      this.match.truce = !this.lesson.over;
      if (this.lesson.over) this.say(READING[Number(this.hands.mouse)], 8);
    }
  }

  // --- What happens ---

  private readonly handlers: { [T in MatchEvent['type']]: Handler<T> } = {
    launch: ({ flier }) => {
      this.crowd.arrive(flier);
      this.audio.cue('whoosh', { volume: 0.05, rate: 1.3 });
      this.quote(flier, 0);
    },
    touch: ({ tangle: { at }, slash }) => {
      this.audio.cue('tick', { volume: 0.1 + slash, rate: 0.8 });
      this.sparks.emitParticleAt(at.x, at.y, 4 + Math.round(slash * 60));
    },
    cut: ({ flier, at, streak }) => this.celebrate(flier, at, streak),
    lost: ({ how, at, by }) => this.mourn(how, at, by),
    caught: ({ design, at }) => {
      this.audio.cue('coin', { volume: 0.12 });
      this.sparks.emitParticleAt(at.x, at.y, 14);
      this.say(design === 'homework' ? 'Caught one. It has fractions on it.' : 'Caught one. It is mine now, that is the law.', 3);
    },
    birds: () => this.say('Pigeons coming. Keep the line out of their way.', 4),
    scared: () => {
      this.audio.cue('wings', { volume: 0.3 });
      this.audio.cue('groan', { volume: 0.1 });
      this.exclaim('Careful!', 'bad');
      this.say('They have the right of way. The jerk cost me some line.', 3.5);
    },
    snagged: ({ at }) => {
      this.audio.cue('wings', { volume: 0.35 });
      this.music?.setVolume(0, 0.2);
      this.sparks.emitParticleAt(at.x, at.y, 8);
      this.birds.catch(at);
      this.pace = 0.1;
      this.say('That is not a kite on my line.', 9);
    },
    end: ({ won }) => this.wrapUp(won),
  };

  private react(event: MatchEvent): void {
    (this.handlers[event.type] as (event: MatchEvent) => void)(event);
  }

  private celebrate(flier: Flier, at: { x: number; y: number }, streak: number): void {
    this.audio.cue('kite-cut', { volume: 0.3 });
    this.audio.cue('cheer', { volume: 0.1 + Math.min(0.12, streak * 0.03) });
    if (streak > 1) this.audio.cue('dhol', { volume: 0.12 });
    this.sparks.emitParticleAt(at.x, at.y, 26);
    this.crowd.cheer(1.4 + streak * 0.3);
    this.cameras.main.shake(130, 0.006);
    this.pace = 0.22;
    this.exclaim(CRIES[(this.match.cuts - 1) % CRIES.length], 'gold');
    this.quote(flier, 2);
  }

  private mourn(how: 'cut' | 'crash', at: { x: number; y: number }, by: Flier | null): void {
    this.audio.cue(how === 'cut' ? 'kite-cut' : 'crunch', { volume: 0.25, rate: 0.85 });
    this.audio.cue('groan', { volume: 0.14 });
    this.sparks.emitParticleAt(at.x, at.y, 14);
    this.cameras.main.shake(170, 0.008);
    this.pace = 0.35;
    this.exclaim(how === 'cut' ? 'Cut' : 'Into the tank', 'bad');
    if (by) this.quote(by, 1);
    else this.say(how === 'cut' ? 'Pulled too hard into the gust. Nobody to blame but the wind.' : 'The roof wins that one.', 3);
  }

  private wrapUp(won: boolean): void {
    const { score, snagged } = this.match;
    if (won && this.round.mode !== 'evening') {
      this.audio.cue('applause', { volume: 0.16 });
      this.crowd.cheer(4);
    }
    this.time.delayedCall(snagged ? 2600 : 2100, () => this.finish({ finished: true, won, score }));
  }

  /** An evening against everybody has no end but his neck, so going down in the middle of it still counts. */
  protected finish(result: MinigameResult): void {
    const { cuts, caught, lost, top, snagged, over, won } = this.match;
    // Whoever leaves while they are still clapping has won all the same.
    const flown = over || this.round.mode === 'evening' && cuts + lost > 0;
    super.finish({ ...result, won, finished: result.finished || flown, extra: { cuts, caught, lost, top, snagged: Number(snagged) } });
  }

  // --- What he sees ---

  private get view(): View {
    const { scrollX, scrollY } = this.cameras.main;
    return { left: scrollX, top: scrollY, right: scrollX + this.scale.width, bottom: scrollY + this.scale.height };
  }

  /** Where to look: at his kite, leaning towards whoever is close. A hurt bird matters more than any of that. */
  private get focus(): Point {
    if (this.birds.hurt) return this.birds.hurt;
    const { me: { craft }, foes, tangles } = this.match;
    const { width, height } = this.scale;
    let [x, y] = [craft.x + craft.vx * 0.25, craft.y + craft.vy * 0.2 + height * 0.08];
    const near = tangles[0]?.foe ?? foes.find(foe => Math.hypot(foe.craft.x - craft.x, foe.craft.y - craft.y) < width * 0.75);
    if (near) [x, y] = [x + Math.max(-90, Math.min(90, (near.craft.x - x) * 0.4)), y + Math.max(-50, Math.min(50, (near.craft.y - y) * 0.35))];
    // A fight is decided where the lines cross, so that belongs in the picture too.
    if (tangles[0]) y += Math.max(-20, Math.min(height * 0.24, (tangles[0].at.y - y) * 0.5));
    return { x, y };
  }

  private follow(dt: number): void {
    const { width, height } = this.scale;
    const { x, y } = this.focus;
    const camera = this.cameras.main;
    const ease = Math.min(1, dt * 3.2);
    camera.setScroll(camera.scrollX + (x - width / 2 - camera.scrollX) * ease, camera.scrollY + (y - height / 2 - camera.scrollY) * ease);
    camera.scrollX = Math.max(0, Math.min(Math.max(0, SKY.w - width), camera.scrollX));
    camera.scrollY = Math.max(0, Math.min(Math.max(0, SKY.h - height), camera.scrollY));
  }

  private draw(dt: number): void {
    const { match, view } = this;
    const { me, foes, tangles, wind, flock } = match;
    const side = wind.side(me.craft.y);
    this.backdrop.update(dt, side);
    this.ropes.clear();
    this.marks.clear();
    for (const foe of foes) drawRope(this.ropes, foe.curve, view, THEIRS, foe.left);
    if (match.kites > 0) drawRope(this.ropes, me.curve, view, MINE, me.left);
    this.papers.update(dt, match, this.ropes);
    this.birds.update(dt, flock);
    this.crowd.update(dt, me.line, me.craft);
    drawWind(this.marks, view, this.clock, side, wind.gust || (wind.gustComing ? 0.25 : 0));
    for (const { craft } of foes) drawPointer(this.marks, view, craft, THEIRS);
    if (flock && !flock.scared) drawPointer(this.marks, view, flock, 0xffffff);
    const aside = this.gauges.update(dt, tangles, me, view);
    this.coach.update(dt, this.cue, aside ?? { x: me.craft.x, y: me.craft.y - 27 }, this.hands.mouse);
  }

  /** Thread on thread: faster and higher when somebody is winning. */
  private grind(dt: number): void {
    this.sawIn -= dt;
    const [tangle] = this.match.tangles;
    if (!tangle || tangle.loose || this.sawIn > 0) return;
    const { me } = this.match;
    const busy = me.line !== 'hold' || tangle.foe.line !== 'hold';
    this.sawIn = busy ? 0.09 : 0.3;
    this.audio.cue('tick', { volume: busy ? 0.05 : 0.02, rate: 1.5 + Math.max(-0.7, Math.min(0.7, tangle.push * 2.2)) });
    if (busy) this.sparks.emitParticleAt(tangle.at.x, tangle.at.y, 1);
  }

  // --- What he reads ---

  private say(text: string, seconds: number): void {
    this.news = { text, until: this.clock + seconds };
  }

  private exclaim(text: string, tone: Tone): void {
    this.shout = { text, tone, until: this.clock + 1.3 };
  }

  /** Everybody on the ladder has something to say. */
  private quote({ rival }: Flier, which: 0 | 1 | 2): void {
    const flyer = flyerOf(rival!.id);
    if (flyer) this.say(`${flyer.name}: “${flyer.says[which]}”`, 3.6);
  }

  /** The fight in which somebody still tells him what to do, if there is one. */
  private get coached(): Tangle | undefined {
    return this.round.mode === 'ladder' && this.round.tier < COACHED ? this.match.tangles[0] : undefined;
  }

  private get cue(): Cue | null {
    if (this.match.over) return null;
    if (this.round.lesson && this.match.truce) return this.lesson.cue;
    if (!this.coached) return null;
    return this.tired ? 'rest' : REPLIES[counter(this.coached.foe)];
  }

  /** He is still at it with arms that have nothing left. */
  private get tired(): boolean {
    const { me } = this.match;
    return me.line !== 'hold' && effective(me) === 'hold';
  }

  private hint(): string {
    const { tangles, truce, me } = this.match;
    const mouse = Number(this.hands.mouse);
    if (this.round.lesson && truce && this.match.time > 0.8) return this.lesson.hint(this.hands.mouse);
    if (this.coached && this.tired) return 'My arms are empty. Let go for a moment, then go on.';
    if (this.coached) return ADVICE[effective(this.coached.foe)][mouse];
    if (this.news.until > this.clock) return this.news.text;
    if (me.left < 0.35 && !tangles.length) return 'The line is thin. Stay out of trouble until the worn part is wound in.';
    return tangles.length ? CONTROLS[mouse] : this.advice(mouse);
  }

  /** Between two fights: how the other one flies, how a fight starts, or simply the controls. */
  private advice(mouse: number): string {
    const { mode, tier } = this.round;
    if (mode !== 'ladder') return CONTROLS[mouse];
    if (this.match.time < WATCHING) return FLYERS[tier].style;
    return tier < COACHED && this.match.foes.length ? 'Fly across the other line. The fight starts when the threads touch.' : CONTROLS[mouse];
  }

  private tell(): void {
    this.hudIn = HUD_EVERY;
    const { cuts, kites, metres, secondsLeft, tangles, me, rules, foes } = this.match;
    const { text, tone, until } = this.shout;
    const [tangle] = tangles;
    const clock = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;
    const view = {
      title: roundTitle(this.round),
      stats: [['Cuts', rules.target ? `${cuts}/${rules.target}` : String(cuts)], ['Kites', String(Math.max(0, kites))], ['Height', `${Math.round(metres / 5) * 5} m`], ['Time', clock]] as const,
      hint: this.hint(),
      shout: until > this.clock ? text : '',
      tone,
      meters: tangle && foes.length ? [
        { label: 'My line', value: Math.round(Math.max(0, me.left) * 50) / 50, tone: 'bad' as const },
        { label: tangle.foe.name, value: Math.round(Math.max(0, tangle.foe.left) * 50) / 50, tone: 'info' as const },
      ] : [],
    };
    const now = JSON.stringify(view);
    if (now === this.lastHud) return;
    this.lastHud = now;
    this.hud(view);
  }
}
