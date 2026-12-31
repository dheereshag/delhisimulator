import type { MinigameView } from '../bridge.ts';
import type { TripId } from '../life/outings/places.ts';
import { Minigame, type MinigameResult } from './base.ts';
import type { ActId } from './outing/act.ts';
import { ACTS } from './outing/acts/index.ts';
import { ActStage, type Act, type Ending } from './outing/stage.ts';

/** Seconds a word stays on the screen, and seconds to look at what one has done. */
const SHOUTS = 1.1;
const ADMIRES = 2.3;

/** Nine things that take both hands, in five places. Which one is in the options, as `act` and `place`. */
export class Outing extends Minigame {
  private act!: Act;
  private stage!: ActStage;
  private ending: Ending | null = null;
  private word: Pick<MinigameView, 'shout' | 'tone'> = {};
  private wordUntil = 0;
  private shown = '';

  constructor() {
    super('outing');
  }

  protected begin(): void {
    Object.assign(this, { ending: null, word: {}, wordUntil: 0, shown: '' });
    this.cameras.main.setBackgroundColor(0x2a2430).setRoundPixels(true);
    const { act, place } = this.options as { act: ActId; place: TripId };
    this.stage = new ActStage(this, this.audio, this.state, this.options, place, (keys, run) => this.press(keys, () => { if (!this.ending) run(); }), ending => this.close(ending), (shout, tone) => this.shout(shout, tone));
    this.act = new ACTS[act](this.stage);
    this.events.once('shutdown', () => this.audio.quiet());
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stage.step(dt);
    this.act.update(dt);
    if (this.stage.clock > this.wordUntil) this.word = {};
    const view = { ...this.act.view(), ...this.word };
    const key = JSON.stringify(view);
    if (key === this.shown) return;
    this.shown = key;
    this.hud(view);
  }

  private shout(shout: string, tone: MinigameView['tone']): void {
    this.word = { shout, tone };
    this.wordUntil = this.stage.clock + SHOUTS;
  }

  private close(ending: Ending): void {
    if (this.ending) return;
    this.ending = ending;
    this.shout(ending.words, ending.quality > 0.7 ? 'gold' : ending.quality > 0.4 ? 'good' : 'info');
    this.wordUntil += ADMIRES;
    this.audio.cue(ending.quality > 0.4 ? 'applause' : 'groan', { volume: 0.09 });
    this.time.delayedCall(ADMIRES * 1000, () => this.finish({ finished: true, won: true, score: ending.score }));
  }

  /** Once it is over it counts, also for whoever does not wait for the applause. */
  protected finish(result: MinigameResult): void {
    const { ending } = this;
    if (!ending) return super.finish({ ...result, extra: { quality: 0 } });
    super.finish({ finished: true, won: ending.quality > 0.55, score: ending.score, extra: { quality: ending.quality } });
  }
}
