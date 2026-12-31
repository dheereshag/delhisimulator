import type { Occasion } from '../art/dating/wardrobe.ts';
import type { MinigameView } from '../bridge.ts';
import { womanOf } from '../life/dating/people.ts';
import { gapOf } from '../life/dating/feelings.ts';
import { line, type Beat, type Script } from '../life/dating/script.ts';
import { bondOf, type WomanId } from '../life/dating/state.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { ACTS } from './date/acts/index.ts';
import { DateStage, type Act, type Ending } from './date/stage.ts';
import { Talker } from './date/talker.ts';

/** What the scene is told. Without `who` he is on his own, and `part` is where a wedding is taken up again. */
export interface DateOptions { script: Script; who: WomanId | null; occasion: Occasion; part?: number }

/** Seconds a word stays, seconds to enjoy how something went, seconds in which Esc has to be meant, and until the window has stopped moving. */
const [SHOUTS, ADMIRES, SURE, STILL] = [1.1, 2.1, 3, 0.3];
const GIVEN_UP = 0.25;

/** A whole evening: people talking at a table, and what they do in between. */
export class DateScene extends Minigame {
  private stage!: DateStage;
  private act: Act | null = null;
  private talker: Talker | null = null;
  private script!: Script;
  private part = 0;
  private outcome: Record<string, number> = {};
  private played: number[] = [];
  private verdict: Beat[] = [];
  private word: Pick<MinigameView, 'shout' | 'tone'> = {};
  private wordUntil = 0;
  private leaveUntil = 0;
  private refitAt = Infinity;
  private ended = false;
  private shown = '';

  constructor() { super('date'); }

  protected begin(): void {
    const { script, who, occasion, part = 0 } = this.options as unknown as DateOptions;
    Object.assign(this, { act: null, talker: null, script, part, outcome: {}, played: [], verdict: [], word: {}, wordUntil: 0, leaveUntil: 0, refitAt: Infinity, ended: false, shown: '' });
    this.cameras.main.setBackgroundColor(0x1b1626).setRoundPixels(true);
    this.stage = new DateStage(this, this.audio, this.state, script.place, who, occasion, ending => this.close(ending), (words, tone) => this.shout(words, tone));
    this.seat();
    this.press('W UP', () => this.talker?.move(-1));
    this.press('S DOWN', () => this.talker?.move(1));
    this.press('E SPACE ENTER', () => this.talker?.press());
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((key, i) => this.press(key, () => this.talker?.choose(i)));
    this.scale.on('resize', this.resized, this);
    this.events.once('shutdown', () => this.leave());
    this.play();
  }

  /** As close to each other as they are. */
  private seat(): void {
    const { who } = this.options as unknown as DateOptions;
    if (who) this.stage.sit(gapOf(bondOf(this.state, who)));
  }

  private resized(): void { this.refitAt = this.stage.clock + STILL; }

  /** Everything is laid out again for the new window, and a game that was going on begins again. */
  private refit(): void {
    this.refitAt = Infinity;
    this.stage.refit();
    this.seat();
    if (this.act && !this.ended) this.play();
  }

  private leave(): void {
    this.scale.off('resize', this.resized, this);
    this.bridge.emit({ type: 'talk', view: null });
    this.audio.quiet();
  }

  /** What she says about it, as soon as they are sitting down again. */
  private reaction(quality: number): Beat[] {
    const part = this.script.parts[this.part];
    if (!('act' in part) || !part.after) return [];
    return [line(part.after[quality > 0.7 ? 'well' : quality > 0.4 ? 'fine' : 'badly'])];
  }

  /** The next part, or home. */
  private play(): void {
    const part = this.script.parts[this.part];
    if (!part) return this.finish({ finished: true, won: true, score: Math.round(this.quality * 100), extra: this.extra });
    this.ended = false;
    if ('act' in part) {
      this.act = new ACTS[part.act](this.stage);
      if (part.hint) this.stage.say(part.hint, this.scale.width / 2, 74, 3);
      return;
    }
    const { who } = this.options as unknown as DateOptions;
    const voices = { her: who ? womanOf(who).name : '', me: this.state.life.body.name, color: this.stage.clothes?.top ?? '#8a7a6a', pitch: who ? womanOf(who).voice : 1 };
    this.talker = new Talker([...this.verdict.splice(0), ...part.talk], this.stage, this.bridge, this.audio, voices, (key, value) => { this.outcome[key] = value; }, () => this.next());
  }

  private next(): void {
    this.talker = null;
    this.part++;
    const [before, after] = [this.script.parts[this.part - 1], this.script.parts[this.part]];
    if (!after || 'talk' in before && 'talk' in after) return this.play();
    // Between sitting and doing there is a moment of dark.
    this.cameras.main.fadeOut(200, 27, 22, 38);
    this.time.delayedCall(220, () => {
      this.act = null;
      this.stage.clear();
      this.seat();
      this.cameras.main.fadeIn(260, 27, 22, 38);
      this.play();
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stage.step(dt);
    this.talker?.update(dt);
    if (!this.ended) this.act?.update(dt);
    if (this.stage.clock > this.refitAt) this.refit();
    if (this.stage.clock > this.wordUntil) this.word = {};
    const view = { ...(this.act?.view() ?? { title: this.script.title }), ...this.word };
    const key = JSON.stringify(view);
    if (key !== this.shown) this.hud(view);
    this.shown = key;
  }

  private shout(shout: string, tone: MinigameView['tone']): void {
    this.word = { shout, tone };
    this.wordUntil = this.stage.clock + SHOUTS;
  }

  private close({ quality, words }: Ending): void {
    if (this.ended) return;
    this.ended = true;
    this.played.push(quality);
    this.stage.hush();
    this.verdict = this.reaction(quality);
    this.shout(words, quality > 0.7 ? 'gold' : quality > 0.4 ? 'good' : 'info');
    this.wordUntil += ADMIRES - SHOUTS;
    for (const actor of [this.stage.him, this.stage.her]) if (actor) actor.face = quality > 0.4 ? 'smile' : 'laugh';
    this.time.delayedCall(ADMIRES * 1000, () => this.next());
  }

  private get quality(): number { return this.played.length ? this.played.reduce((sum, one) => sum + one, 0) / this.played.length : 1; }
  private get extra(): Record<string, number> { return { ...this.outcome, ...(this.played.length ? { act: this.quality } : {}), part: this.part }; }

  /** Esc gives up a game, and only then the evening, and only when it is pressed twice. */
  protected finish(result: MinigameResult): void {
    if (result.finished) return super.finish(result);
    if (this.act) return this.close({ quality: GIVEN_UP, words: 'Something else, then' });
    if (this.stage.clock > this.leaveUntil) {
      this.leaveUntil = this.stage.clock + SURE;
      return this.shout('Esc again to walk out', 'bad');
    }
    super.finish({ ...result, extra: this.extra });
  }
}
