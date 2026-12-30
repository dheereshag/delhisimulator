import type Phaser from 'phaser';
import type { STAMPS } from '../../art/gig.ts';
import type { Result } from '../../life/gig/settle.ts';
import type { Cue } from '../../audio.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { Point, World } from '../world.ts';

export type StampId = keyof typeof STAMPS;

const TOP = DEPTH_AIR + 5;
const rupees = (amount: number): string => (amount < 0 ? '−₹' : '+₹') + Math.abs(amount);

export function stampFor({ perfect, spare }: Result, ride: boolean, left: boolean): StampId {
  if (left) return 'left';
  if (perfect) return 'perfect';
  if (spare < 0) return 'late';
  return ride ? 'dropped' : 'delivered';
}

/** Something small flying in an arc from one hand to another. */
export function toss({ scene }: World, key: string, from: Point, to: Point, delay = 0, done?: () => void): void {
  const image = scene.add.sprite(from.x, from.y - 12, key, 0).setDepth(TOP).setVisible(false);
  const path = { t: 0 };
  scene.tweens.add({
    targets: path, t: 1, delay, duration: 380, ease: 'Sine.easeInOut',
    onStart: () => image.setVisible(true),
    onUpdate: () => image.setPosition(from.x + (to.x - from.x) * path.t, from.y - 12 + (to.y - from.y) * path.t - Math.sin(path.t * Math.PI) * 22)
      .setFrame(key === 'zaldi-coin' ? Math.floor(path.t * 12) % 4 : 0),
    onComplete: () => {
      image.destroy();
      done?.();
    },
  });
}

function slam({ scene, audio }: World, id: StampId, { x, y }: Point): void {
  const stamp = scene.add.image(x, y, 'zaldi-stamp-' + id, 0).setDepth(TOP).setScale(2.4).setAlpha(0).setAngle(-14);
  scene.tweens.chain({
    targets: stamp,
    tweens: [
      { scale: 1, alpha: 1, angle: -5, duration: 170, ease: 'Quad.easeIn', onComplete: () => {
        audio.cue('stamp', { volume: 0.2 });
        scene.cameras.main.shake(110, 0.0035);
      } },
      { scale: 1.07, duration: 70, yoyo: true },
      { alpha: 0, y: y - 6, delay: 1700, duration: 320, onComplete: () => stamp.destroy() },
    ],
  });
}

/** One to five, each a note higher than the last. */
function stars({ scene, audio }: World, count: number, { x, y }: Point): void {
  for (let i = 0; i < 5; i++) {
    const star = scene.add.image(x + (i - 2) * 12, y, 'zaldi-star', i < count ? 0 : 1).setDepth(TOP).setScale(0);
    scene.tweens.chain({
      targets: star,
      tweens: [
        { scale: 1.5, delay: 300 + i * 95, duration: 90, onStart: () => { if (i < count) audio.cue('tick', { rate: 0.9 + i * 0.14, volume: 0.13 }); } },
        { scale: 1, duration: 90 },
        { alpha: 0, delay: 1500 - i * 95, duration: 300, onComplete: () => star.destroy() },
      ],
    });
  }
}

function confetti({ scene }: World, { x, y }: Point): void {
  const burst = scene.add.particles(x, y, 'zaldi-confetti', {
    frame: [0, 1, 2, 3, 4, 5], speed: { min: 60, max: 170 }, angle: { min: 215, max: 325 }, gravityY: 230, lifespan: { min: 800, max: 1400 },
    rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0, ease: 'Quad.easeIn' }, emitting: false,
  }).setDepth(TOP - 1);
  burst.explode(46);
  scene.time.delayedCall(1500, () => burst.destroy());
}

/** Coins, one after the other, each with its reason and a higher ring. */
function money(world: World, { fare, tip, bonus }: Result, from: Point): void {
  const parts = ([[fare, '', 'gold'], [tip, ' tip', 'good'], [bonus, ' bonus', 'gold']] as const).filter(([amount]) => amount > 0);
  const { player } = world;
  const side = from.x < player.x ? 1 : -1;
  parts.forEach(([amount, label, tone], i) => {
    toss(world, 'zaldi-coin', from, player, 420 + i * 330, () => {
      world.audio.cue('coin', { rate: 1 + i * 0.18, volume: 0.14 });
      world.float(rupees(amount) + label, tone, { x: player.x + side * 34, y: player.y + 14 - i * 13 });
    });
  });
}

/** Everything that says well done, in about two seconds and without stopping him from riding off. */
export function celebrate(world: World, at: Point, result: Result, id: StampId): void {
  const { player } = world;
  const middle = { x: Math.round((at.x + player.x) / 2), y: Math.round(Math.max(at.y, player.y) + 24) };
  slam(world, id, middle);
  stars(world, result.stars, { x: middle.x, y: middle.y + 19 });
  money(world, result, at);
  if (!result.perfect) return;
  confetti(world, { x: middle.x, y: middle.y - 10 });
  const later = (ms: number, name: Cue, volume: number): Phaser.Time.TimerEvent => world.scene.time.delayedCall(ms, () => world.audio.cue(name, { volume }));
  later(200, 'bell', 0.12);
  if (result.streak && result.streak % 5 === 0) later(700, 'cheer', 0.12);
}
