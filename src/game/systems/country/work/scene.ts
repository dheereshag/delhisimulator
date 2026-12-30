import type { World } from '../../world.ts';
import type { Task } from './task.ts';

/** One thing that happens, so many seconds after the one before. */
export type Beat = readonly [after: number, run: () => void];

export interface Scene {
  title: string;
  /** What walking off is called, when it is more than not wanting to read. */
  leave?: string;
  beats: readonly Beat[];
  /** Whatever moves by itself meanwhile. */
  update?: (dt: number, clock: number) => void;
  /** Also when he has left early, because the village does not start again for him. `seen` says whether he stayed. */
  end: (seen: boolean) => void;
}

const TAIL = 1.2;

/** Something to watch, that he is standing in the middle of. */
export function playing(world: World, { title, leave = 'Esc to skip', beats, update, end }: Scene): Task {
  let [clock, i, next] = [0, 0, beats[0]?.[0] ?? 0];
  return {
    // With a title it has the screen to itself, and Esc belongs to it and not to the settings.
    view: () => ({ title, hint: leave, spoken: true }),
    update(dt) {
      clock += dt;
      update?.(dt, clock);
      if (clock < next) return false;
      if (i >= beats.length) return true;
      beats[i++][1]();
      next = clock + (beats[i]?.[0] ?? TAIL);
      return false;
    },
    end(done) {
      world.speak('', 1);
      end(done);
    },
  };
}
