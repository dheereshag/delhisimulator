import { place, UNDERPASS } from '../../art/country/plan.ts';
import { applyEffects } from '../../life/effects.ts';
import { did, didToday } from '../../life/farm.ts';
import { puddles } from '../../weather.ts';
import type { Land, Part } from './land.ts';

const [X, , W] = UNDERPASS;
/** The bridge hides the deepest part, so the pool comes out at both ends of it. */
const [Y, H] = [UNDERPASS[1] - 62, UNDERPASS[3] + 132];
/** Mud at the rim, sky in the middle: colour, strength and how far in from the edge. */
const BANDS = [[0x6b5a40, 0.55, 0], [0x72806e, 0.6, 5], [0x64868a, 0.75, 10]] as const;
const ROW = 3;
/** Water stands here long after the sky has forgotten about it. */
const DEEP = 0.3;
/** Faster than this he makes a wave, and the wave makes him slow. */
const [WAVE, WADES] = [105, 3.2];
const DUCKS_EVERY = 11;

/** Built below the river, by somebody who had only ever seen the drawing. In the rains it goes back to being a river. */
export function flood({ world }: Land): Part {
  const water = world.scene.add.graphics().setDepth(1.8);
  const at = place({ x: X, y: Y });
  let [clock, deep, splashed, told] = [0, 0, 0, 0];

  /** Row by row, so that the edge is as ragged as the road under it. */
  function band(color: number, strength: number, inset: number): void {
    water.fillStyle(color, strength * deep);
    for (let row = inset; row < H - inset; row += ROW) {
      const round = Math.sin(Math.PI * row / H) ** 0.4;
      const half = W / 2 * round - inset + Math.sin(row * 0.7) * 1.5 + Math.sin(row * 0.23) * 2.5;
      if (half > 0) water.fillRect(at.x + W / 2 - half, at.y + row, half * 2, ROW);
    }
  }

  function draw(): void {
    water.clear();
    if (!deep) return;
    for (const [color, strength, inset] of BANDS) band(color, strength, inset);
    water.fillStyle(0xe4efe8, 0.55 * deep);
    for (let i = 0; i < 9; i++) water.fillRect(at.x + 18 + (i * 31 + clock * 4) % (W - 46), at.y + 20 + i * 20, 9 + i % 3 * 3, 1);
  }

  const inWater = (): boolean => {
    const { x, y } = world.player;
    return x > at.x && x < at.x + W && y > at.y && y < at.y + H;
  };

  function wade(dt: number): void {
    const { motion, player } = world;
    const speed = Math.hypot(motion.vx, motion.vy);
    if (speed < WAVE) return;
    const keep = Math.max(WAVE / speed, 1 - WADES * dt);
    motion.vx *= keep;
    motion.vy *= keep;
    player.setVelocity(motion.vx, motion.vy);
    if ((splashed -= dt) > 0) return;
    splashed = 0.35;
    world.audio.cue('splash', { volume: 0.22, rate: 0.8 + Math.random() * 0.3 });
    world.float('Splash', 'info');
  }

  function remark(): void {
    if (told > clock || didToday(world.state, 'flood')) return;
    told = clock + DUCKS_EVERY;
    world.apply(state => did(applyEffects(state, { fun: 4 }), 'flood'));
    world.speak('A flooded underpass under a dry railway. A duck overtook me, and it signalled.', 4000);
  }

  return {
    update(dt) {
      if (!deep) return;
      clock += dt;
      if (Math.abs(world.player.y - at.y) < 260) draw();
      if (!inWater()) return;
      if (world.state.riding) wade(dt);
      remark();
    },
    refresh() {
      const { day, minuteOfDay } = world.state;
      const now = puddles(day, minuteOfDay);
      deep = now > DEEP ? Math.min(1, now + 0.35) : 0;
      draw();
    },
    destroy: () => water.destroy(),
  };
}
