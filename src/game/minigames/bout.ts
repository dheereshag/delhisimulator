import type Phaser from 'phaser';
import type { Lifter } from '../art/gym/body.ts';
import { someone, type FaceKey } from '../art/treats/cast.ts';
import { paintGrips, paintThrow, RING, type Stance } from '../art/treats/grapple.ts';
import { falls } from '../art/treats/pit.ts';
import type { Tone } from '../bridge.ts';
import { Minigame } from './base.ts';
import { Bout, FALLS, LEANS, STILL, type Answer, type Man, type Moment, type Moves } from './pit/bout.ts';
import { about, wrestlerAt, type Wrestler } from './pit/wrestlers.ts';
import { COACH, inTheRing, Moving, yardOf, type Place } from './pit/yard.ts';

export interface BoutStart {
  /** A place on the ladder, or -1 for the Lion. */
  tier: number;
  power: number;
  wind: number;
  /** How well he knows this one. */
  read?: number;
  /** Written over the ring at the tournament. */
  round?: string;
}

const KEYS: Record<Answer, string> = { pull: 'LEFT A', push: 'RIGHT D', sink: 'DOWN S' };
const APART = 26;
const DRAWN = 1 / 30;
/** The first two are read out loud by the coach. */
const TAUGHT = 2;
/** How long the result hangs there before the other one has something to say about it. */
const VERDICT = 1.5;
const AWAKE = 'Now he is awake. Quicker from here, and he will try to fool you.';
const PRAISE = ['Yes. Like that.', 'Good. Again.', 'You saw it!', 'Patience. Good.'];
const SCOLD: Record<string, string> = { hit: 'You were watching his face. Watch his hips.', wrong: 'The other way. The other way!', feint: 'He changed his mind. So should you.', missed: 'Pushing the air is free, but it is tiring.' };

/** First to two falls, on red earth, against somebody who shows what he is about to do. */
export class BoutGame extends Minigame {
  private start!: BoutStart;
  private him!: Wrestler;
  private bout!: Bout;
  private pair!: readonly [Lifter, Lifter];
  private yard!: Place;
  private picture!: Moving;
  private phase: 'ready' | 'bout' | 'after' = 'ready';
  private moves: Moves = { ...STILL };
  private breathing = false;
  private frameIn = 0;
  private clock = 0;
  private wait = 0;
  private shown = '';
  private told = '';
  private shake = 0;
  private shout: { text: string; tone: Tone; until: number } = { text: '', tone: 'gold', until: 0 };

  constructor() {
    super('bout');
  }

  protected begin(): void {
    this.start = this.options as unknown as BoutStart;
    const { tier, power, wind, read, round } = this.start;
    this.him = wrestlerAt(tier);
    this.bout = new Bout({ him: this.him, power, wind, read, roll: Math.random });
    Object.assign(this, { phase: 'ready', moves: { ...STILL }, breathing: false, frameIn: 0, clock: 0, wait: 0, shown: '', told: '', shake: 0, shout: { text: '', tone: 'gold', until: 0 } });
    this.pair = [inTheRing(this.state), someone(this.him.look)];
    const crowd = (['chotu', 'deepak', 'jaspreet'] as FaceKey[]).filter(id => id !== this.him.look).slice(0, 2);
    this.yard = yardOf(this, this.state, ['coach', ...crowd], !!round);
    this.picture = new Moving(this, 'pit-pair', RING);
    this.picture.image.setDepth(10);
    this.listen();
    this.audio.bed(round ? 'crowd' : 'birds', 0.06);
    this.events.once('shutdown', () => this.audio.quiet());
    this.yard.say(this.him.tip, COACH.x, COACH.y, 30);
  }

  protected score(): number {
    return this.bout?.me.falls ?? 0;
  }

