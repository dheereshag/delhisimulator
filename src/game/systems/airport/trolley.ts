import type Phaser from 'phaser';
import type { World } from '../world.ts';
import { prop, type Flyer } from './people.ts';

const AHEAD = 19;
/** Pixels a second by which it knows better, at walking pace. */
const PULL = 15;
const BUMPS = [
  ['“My ankle is also travelling.”', 'A man with one good ankle'], ['“It is the wheel. It is always the wheel.”', 'A woman who has had this one before'],
  ['“Horn, please.”', 'A lorry driver on holiday'], ['“Sorry,” she says. I hit her, and she says sorry.', 'A very polite woman'],
] as const;

/** Four wheels, three of which are going to the same place. Without one the suitcase rolls along behind him. */
export class Luggage {
  private readonly image: Phaser.GameObjects.Image;
  private readonly tag: Phaser.GameObjects.Image | null;
  private wobble = 0;
  private bumped = 0;
  private hits = 0;

  constructor(private readonly world: World, private readonly wheels: boolean, tag: string | null, private readonly onBump: () => void) {
    this.image = prop(world, wheels ? 'trolley-full' : 'case0', { x: world.player.x - 14, y: world.player.y });
    this.tag = tag ? prop(world, `tag-${tag}`, this.image) : null;
    world.shadow(this.image, true);
  }

  update(dt: number, crowd: readonly Flyer[]): void {
    const { player } = this.world;
    const { x: vx, y: vy } = player.body!.velocity;
    const speed = Math.hypot(vx, vy);
    if (speed > 5) this.follow(vx / speed, vy / speed, dt);
    if (this.wheels && speed > 5) this.pull(vx, dt, crowd);
    this.image.setDepth(this.image.y);
    this.tag?.setPosition(this.image.x + (this.wheels ? 2 : 5), this.image.y - (this.wheels ? 12 : 13)).setDepth(this.image.y + 0.1);
  }

  private follow(dx: number, dy: number, dt: number): void {
    const { player } = this.world;
    const side = this.wheels ? AHEAD : -15;
    const rate = Math.min(1, dt * (this.wheels ? 7 : 5));
    const goal = { x: player.x + dx * side, y: player.y + dy * side * 0.7 + 1 };
    this.image.setPosition(this.image.x + (goal.x - this.image.x) * rate, this.image.y + (goal.y - this.image.y) * rate);
    if (this.wheels && Math.abs(dx) > 0.3) this.image.setFlipX(dx < 0);
  }

  /** It drifts, changes its mind, and has to be steered against. */
  private pull(vx: number, dt: number, crowd: readonly Flyer[]): void {
    const { player } = this.world;
    this.wobble += dt;
    if (Math.abs(vx) > 20) player.y += Math.sin(this.wobble * 0.9) * PULL * dt + PULL * 0.4 * dt;
    this.bumped -= dt;
    if (this.bumped > 0) return;
    const hit = crowd.find(({ x, y }) => Math.hypot(x - this.image.x, (y - this.image.y) * 1.4) < 11);
    if (hit) this.bump(hit);
  }

  private bump(who: Flyer): void {
    const [words, name] = BUMPS[this.hits++ % BUMPS.length];
    this.bumped = 4;
    this.world.audio.cue('clank', { volume: 0.12 });
    if (words.startsWith('“') && words.endsWith('”')) this.world.shout(words.slice(1, -1), who, name, 2200);
    else this.world.speak(words, 2400);
    this.world.scene.tweens.add({ targets: this.image, x: this.image.x - 5, duration: 90, yoyo: true });
    this.onBump();
  }

  /** Over to the airline. The trolley stays behind and looks innocent. */
  destroy(): void {
    this.image.destroy();
    this.tag?.destroy();
  }
}
