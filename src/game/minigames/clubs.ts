import type { Lifter } from '../art/gym/body.ts';
import { CLUBBER, paintClubs } from '../art/treats/pit.ts';
import type { Tone } from '../bridge.ts';
import { Minigame } from './base.ts';
import { Clubs, DROPS, GOAL, type Beat, type Side } from './pit/clubs.ts';
import { COACH, inTheRing, Moving, yardOf, type Place } from './pit/yard.ts';

const DRAWN = 1 / 30;
const TEMPO = ['Slower. Slower! Heavy things are not in a hurry.', 'Now quick. Like you owe somebody money.', 'And slow. Feel the wood.', 'Last ones. I want to hear the air.'];
const MISSED = ['It goes behind your head, not through it.', 'You pulled. It was not there.', 'The club is older than you. Follow it.', 'Put them down. Tomorrow they will have forgiven you.'];

/** Forty circles with two clubs of eleven kilos, one hand after the other. */
export class ClubGame extends Minigame {
  private clubs!: Clubs;
  private who!: Lifter;
  private yard!: Place;
  private picture!: Moving;
  private phase: 'ready' | 'going' | 'after' = 'ready';
  private pressed: Side[] = [];
  private clock = 0;
  private frameIn = 0;
  private wait = 0;
  private told = '';
  private shout: { text: string; tone: Tone; until: number } = { text: '', tone: 'gold', until: 0 };

  constructor() {
    super('clubs');
  }

  protected begin(): void {
    const { ease: slack } = this.options as { ease: number };
    this.clubs = new Clubs({ ease: slack });
    Object.assign(this, { phase: 'ready', pressed: [], clock: 0, frameIn: 0, wait: 0, told: '', shout: { text: '', tone: 'gold', until: 0 } });
    this.who = inTheRing(this.state);
    this.yard = yardOf(this, this.state, ['coach', 'chotu', 'deepak']);
    this.picture = new Moving(this, 'pit-clubs', CLUBBER);
    this.picture.image.setDepth(10);
    this.press('LEFT A', () => this.pull('left'));
    this.press('RIGHT D', () => this.pull('right'));
    this.press('UP W SPACE ENTER E', () => this.on());
    this.input.on('pointerdown', ({ worldX }: { worldX: number }) => this.pull(worldX < 0 ? 'left' : 'right'));
    this.audio.bed('birds', 0.06);
    this.events.once('shutdown', () => this.audio.quiet());
    this.yard.say('Pull each one when it hangs behind your head. Left hand, right hand. Do not look for it. Listen.', COACH.x, COACH.y, 30);
  }

  protected score(): number {
    return this.clubs?.circles ?? 0;
  }

  private pull(side: Side): void {
    if (this.phase === 'going') this.pressed.push(side);
    else this.on();
  }

  private on(): void {
    if (this.phase === 'going') return;
    if (this.phase === 'after') return this.leave();
    this.phase = 'going';
    this.yard.hush();
    this.audio.cue('bell', { volume: 0.1 });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.clock += dt;
    if (this.phase === 'going') this.swing(dt);
    if (this.phase === 'after' && (this.wait -= dt) <= 0) this.leave();
    if ((this.frameIn -= dt) <= 0) {
      this.frameIn = DRAWN;
      this.draw();
    }
    this.tell();
  }

  private swing(dt: number): void {
    const half = Math.floor(this.clubs.turn * 2);
    this.clubs.step(dt, this.pressed.splice(0));
    // The air at the top of every circle is the metronome.
    if (Math.floor(this.clubs.turn * 2) !== half) this.audio.cue('whoosh', { volume: 0.07, rate: 0.75 + 0.3 * (half % 2) });
    for (const { beat, side } of this.clubs.beats.splice(0)) this.react(beat, side);
  }

  private react(beat: Beat, side: Side): void {
    const x = side === 'left' ? -26 : 26;
    if (beat === 'perfect' || beat === 'good') {
      this.audio.cue('clank', { volume: beat === 'perfect' ? 0.09 : 0.04, rate: side === 'left' ? 0.6 : 0.68 });
      if (beat === 'perfect') this.yard.dust.explode(4, x, -1);
      return;
    }
    if (beat === 'miss') return this.miss();
    if (beat === 'tempo') return this.yard.say(TEMPO[(this.clubs.circles / 10 - 1) % TEMPO.length], COACH.x, COACH.y, 2.4);
    this.stop();
  }

  private miss(): void {
    this.audio.cue('grunt', { volume: 0.1 });
    this.cameras.main.shake(120, 0.004);
    this.yard.say(MISSED[Math.min(MISSED.length, this.clubs.drops) - 1], COACH.x, COACH.y, 2.2);
  }

  private stop(): void {
    const { circles, form } = this.clubs;
    [this.phase, this.wait] = ['after', 5];
    const whole = circles >= GOAL;
    this.audio.cue(whole ? 'applause' : 'groan', { volume: 0.1 });
    this.shout = { text: whole ? form > 0.9 ? 'Like wood and water' : 'Forty circles' : `${circles} circles`, tone: whole ? 'gold' : 'info', until: this.clock + 4 };
    if (whole) this.yard.say('Good. Now put them back where they live.', COACH.x, COACH.y, 5);
  }

  private leave(): void {
    const { circles, form, best } = this.clubs;
    this.finish({ finished: true, won: circles >= GOAL, score: circles, extra: { form: Math.round(form * 100), best } });
  }

  private draw(): void {
    const { turn, wobble, circles } = this.clubs;
    const strain = 0.2 + 0.7 * circles / GOAL;
    // The moment comes a quarter turn into each half, and that is where the club hangs.
    this.picture.draw(clay => paintClubs(clay, this.who, {
      turn: turn - 0.25, wobble, breath: 0.5 + 0.5 * Math.sin(turn * Math.PI * 2), strain: this.phase === 'ready' ? 0 : strain, blink: this.clock % 3.7 < 0.12,
    }));
    if (this.phase === 'going' && Math.random() < strain * 0.12) this.yard.sweat.emitParticleAt(-8 + Math.random() * 16, -110, 1);
  }

  private tell(): void {
    const { circles, drops, streak, near, next } = this.clubs;
    const words = this.clock < this.shout.until ? this.shout.text : '';
    // Shown for the first circles only. After that it is in his hands.
    const cue = circles < 8 && near > 0.22 && near < 0.72 ? next === 'left' ? '←' : '→' : 'and';
    const hint = this.phase === 'ready' ? '← for the left hand, → for the right, one after the other · ↑ to begin' : this.phase === 'after' ? '↑ to put them down' : circles < 8 ? cue : '← → ← →';
    const now = [circles, drops, hint, words].join('|');
    if (now === this.told) return;
    this.told = now;
    this.hud({ title: 'The clubs', stats: [['Circles', `${circles} of ${GOAL}`], ['In a row', String(streak)], ['Lost', `${drops} of ${DROPS}`]], hint, shout: words, tone: this.shout.tone });
  }
}