  private listen(): void {
    for (const [answer, keys] of Object.entries(KEYS)) this.press(keys, () => this.phase === 'bout' ? this.moves.answer = answer as Answer : this.on());
    this.press('UP W ENTER E', () => this.phase === 'bout' ? this.moves.throw = true : this.on());
    this.press('SPACE', () => this.phase === 'bout' ? this.breathing = true : this.on());
    this.input.keyboard!.on('keyup-SPACE', () => { this.breathing = false; });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.phase === 'bout' ? this.click(pointer) : this.on());
  }

  /** With a mouse: his side pulls, the other side pushes, the ground sinks, and anywhere throws somebody who sways. */
  private click({ x, y }: Phaser.Input.Pointer): void {
    const { width, height } = this.scale;
    if (this.bout.phase.is === 'open') this.moves.throw = true;
    else this.moves.answer = y > height * 0.75 ? 'sink' : x < width / 2 ? 'pull' : 'push';
  }

  private on(): void {
    if (this.phase === 'after') return this.leave();
    this.phase = 'bout';
    this.yard.hush();
    this.audio.cue('bell', { volume: 0.12 });
    this.call('Shake hands', 'info', 1);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.clock += dt;
    if (this.phase === 'bout') this.play(dt);
    if (this.phase === 'after' && (this.wait -= dt) <= 0) this.leave();
    if ((this.frameIn -= dt) <= 0) {
      this.frameIn = DRAWN;
      this.draw();
    }
    this.tell();
  }

  private play(dt: number): void {
    const { bout } = this;
    bout.step(dt, { ...this.moves, breathe: this.breathing });
    this.moves = { ...STILL };
    for (const moment of bout.moments.splice(0)) REACTIONS[moment]?.(this);
    if (bout.over) this.stop();
  }

  // --- What each moment feels like ---

  get sounds(): Minigame['audio'] {
    return this.audio;
  }

  call(text: string, tone: Tone, seconds: number): void {
    this.shout = { text, tone, until: this.clock + seconds };
  }

  hit(size: number): void {
    this.shake = 1;
    this.cameras.main.shake(140, size);
  }

  grit(count: number, x = 0): void {
    this.yard.dust.explode(count, x, -3);
  }

  shed(): void {
    this.yard.sweat.explode(5, 0, -96);
  }

  coach(words: string): void {
    this.yard.say(about(words, this.him), COACH.x, COACH.y, 1.8);
  }

  /** They came to see somebody land, and do not mind who. */
  roar(): void {
    this.yard.cheer(5);
  }

  get fallen(): number {
    const { phase } = this.bout;
    return phase.is === 'throw' && phase.by === 'me' ? -64 : 64;
  }

  get losing(): boolean {
    return this.bout.phase.is === 'open' && this.bout.phase.who === 'me';
  }

  get early(): boolean {
    return this.bout.time < 14;
  }

  // --- The end ---

  private stop(): void {
    const { won } = this.bout;
    [this.phase, this.wait] = ['after', 6];
    this.audio.cue(won ? 'applause' : 'groan', { volume: 0.12 });
    if (won) this.yard.cheer(12);
    this.call(won ? 'Your bout' : about('His bout', this.him), won ? 'gold' : 'info', VERDICT);
    this.time.delayedCall(VERDICT * 1000, () => this.yard.say(won ? this.him.lost : this.him.won, APART + 40, -110, 6));
  }

  private leave(): void {
    const { won, me, them, perfect, time } = this.bout;
    this.finish({ finished: true, won, score: me.falls, extra: { against: them.falls, perfect, seconds: Math.round(time) } });
  }

  // --- Drawing ---

  private stance({ lean, low, balance, breath }: Man, way: 1 | -1): Stance {
    const strain = 1 - balance;
    return {
      x: -way * APART + Math.sin(this.clock * 1.3) * 5, way, lean, low, sway: Math.max(0, strain - 0.35) * 1.4, breath: 0.5 + 0.5 * Math.sin(this.clock * (3 + 6 * (1 - breath)) + way),
      mouth: balance < 0.3 ? 'open' : breath < 0.35 ? 'open' : Math.abs(lean) > 0.5 || low > 0.5 ? 'grit' : 'shut',
      flush: Math.max(0, 1 - breath - 0.35) * 1.2, blink: (this.clock + way) % 3.3 < 0.12, step: this.clock * 1.1 + (way > 0 ? 0 : 0.5),
    };
  }

  private draw(): void {
    const { bout, pair } = this;
    const { phase, me, them } = bout;
    this.shake *= 0.8;
    this.picture.image.setPosition(Math.round(Math.sin(this.clock * 60) * this.shake * 3), 0);
    this.picture.draw((clay) => {
      if (phase.is === 'throw') return paintThrow(clay, pair, phase.by === 'me' ? 0 : 1, Math.min(1, phase.t));
      paintGrips(clay, pair, [this.stance(me, 1), this.stance(them, -1)]);
    });
    if (me.breath < 0.4 && Math.random() < 0.12) this.yard.sweat.emitParticleAt(-APART, -100, 1);
  }

  private boards(): void {
    const { me, them } = this.bout;
    const now = `${me.falls}:${them.falls}`;
    if (now === this.shown) return;
    this.shown = now;
    this.yard.stick('pit-me', falls('YOU', me.falls, FALLS), -APART - 38, -168);
    this.yard.stick('pit-them', falls(this.him.name.replace(/^The |^Big /, '').split(' ')[0].toUpperCase(), them.falls, FALLS), APART + 38, -168);
  }

  private hint(): string {
    const { bout, phase, start } = this;
    if (phase === 'ready') return about('On his toes ← pull · on his heels → push · going low ↓ sink. ↑ throws when he sways · ↑ to begin', this.him);
    if (phase === 'after') return '↑ to shake hands';
    if (bout.phase.is === 'open') return this.losing ? bout.canHold ? 'Hold on. ← → ← →' : 'Going' : '↑ Throw';
    if (bout.idea && start.tier >= 0 && start.tier < TAUGHT) return `${about(LEANS[bout.idea.lean].say, this.him)}. ${LEANS[bout.idea.lean].key}`;
    if (bout.me.breath < 0.3) return about('Out of breath. Hold Space while he is standing still', this.him);
    return '← pull   → push   ↓ sink   ↑ throw   Space breathe';
  }

  private tell(): void {
    this.boards();
    const { bout: { me, them, phase }, clock, shout } = this;
    const words = clock < shout.until ? shout.text : '';
    const round = (value: number): number => Math.round(value * 20) / 20;
    const hint = this.hint();
    const mine = this.losing ? this.bout.holding : me.balance;
    const now = [round(mine), round(me.breath), round(them.balance), hint, words].join('|');
    if (now === this.told) return;
    this.told = now;
    this.hud({
      title: this.start.round ?? this.him.name, hint, shout: words, tone: shout.tone,
      meters: [
        { label: this.losing ? 'Hold on' : 'Your balance', value: round(mine), tone: mine < 0.35 ? 'bad' : 'good' },
        { label: 'Your breath', value: round(me.breath), tone: me.breath < 0.3 ? 'bad' : 'info' },
        { label: 'Other side', value: round(them.balance), tone: phase.is === 'open' && phase.who === 'them' ? 'bad' : 'gold' },
      ],
    });
  }
}

