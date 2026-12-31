import { TURN_PER_FRAME, WHEEL, WHEEL_FRAMES } from '../../../art/country/fair.ts';
import { local } from '../../../art/country/plan.ts';
import { applyEffects } from '../../../life/effects.ts';
import { did, didToday } from '../../../life/farm.ts';
import type { Land } from '../land.ts';
import { stand, type Task } from './task.ts';

const FARE = 30;
/** Cabins a second, and turns for one fare. The uncle decides, not the clock. */
const [PACE, TURNS] = [1.5, 3];
/** Half a cabin either side of the very top. */
const TOP = 0.75;

/** Turns the picture. `cabins` is how far it has gone since the morning. */
export function turnWheel({ stage }: Land, cabins: number): void {
  const wheel = stage.props.find('wheel');
  const name = `wheel:${Math.floor(cabins / TURN_PER_FRAME) % WHEEL_FRAMES}`;
  if (wheel && wheel.frame.name !== name) wheel.setFrame(name).setOrigin(0.5, 1);
}

const VIEWS = ['The river. I had no idea that there was a river.', 'Both villages at once. From up here it is one village.', 'And there, behind the dust, the whole city. It looks quiet.'] as const;

/** Up, over, and down again, three times. At the top he may say what everybody says at the top. */
export function wheelRide(land: Land, done: () => void): Task {
  const { world, stage } = land;
  const wheel = stage.props.find('wheel')!;
  const foot = { x: world.player.x, y: world.player.y };
  const seat = 2;
  let [gone, shouts, last] = [0, 0, -1];
  let word = '';

  const angle = (): number => (seat + gone) * Math.PI * 2 / WHEEL.cabins;
  /** Cabins past the top. The seat starts a quarter turn below it, on the way down. */
  const fromTop = (): number => (gone + seat + WHEEL.cabins / 4) % WHEEL.cabins;

  function sit(): void {
    const at = { x: wheel.x + Math.cos(angle()) * WHEEL.radius, y: wheel.y - WHEEL.hub + Math.sin(angle()) * WHEEL.radius + 13 };
    stand(world, local(at));
    world.player.setDepth(wheel.depth + 2);
  }

  function shout(): void {
    const turn = Math.floor((gone + 1) / WHEEL.cabins);
    const off = Math.min(fromTop(), WHEEL.cabins - fromTop());
    if (turn === last || off > TOP) return void (word = turn === last ? word : 'Not yet');
    last = turn;
    word = 'I can see my house';
    world.audio.cue('cheer', { volume: 0.12 });
    shouts++;
  }

  world.apply(state => applyEffects(state, { cash: -FARE }));
  return {
    view: () => ({ title: 'The big wheel', stats: [['Turn', `${Math.min(TURNS, Math.floor(gone / WHEEL.cabins) + 1)} of ${TURNS}`]], hint: shouts ? VIEWS[(shouts - 1) % VIEWS.length] : 'Press E at the very top.', shout: word || undefined, tone: 'gold' }),
    update(dt, { pressed }) {
      gone += dt * PACE;
      turnWheel(land, gone);
      sit();
      if (pressed) shout();
      return gone >= TURNS * WHEEL.cabins;
    },
    end() {
      done();
      stand(world, local(foot));
      const again = didToday(world.state, 'wheel');
      world.apply(state => did(applyEffects(state, { fun: again ? 3 : 8 + shouts * 3, mood: 'happy' }), 'wheel'));
      world.speak('The ground is still moving. Somebody should tell it that the ride is over.', 3000);
    },
  };
}
