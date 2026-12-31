/** Milliseconds without a press before something that has just come up begins to listen. */
const QUIET = 400;

/**
 * One rule for everything that asks: E, Enter and Space press whatever is highlighted, but a menu, a card or a window
 * that has just come up does not hear them until they have been quiet for a moment. Whoever is still hammering E at a
 * neighbour has not read it yet. Digits and the mouse work at once.
 */
export class Patience {
  private since = 0;
  private deaf = false;

  /** Something new is on the screen. */
  ask(now: number): void {
    this.since = now;
    this.deaf = true;
  }

  /** Whether this press is meant for what is on the screen. Call it for every press. */
  hears(now: number): boolean {
    if (!this.deaf) return true;
    this.deaf = now - this.since < QUIET;
    this.since = now;
    return !this.deaf;
  }
}
