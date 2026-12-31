import type { World } from '../../world.ts';
import type { Task } from './task.ts';

const FULL = 22;
/** The rhythm she likes: no quicker than this between two hands, and no slower. */
const [QUICK, SLOW] = [0.2, 0.75];
/** Her tail comes up this long before her foot does. */
const WARNS = 1.5;
const [CALM, SPREAD] = [3.6, 2.6];
/** Pulls that a raised tail forgives. */
const FORGIVES = 1;
const KICK = 0.22;

/** Left hand, right hand, left hand. Hands off when her tail goes up, because the foot is next. */
export function milking(world: World, name: string, moves: (tail: boolean) => void, done: (hands: number, kicks: number) => void): Task {
  let [pulls, kicks, clock, since, was, warned, rude] = [0, 0, 0, 9, 0, 0, 0];
  let next = CALM;
  let word = '';

  const tail = (): boolean => warned > 0;

  function pull(side: number): void {
    const again = side === was;
    was = side;
    if (tail()) return annoy();
    if (again) return void (word = 'Other hand');
    const good = since > QUICK && since < SLOW;
    pulls = Math.min(FULL, pulls + (good ? 1 : 0.5));
    word = good ? '' : since <= QUICK ? 'Slower. She is not a tap' : 'And again';
    since = 0;
    world.audio.cue('pour', { volume: 0.05, rate: 1.5 + side * 0.15 });
  }

  function annoy(): void {
    if (++rude <= FORGIVES) return;
    kicks++;
    pulls = Math.max(0, pulls - FULL * KICK);
    word = 'She has expressed herself';
    [rude, warned] = [0, 0];
    next = clock + CALM;
    moves(false);
    world.audio.cue('clank', { volume: 0.2 });
    world.scene.cameras.main.shake(140, 0.003);
  }

  function mood(dt: number): void {
    if (tail()) {
      if ((warned -= dt) > 0) return;
      [rude, next] = [0, clock + CALM + Math.random() * SPREAD];
      return moves(false);
    }
    if (clock < next) return;
    warned = WARNS;
    word = '';
    moves(true);
    world.audio.cue('moo', { volume: 0.1, rate: 1.1 });
  }

  let side = 0;
  return {
    view: () => ({
      title: `Milking ${name}`, stats: [['In the pail', `${(pulls / FULL * 5).toFixed(1)} l`]], meters: [{ label: 'Pail', value: pulls / FULL }],
      hint: 'A and D in turn, unhurried. Hands off while her tail is up.', shout: tail() ? 'Tail up. Hands off' : word || undefined, tone: tail() ? 'bad' : 'info',
    }),
    update(dt, { x }) {
      clock += dt;
      since += dt;
      mood(dt);
      if (x && x !== side) pull(x);
      side = x;
      return pulls >= FULL;
    },
    end(finished) {
      moves(false);
      if (finished) done(Math.max(0, 1 - Math.max(0, clock - 16) / 30 - kicks * 0.15), kicks);
    },
  };
}
