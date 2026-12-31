import { applyEffects } from '../../../life/effects.ts';
import { onGoOn } from '../../office/script.ts';
import { POSE } from '../../../art/landmarks/folk.ts';
import type { Aboard, Beat } from './beat.ts';

const ROUNDS = 3;
const SLOW = 1.1;

/** What makes him lift his elbow, and how one can see it. Two of them only look like it. */
const SIGNS = [
  { words: 'Ha-tschoo!', real: true }, { words: 'Mmh.', real: false }, { words: 'Where are my glasses…', real: true },
  { words: 'In my day the seats were wider.', real: false }, { words: 'Aah, there is the button.', real: true },
] as const;

/** One armrest, two men. Whoever moves first when the other one has to scratch himself has won it as far as the sea. */
export class Armrest implements Beat {
  private readonly deaf: () => void;
  private wait = 1.6;
  private open = 0;
  private at: number;
  private won = 0;
  private lost = 0;
  private over = false;

  constructor(private readonly aboard: Aboard, private readonly done: () => void) {
    const { world } = aboard;
    this.at = world.state.day % SIGNS.length;
    world.speak('He has the armrest. I have an elbow without a home. When he lifts his arm: E.', 3600);
    this.wait = 3.4;
    this.deaf = onGoOn(world, ({ repeat }) => { if (!repeat) this.press(); });
    this.show();
  }

  private show(): void {
    this.aboard.world.track('fly-beat', { title: 'The armrest', detail: `Mine ${this.won}, his ${this.lost}. E when he really lifts his arm`, progress: this.won / (this.won + this.lost || 1), icon: 'fly-seat', order: 0 });
  }

  private press(): void {
    if (this.over || this.wait > 2.6) return;
    const real = this.open > 0 && SIGNS[this.at % SIGNS.length].real;
    this.score(real, real ? 'Mine.' : 'Too early. Our arms touched. We both looked at the ceiling.');
  }

  private score(good: boolean, words: string): void {
    const { world, neighbour } = this.aboard;
    if (good) this.won++;
    else this.lost++;
    world.audio.cue(good ? 'pop' : 'error', { volume: 0.08 });
    world.speak(words, 1500);
    neighbour.pose(POSE.sit);
    this.open = 0;
    this.wait = 1.7;
    this.at++;
    this.show();
    if (this.won + this.lost >= ROUNDS) this.end();
  }

  update(dt: number): void {
    if (this.over) return;
    if (this.open > 0) {
      this.open -= dt;
      if (this.open > 0) return;
      if (SIGNS[this.at % SIGNS.length].real) return this.score(false, 'Down again, like a level crossing.');
      this.aboard.neighbour.pose(POSE.sit);
      this.wait = 1.1;
      this.at++;
      return;
    }
    this.wait -= dt;
    if (this.wait <= 0) this.sign();
  }

  private sign(): void {
    const { world, neighbour, beside } = this.aboard;
    const { words, real } = SIGNS[this.at % SIGNS.length];
    this.open = SLOW;
    if (real) neighbour.pose(POSE.eat);
    world.shout(words, neighbour, beside, 1300);
  }

  private end(): void {
    const { world } = this.aboard;
    const won = this.won > this.lost;
    this.destroy();
    world.apply(state => applyEffects(state, won ? { fun: 5, energy: 3 } : { fun: -2 }));
    world.scene.time.delayedCall(1700, () => {
      world.speak(won ? 'It is a very small piece of plastic. I have seldom been so happy with anything that I own.' : 'He sleeps now, on both armrests, like a king with two countries.', 3600);
      this.done();
    });
  }

  destroy(): void {
    this.over = true;
    this.deaf();
    this.aboard.world.track('fly-beat', null);
  }
}
