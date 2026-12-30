import { FRIENDS, type FriendId } from '../../life/social.ts';
import { replied } from '../../life/stories/story.ts';
import type { Beat, Question, Reply } from '../../life/stories/types.ts';
import type { Neighbour } from '../../art/friends.ts';
import type { World } from '../world.ts';
import type { Cast } from './cast.ts';
import type { Signs } from './signs.ts';

/** One line, and who says it: a friend, Aman, or nobody. */
interface Line { by: FriendId | 'me' | '*'; text: string }

/** Long enough to read, and no longer. */
const reading = (text: string): number => Math.min(9500, 1500 + text.length * 48);
const SETTLE = 160;
/** The key that began it must not skip its first line. */
const HANDS_OFF = 250;
const NEXT = ['keydown-E', 'keydown-ENTER'] as const;

const isQuestion = (beat: Beat): beat is Question => typeof beat === 'object' && 'ask' in beat;

/** People saying things one after another, with a question now and then. E hurries them along. */
export class Telling {
  private readonly world: World;
  private readonly cast: Cast;
  private readonly signs: Signs;
  /** Takes what is being said off the stage. */
  private stop: (() => void) | null = null;
  /** The scene between the black bars, by its title. */
  private stage: string | null = null;

  constructor(world: World, cast: Cast, signs: Signs) {
    this.world = world;
    this.cast = cast;
    this.signs = signs;
  }

  /** A whole scene, between the bars of a cinema. */
  perform(title: string, host: FriendId, beats: readonly Beat[], then: () => void): void {
    if (!beats.length) return then();
    this.stage = title;
    this.caption('');
    this.tell(host, beats, () => {
      this.clear();
      then();
    });
  }

  private clear(): void {
    if (this.stage === null) return;
    this.stage = null;
    this.world.hud({ type: 'scene', scene: null });
  }

  private caption(text: string, asks = false): void {
    if (this.stage !== null) this.world.hud({ type: 'scene', scene: { title: this.stage, text, asks } });
  }

  /** From the first beat to the last. */
  private tell(host: FriendId, beats: readonly Beat[], then: () => void, asked = 0): void {
    const at = beats.findIndex(isQuestion);
    const lines = (at < 0 ? beats : beats.slice(0, at)).flatMap(beat => this.linesOf(host, beat));
    if (at < 0) return this.say(lines, then);
    const question = beats[at] as Question;
    this.say(lines, () => this.ask(host, question.ask, question.replies, answer => {
      this.world.apply(state => replied(state, host, asked, answer, question.replies[answer]));
      this.answer(host, question.replies[answer], () => this.tell(host, beats.slice(at + 1), then, asked + 1));
    }));
  }

  private linesOf(host: FriendId, beat: Beat): Line[] {
    if (typeof beat === 'string') return [{ by: host, text: beat }];
    return Object.entries(beat).map(([by, text]) => ({ by: by as Line['by'], text: text as string }));
  }

  /** They hear his answer, make a face, and answer back. */
  answer(id: FriendId, [, words, liking]: Reply, then: () => void): void {
    this.world.audio.cue(liking === 2 ? 'pop' : 'tap');
    this.signs.react(id as Neighbour, liking === 2 ? 'heart' : liking === 1 ? 'talk' : 'cross');
    this.say([{ by: id, text: words }], then);
  }

  ask(id: FriendId, title: string, replies: readonly Reply[], choose: (answer: number) => void): void {
    this.caption('', true);
    this.world.menu({ title, options: replies.map(([label], i) => ({ id: String(i), label })) }, answer => choose(Number(answer)),
      { cancel: null, from: { at: this.cast.headOf(id), speaker: FRIENDS[id] } });
  }

  say(lines: readonly Line[], then: () => void): void {
    if (!lines.length) return then();
    const { world, world: { scene: { time, input } } } = this;
    let at = -1;
    let timer: Phaser.Time.TimerEvent | null = null;
    const hurry = ({ repeat }: KeyboardEvent): void => { if (!repeat) next(); };
    const listening = time.delayedCall(HANDS_OFF, () => { for (const key of NEXT) input.keyboard?.on(key, hurry); });
    const stop = this.stop = (): void => {
      timer?.remove();
      listening.remove();
      for (const key of NEXT) input.keyboard?.off(key, hurry);
    };
    const end = (): void => {
      this.stop = null;
      world.occupy(false);
      then();
    };
    const next = (): void => {
      const line = lines[++at];
      timer?.remove();
      if (line) {
        this.voice(line);
        timer = time.delayedCall(reading(line.text), next);
        return;
      }
      stop();
      // The key that ends the last line must not also answer the question that follows.
      timer = time.delayedCall(SETTLE, end);
    };
    world.occupy(true);
    next();
  }

  /** What nobody says stands below the picture while a scene is on, and over his head otherwise. */
  private voice({ by, text }: Line): void {
    const { world } = this;
    if (by === '*' && this.stage !== null) {
      world.speak('', 1);
      return this.caption(text);
    }
    this.caption('');
    if (by === 'me' || by === '*') world.speak(text, reading(text));
    else world.shout(text, this.cast.headOf(by), FRIENDS[by], reading(text));
  }

  /** Whoever was talking stops in the middle of the sentence, and nothing comes of it. */
  halt(): void {
    this.clear();
    if (!this.stop) return;
    this.stop();
    this.stop = null;
    this.world.occupy(false);
  }

  destroy(): void {
    this.stop?.();
    this.clear();
  }
}
