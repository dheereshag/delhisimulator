import type { AudioEngine } from '../../audio.ts';
import type { GameBridge } from '../../bridge.ts';
import { isAsk, isQuiet, type Beat, type FaceMood, type Line, type TalkView } from '../../life/dating/script.ts';
import type { DateStage } from './stage.ts';

export interface Voices { her: string; me: string; color: string; pitch: number }
const MINE = '#5a8fb0';
const OTHER = '#8a7a6a';
/** Where she looks while she makes that face, in radians away from him. */
const LOOKS: Partial<Record<FaceMood, number>> = { away: 0.75, down: 0.2, cross: 0.4 };
/** Keys that arrive sooner than this after a line were meant for the one before it. */
const SOON = 0.16;

/** Goes through what is said, a beat at a time, and writes down what he answers. */
export class Talker {
  private readonly queue: Beat[];
  private beat: Beat | null = null;
  private at = 0;
  private since = 0;
  private blip = 0;

  constructor(
    beats: readonly Beat[], private readonly stage: DateStage, private readonly bridge: GameBridge, private readonly audio: AudioEngine,
    private readonly voices: Voices, private readonly answered: (key: string, value: number) => void, private readonly done: () => void,
  ) {
    this.queue = [...beats];
    this.next();
  }

  private next(): void {
    this.beat = this.queue.shift() ?? null;
    this.at = 0;
    this.since = 0;
    if (!this.beat) {
      this.bridge.emit({ type: 'talk', view: null });
      return this.done();
    }
    if (isQuiet(this.beat)) this.hush();
    else this.act(isAsk(this.beat) ? this.beat.line : this.beat);
    this.show();
  }

  /** Nobody talks, and they look at the same thing. */
  private hush(): void {
    const { him, her } = this.stage;
    this.stage.nearer();
    for (const actor of [him, her]) if (actor) Object.assign(actor, { face: 'calm', talking: 0, toward: { yaw: 0.1, look: 0, nod: -1 } });
  }

  private act({ who, text, face }: Line): void {
    const { him, her } = this.stage;
    const long = Math.min(2.6, text.length * 0.032);
    him.toward = { yaw: 0.35, look: who === 'other' ? -0.4 : her ? 0.15 : 0, nod: 0 };
    if (her) her.toward = { yaw: -0.35 + (LOOKS[face ?? 'calm'] ?? 0), look: who === 'other' ? 0.4 : 0, nod: face === 'down' ? 3 : 0 };
    if (who === 'her' && her) {
      her.face = face ?? 'calm';
      him.face = face === 'laugh' ? 'smile' : 'calm';
    }
    him.talking = who === 'me' ? long : 0;
    if (her) her.talking = who === 'her' ? long : 0;
    this.blip = who === 'note' ? 0 : long;
  }

  private get options(): string[] { return this.beat && isAsk(this.beat) ? this.beat.replies.map(({ label }) => label) : []; }

  private show(): void {
    const { beat, voices } = this;
    if (!beat) return;
    const quiet = isQuiet(beat) ? Math.max(0, 1 - this.since / beat.quiet) : undefined;
    const said: Line = isQuiet(beat) ? { who: 'note', text: beat.text } : isAsk(beat) ? beat.line : beat;
    const speaker: Record<Line['who'], [string, string]> = { her: [voices.her, voices.color], me: [voices.me, MINE], other: [said.name ?? '', OTHER], note: ['', OTHER] };
    const [name, color] = speaker[said.who];
    const view: TalkView = { who: said.who, name, color, text: said.text, options: this.options, at: this.at, quiet, choose: index => this.choose(index) };
    this.bridge.emit({ type: 'talk', view });
  }

  update(dt: number): void {
    const { beat } = this;
    if (!beat) return;
    this.since += dt;
    if (this.blip > 0) this.murmur(dt);
    if (!isQuiet(beat)) return;
    if (this.since >= beat.quiet) {
      this.answered('quiet', 1);
      if (this.stage.her) this.stage.her.face = 'warm';
      return this.next();
    }
    this.show();
  }

  /** A soft note now and then under the words, lower for him. */
  private murmur(dt: number): void {
    const before = Math.floor(this.blip * 7);
    this.blip -= dt;
    if (Math.floor(this.blip * 7) === before || !this.beat || isQuiet(this.beat)) return;
    const { who } = isAsk(this.beat) ? this.beat.line : this.beat;
    this.audio.cue('tick', { volume: 0.025, rate: (who === 'her' ? this.voices.pitch : 0.62) * (0.94 + Math.random() * 0.12) });
  }

  move(by: number): void {
    const { length } = this.options;
    if (!length) return;
    this.at = (this.at + by + length) % length;
    this.audio.cue('tick', { volume: 0.03 });
    this.show();
  }

  press(): void { this.choose(this.at); }

  /** Goes on, or gives that answer. Saying anything into a silence ends it. */
  choose(index: number): void {
    const { beat } = this;
    if (!beat || this.since < SOON) return;
    if (isAsk(beat)) {
      const reply = beat.replies[index];
      if (!reply) return;
      this.answered('ask:' + beat.id, index);
      this.queue.unshift(...reply.answer);
      this.audio.cue('tap', { volume: 0.06 });
    }
    this.next();
  }
}
