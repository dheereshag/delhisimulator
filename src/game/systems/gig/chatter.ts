import type { Job } from '../../life/gig.ts';
import { frightLine, tripOf, type Fright } from '../../life/gig/door.ts';
import { personOf } from '../../life/gig/settle.ts';
import type { Point, World } from '../world.ts';
import { readingTime } from './lines.ts';

/** The passenger's head is a little above the rider's feet and moves with them. */
const ABOVE = 10;
const EVERY = 5.2;
const FRIGHT_REST = 3.4;

/** Whoever sits behind him talks the whole way, and has something to say about every bump. */
export class Chatter {
  private readonly world: World;
  private readonly seat: Point;
  private job: Job | null = null;
  private lines: string[] = [];
  private wait = 0;
  private rest = 0;

  constructor(world: World) {
    this.world = world;
    this.seat = { get x() { return world.player.x; }, get y() { return world.player.y - ABOVE; } };
  }

  /** Called on every change; only a new passenger starts a new conversation. */
  follow(job: Job | null): void {
    if (job?.id !== this.job?.id) {
      const { hop, talk } = tripOf(this.world.state, job?.who ?? '');
      this.lines = [...talk];
      this.wait = readingTime(hop) / 1000 + 0.6;
    }
    this.job = job;
  }

  update(dt: number): void {
    this.rest -= dt;
    const { free, state } = this.world;
    if (!this.job || !free || !state.riding) return;
    this.wait -= dt;
    if (this.wait > 0 || !this.lines.length) return;
    this.say(this.lines.shift()!, 4600);
    this.wait = EVERY;
  }

  startle(kind: Fright): void {
    if (!this.job || this.rest > 0) return;
    const line = frightLine(this.job.who, kind, Math.random());
    if (!line) return;
    this.say(line, 2600);
    this.rest = FRIGHT_REST;
    this.wait = Math.max(this.wait, 3);
  }

  say(line: string, ms: number): void {
    if (this.job) this.world.shout(line, this.seat, personOf(this.job).name, ms);
  }
}
