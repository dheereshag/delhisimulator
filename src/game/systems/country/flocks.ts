import type Phaser from 'phaser';
import { place } from '../../art/country/plan.ts';
import { DEPTH_CEILING } from '../depth.ts';
import type { Land, Part } from './land.ts';
import { FOLK } from './painter.ts';

interface Bird { image: Phaser.GameObjects.Image; home: { x: number; y: number }; phase: number; vx: number; vy: number }
interface Flock { kind: string; at: { x: number; y: number }; birds: Bird[]; up: boolean; clock: number; around: number }

/** Where they like to sit: close enough to a road to be offended by somebody on it. */
const ROOSTS = [
  ['egret', 180, 214, 6], ['crow', 742, 206, 5], ['egret', 1340, 208, 7], ['crow', 1760, 212, 6], ['egret', 1930, 556, 7], ['crow', 1560, 552, 5], ['egret', 1420, 744, 5], ['egret', 700, 956, 6],
] as const;
const SPREAD = { x: 34, y: 14 } as const;
/** Pixels at which they mind somebody on foot. Wheels are heard from further away. */
const MINDS = 42;
/** Seconds in the air before they decide it was nothing, and before they are down again. */
const [AWAY, BACK] = [9, 3.5];
const NEAR = 330;

/** Birds beside the road, who leave when he comes past and are back before he is. */
export function flocks({ world }: Land): Part {
  const { scene } = world;
  const all: Flock[] = ROOSTS.map(([kind, x, y, count]) => ({ kind, at: place({ x, y }), up: false, clock: 0, around: 0, birds: Array.from({ length: count }, (_, i) => perch(kind, x, y, i)) }));

  function perch(kind: string, x: number, y: number, i: number): Bird {
    const home = place({ x: x + (Math.random() * 2 - 1) * SPREAD.x, y: y + (Math.random() * 2 - 1) * SPREAD.y });
    return { image: scene.add.image(home.x, home.y, FOLK, kind + ':2').setOrigin(0.5, 1).setDepth(home.y), home, phase: i * 0.37 + Math.random(), vx: 0, vy: 0 };
  }

  function rise(flock: Flock): void {
    const { player } = world;
    Object.assign(flock, { up: true, clock: 0 });
    for (const bird of flock.birds) {
      const away = Math.sign(bird.home.x - player.x || 1);
      Object.assign(bird, { vx: away * (50 + Math.random() * 50), vy: -70 - Math.random() * 40 });
    }
    world.audio.cue('wings', { volume: 0.14, rate: 0.9 + Math.random() * 0.2 });
  }

  function fly({ kind, clock }: Flock, bird: Bird, dt: number): void {
    const { image, home } = bird;
    image.setFrame(`${kind}:${Math.floor((clock + bird.phase) * 8) % 2}`).setDepth(DEPTH_CEILING + 1);
    if (clock < AWAY) return void image.setPosition(image.x + bird.vx * dt, image.y + bird.vy * dt).setAlpha(Math.max(0, 1 - clock / AWAY * 0.9)).setFlipX(bird.vx < 0);
    const t = Math.min(1, (clock - AWAY) / BACK);
    image.setPosition(home.x + (1 - t) * 150, home.y - (1 - t) ** 2 * 110).setAlpha(t).setFlipX(true);
  }

  const down = ({ kind, birds }: Flock, clock: number): void => {
    for (const { image, home, phase } of birds) image.setPosition(home.x, home.y - (Math.sin(clock * 0.7 + phase * 5) > 0.96 ? 1 : 0)).setFrame(kind + ':2').setAlpha(1).setDepth(home.y);
  };

  let time = 0;
  return {
    update(dt) {
      time += dt;
      const { player } = world;
      const { velocity } = player.body!;
      const reach = MINDS + Math.hypot(velocity.x, velocity.y) * 0.18;
      for (const flock of all) {
        const far = Math.hypot(player.x - flock.at.x, player.y - flock.at.y);
        if (!flock.up) {
          if (far > NEAR) continue;
          if (far < reach) rise(flock);
          else down(flock, time);
          continue;
        }
        flock.clock += dt;
        for (const bird of flock.birds) fly(flock, bird, dt);
        if (flock.clock > AWAY && far < MINDS) flock.clock = AWAY;
        if (flock.clock > AWAY + BACK) flock.up = false;
      }
    },
    refresh() {
      const { minuteOfDay } = world.state;
      const awake = minuteOfDay > 340 && minuteOfDay < 1130;
      for (const { birds } of all) for (const { image } of birds) image.setVisible(awake);
    },
  };
}