type Reaction = (game: BoutGame) => void;
const some = (list: readonly string[]): string => list[Math.floor(Math.random() * list.length)];
const REACTIONS: Partial<Record<Moment, Reaction>> = {
  lean: game => game.sounds.cue('tap', { volume: 0.05, rate: 0.7 }),
  feint: game => game.sounds.cue('tap', { volume: 0.05, rate: 1.1 }),
  good: (game) => {
    game.sounds.cue('grunt', { volume: 0.07 });
    game.grit(8);
    game.hit(0.0015);
  },
  perfect: (game) => {
    game.sounds.cue('grunt', { volume: 0.1, rate: 0.85 });
    game.sounds.cue('tick', { volume: 0.1 });
    game.grit(16);
    game.shed();
    game.hit(0.0035);
    game.call('Now', 'gold', 0.5);
    if (Math.random() < 0.4) game.coach(some(PRAISE));
  },
  wrong: (game) => {
    game.sounds.cue('skid', { volume: 0.06, rate: 0.8 });
    game.hit(0.003);
    game.coach(SCOLD.wrong);
  },
  hit: (game) => {
    game.sounds.cue('grunt', { volume: 0.12, rate: 0.7 });
    game.grit(12);
    game.hit(0.005);
    if (Math.random() < 0.5) game.coach(SCOLD.hit);
  },
  missed: (game) => { if (game.early) game.coach(SCOLD.missed); },
  open: (game) => {
    game.sounds.cue(game.losing ? 'groan' : 'cheer', { volume: 0.08 });
    game.call(game.losing ? 'Hold on' : 'Throw', game.losing ? 'bad' : 'gold', 1.2);
  },
  saved: (game) => {
    game.sounds.cue('cheer', { volume: 0.12 });
    game.call('Still standing', 'good', 1);
  },
  woken: (game) => {
    game.sounds.cue('cheer', { volume: 0.08, rate: 0.8 });
    game.coach(AWAKE);
  },
  throw: (game) => {
    game.sounds.cue('whoosh', { volume: 0.14, rate: 0.7 });
    game.call('', 'gold', 0);
  },
  land: (game) => {
    game.sounds.cue('crash', { volume: 0.06, rate: 0.55 });
    game.sounds.cue('dhol', { volume: 0.16 });
    game.grit(46, game.fallen);
    game.hit(0.012);
    game.roar();
  },
};
