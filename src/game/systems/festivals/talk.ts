import type { Point } from '../world.ts';
import type { Act, Party } from './party.ts';

/** His own words are plain. Anybody else's come with a name, and a place to hang over. */
export type Line = string | readonly [speaker: string, words: string];

/** Where words hang: over one place, or over whoever says them. */
export type Heads = Point | Readonly<Record<string, Point>> | null;
const headOf = (heads: Heads, who: string): Point | undefined => heads && 'x' in heads ? heads as Point : heads?.[who];

const readingTime = (words: string): number => 1.5 + words.length * 0.045;

/** Several lines, one after the other. E goes on to the next one. */
export class Talk implements Act {
  private left = 0;
  private next = 0;

  constructor(private readonly party: Party, private readonly lines: readonly Line[], private readonly heads: Heads, private readonly done: () => void) {
    party.world.occupy(true);
    party.world.scene.input.keyboard!.on('keydown-E', this.hurry, this);
  }

  private readonly hurry = (event: KeyboardEvent): void => {
    if (!event.repeat && this.next) this.left = 0;
  };

  update(dt: number): void {
    if ((this.left -= dt) > 0) return;
    const line = this.lines[this.next++];
    if (!line) {
      this.party.end();
      return this.done();
    }
    const { world } = this.party;
    const words = typeof line === 'string' ? line : line[1];
    this.left = readingTime(words);
    if (typeof line === 'string') return world.speak(words, this.left * 1000);
    const { x, y } = headOf(this.heads, line[0]) ?? world.player;
    world.shout(words, { x, y: y - 26 }, line[0], this.left * 1000);
  }

  stop(): void {
    this.party.world.scene.input.keyboard!.off('keydown-E', this.hurry, this);
    this.party.world.occupy(false);
  }
}

export const talk = (party: Party, lines: readonly Line[], done: () => void, heads: Heads = null): void => party.play(new Talk(party, lines, heads, done));
