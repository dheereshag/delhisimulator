import type Phaser from 'phaser';
import type { Beat, Reply } from '../../life/outings/letter.ts';
import type { Point, World } from '../world.ts';

/** Long enough to read, and no longer. */
const reading = (text: string): number => Math.min(9500, 1500 + text.length * 48);
const SETTLE = 160;

export interface Voice { name: string; at: Point }
interface Line { by: Voice | 'me' | 'nobody'; text: string }

type Question = { ask: string; replies: readonly Reply[] };
const isQuestion = (beat: Beat): beat is Question => typeof beat === 'object' && 'ask' in beat;

/** Somebody telling something, with a question now and then. E hurries them along. */
export class Teller {
  private stop: (() => void) | null = null;
  private telling = false;

  constructor(private readonly world: World) {}

  /** `host` speaks unless a line starts with one of the `others` and a colon. */
  tell(beats: readonly Beat[], host: Voice, then: () => void, others: readonly Voice[] = []): void {
    const at = beats.findIndex(isQuestion);
    const lines = (at < 0 ? beats : beats.slice(0, at)).map(beat => this.line(beat, host, others));
    if (at < 0) return this.say(lines, then);
    const { ask, replies } = beats[at] as Question;
    this.say(lines, () => this.world.menu({ title: ask, options: replies.map(([label], i) => ({ id: String(i), label })) }, (id) => {
      this.world.audio.cue('tap');
      this.say([{ by: host, text: replies[Number(id)][1] }], () => this.tell(beats.slice(at + 1), host, then, others));
    }, { cancel: null, from: { at: host.at, speaker: host.name } }));
  }

  private line(beat: Beat, host: Voice, others: readonly Voice[]): Line {
    if (typeof beat === 'object') return 'me' in beat ? { by: 'me', text: beat.me } : { by: 'nobody', text: (beat as { '*': string })['*'] };
    const other = others.find(({ name }) => beat.startsWith(name + ': '));
    return other ? { by: other, text: beat.slice(other.name.length + 2) } : { by: host, text: beat };
  }

  private say(lines: readonly Line[], then: () => void): void {
    if (!lines.length) return then();
    const { world, world: { scene: { time, input } } } = this;
    this.stop?.();
    let at = -1;
    let timer: Phaser.Time.TimerEvent | null = null;
    const hurry = ({ repeat }: KeyboardEvent): void => { if (!repeat) next(); };
    const stop = (): void => {
      at = lines.length;
      timer?.remove();
      input.keyboard?.off('keydown-E', hurry);
    };
    this.stop = stop;
    const next = (): void => {
      timer?.remove();
      const line = lines[++at];
      if (line) {
        this.voice(line);
        timer = time.delayedCall(reading(line.text), next);
        return;
      }
      stop();
      this.stop = null;
      // The key that ends the last line must not also answer the question that follows.
      time.delayedCall(SETTLE, () => {
        if (!this.telling) return;
        this.telling = false;
        world.occupy(false);
        then();
      });
    };
    this.telling = true;
    world.occupy(true);
    // The key that began it must not skip its first line.
    time.delayedCall(250, () => { if (this.telling && at < lines.length) input.keyboard?.on('keydown-E', hurry); });
    next();
  }

  private voice({ by, text }: Line): void {
    if (typeof by === 'string') this.world.speak(text, reading(text));
    else this.world.shout(text, by.at, by.name, reading(text));
  }

  /** If he faints in the middle of a story, he must be able to move when he wakes up. */
  destroy(): void {
    this.stop?.();
    if (this.telling) this.world.occupy(false);
    this.telling = false;
  }
}
