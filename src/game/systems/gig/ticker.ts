import type { Tracked } from '../../bridge.ts';
import type { World } from '../world.ts';
import { idleLine, indoorLine, jobLine, offerLine } from './lines.ts';

const EVERY = 0.2;

/** Keeps the lines in the corner of the screen in step with the offers and the bag. */
export class Ticker {
  private readonly world: World;
  private readonly shown = new Map<string, string>();
  private wait = 0;

  constructor(world: World) {
    this.world = world;
  }

  update(dt: number, outside: boolean): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = EVERY;
    const lines = outside ? this.lines() : this.reminders();
    for (const id of [...this.shown.keys()]) if (!lines.has(id)) this.write(id, null);
    for (const [id, line] of lines) this.write(id, line);
  }

  private lines(): Map<string, Tracked> {
    const { state, player, scooter } = this.world;
    const { bag } = state.life.gig;
    const lines = new Map(bag.map(job => ['gig:job-' + job.id, jobLine(state, job, player, scooter)]));
    const offer = offerLine(state, player);
    const idle = !offer && !bag.length && idleLine(state);
    if (offer) lines.set('gig:offer', offer);
    if (idle) lines.set('gig:idle', idle);
    return lines;
  }

  private reminders(): Map<string, Tracked> {
    const { state } = this.world;
    return new Map(state.life.gig.bag.map(job => ['gig:job-' + job.id, indoorLine(state, job)]));
  }

  /** The feed redraws on every call, so only changes go through. */
  private write(id: string, line: Tracked | null): void {
    const text = JSON.stringify(line && { ...line, progress: line.progress && Math.round(line.progress * 40) });
    if (this.shown.get(id) === text) return;
    if (line) this.shown.set(id, text);
    else this.shown.delete(id);
    this.world.track(id, line);
  }

  destroy(): void {
    for (const id of this.shown.keys()) this.world.track(id, null);
  }
}
