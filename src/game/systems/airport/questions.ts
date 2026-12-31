import type { Question } from '../../life/flights/questions.ts';
import type { Point, World } from '../world.ts';

/** Questions with a clock on them, asked by somebody with a queue behind him. */
export class Asking {
  private at = 0;
  private wrong = 0;
  private left = 0;
  private shown = -1;
  private open = false;
  private over = false;
  /** He is being told what was wrong with it. */
  private waiting = false;

  constructor(private readonly world: World, private readonly who: { at: Point; name: string }, private readonly list: readonly Question[], private readonly seconds: number, private readonly then: (wrong: number) => void) {
    this.ask();
  }

  private again(): void {
    if (this.over) return;
    this.waiting = false;
    this.world.occupy(false);
    this.ask();
  }

  /** Escape is an answer too. If it were not, it would open the settings and stop the clock. */
  private ask(): void {
    const { world, who, list, at } = this;
    const question = list[at];
    if (!question) return this.end();
    this.left = this.seconds;
    this.open = true;
    world.menu({ title: question.text, options: question.options.map((label, i) => ({ id: String(i), label, icon: 'next' })) }, id => this.answer(Number(id) === question.right), { cancel: 'Say nothing', onCancel: () => this.answer(false), from: { at: who.at, speaker: who.name } });
  }

  private answer(right: boolean): void {
    if (!this.open) return;
    const { world, who, list } = this;
    const { wrong } = list[this.at++];
    this.open = false;
    world.audio.cue(right ? 'tick' : 'error', { volume: 0.08 });
    if (right) return this.ask();
    this.wrong++;
    world.shout(wrong, who.at, who.name, 2600);
    world.occupy(true);
    this.waiting = true;
    world.scene.time.delayedCall(1900, () => this.again());
  }

  private end(): void {
    this.destroy();
    this.then(this.wrong);
  }

  update(dt: number): void {
    // The clock only runs while a question is on the table.
    if (!this.open || !this.world.state.menu) return;
    this.left -= dt;
    this.count();
    if (this.left <= 0) this.silence();
  }

  /** He has said nothing for so long that the question is taken back. */
  private silence(): void {
    this.world.apply(state => ({ ...state, menu: null }));
    this.answer(false);
  }

  private count(): void {
    const shown = this.at * 100 + Math.ceil(this.left * 4);
    if (shown === this.shown) return;
    this.shown = shown;
    this.world.track('fly-question', { title: this.list.length > 1 ? `Question ${this.at + 1} of ${this.list.length}` : 'He is waiting', detail: 'The people behind you are breathing', progress: Math.max(0, this.left / this.seconds), tone: this.left < 2.5 ? 'bad' : 'info', icon: 'fly-pass', order: 0 });
  }

  destroy(): void {
    this.over = true;
    if (this.waiting) this.world.occupy(false);
    this.world.track('fly-question', null);
  }
}
