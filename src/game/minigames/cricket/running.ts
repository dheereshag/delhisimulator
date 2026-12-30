import { PITCH } from './field.ts';

/** One of the two batters, between the wickets. */
export interface Runner {
  /** His place in the batting order. */
  who: number;
  x: number;
  z: number;
  /** Metres a second. */
  pace: number;
  speed: number;
  /** The end he belongs to or is running for. */
  end: 0 | 1;
  moving: boolean;
}

/** A bat at arm's length. Nobody has to be a hero for the last half metre. */
const STRETCH = 0.55;
const MOST_QUEUED = 2;

export const newRunner = (who: number, end: 0 | 1, pace: number): Runner => ({ who, x: end ? 1.05 : -1, z: PITCH.crease[end], pace, speed: 0, end, moving: false });

export function grounded({ z, moving, end }: Runner): boolean {
  if (!moving) return true;
  return end === 0 ? z <= PITCH.crease[0] + STRETCH : z >= PITCH.crease[1] - STRETCH;
}

const RUN = PITCH.crease[1] - PITCH.crease[0];

/** Both batters together. A man on his own has to come back for his runs. */
export class Running {
  readonly runners: Runner[];
  runs = 0;
  private queued = 0;
  /** Seconds the striker needs to come out of his stroke. */
  follow = 0.3;

  constructor(runners: Runner[]) {
    this.runners = runners;
  }

  get solo(): boolean {
    return this.runners.length === 1;
  }

  get moving(): boolean {
    return this.runners.some(({ moving }) => moving);
  }

  /** Sets off, or promises another one. Returns false when nothing changed. */
  call(): boolean {
    if (this.moving) {
      if (this.solo || this.queued >= MOST_QUEUED) return false;
      this.queued++;
      return true;
    }
    for (const runner of this.runners) this.send(runner, runner.end ? 0 : 1);
    return true;
  }

  /** Sends both back, if neither has gone too far. Otherwise it only cancels the next one. */
  back(): boolean {
    if (this.queued) {
      this.queued = 0;
      return true;
    }
    if (!this.moving || this.runners.some(runner => this.left(runner) < RUN * 0.45)) return false;
    for (const runner of this.runners) this.send(runner, runner.end ? 0 : 1);
    return true;
  }

  private send(runner: Runner, end: 0 | 1): void {
    runner.end = end;
    runner.moving = true;
    runner.speed = 0;
  }

  /** Metres he still has to run. */
  left({ z, end }: Runner): number {
    return Math.abs(PITCH.crease[end] - z);
  }

  /** Seconds until everybody is home, with `more` runs after this one. */
  needs(more = 0): number {
    return Math.max(0, this.follow) + Math.max(...this.runners.map(runner => (runner.moving ? Math.max(0, this.left(runner) - STRETCH) : -STRETCH) / runner.pace + more * (RUN / runner.pace + 0.22)));
  }

  /** Returns true when a run was completed. */
  update(dt: number): boolean {
    this.follow -= dt;
    if (!this.moving || this.follow > 0) return false;
    for (const runner of this.runners) this.stride(runner, dt);
    if (this.moving) return false;
    return this.arrive();
  }

  private stride(runner: Runner, dt: number): void {
    if (!runner.moving) return;
    runner.speed = Math.min(runner.pace, runner.speed + 26 * dt);
    const step = runner.speed * dt;
    const goal = PITCH.crease[runner.end];
    if (Math.abs(goal - runner.z) <= step) {
      runner.z = goal;
      runner.moving = false;
    } else runner.z += Math.sign(goal - runner.z) * step;
  }

  private arrive(): boolean {
    if (this.solo) {
      const [runner] = this.runners;
      if (runner.end === 1) {
        this.send(runner, 0);
        return false;
      }
      this.runs += 2;
      return true;
    }
    this.runs++;
    if (this.queued) {
      this.queued--;
      this.call();
    }
    return true;
  }

  /** Who is out if the stumps at an end are broken now. */
  stranded(end: 0 | 1): Runner | null {
    return this.runners.find(runner => runner.end === end && !grounded(runner)) ?? null;
  }
}
