import Phaser from 'phaser';
import { CABIN_ATLAS } from '../../../art/plane.ts';
import { applyEffects } from '../../../life/effects.ts';
import { DEPTH_AIR } from '../../depth.ts';
import { prop } from '../people.ts';
import type { Aboard, Beat } from './beat.ts';

const SECONDS = 13;
const HALF = 44;
const PULL = 95;
/** How fast it slides off by itself once it leans. */
const LEAN = 1.5;

/** Hot tea on a folding table while the plane remembers that it is made of air. */
export class Tea implements Beat {
  private readonly tray: Phaser.GameObjects.Graphics;
  private readonly cup: Phaser.GameObjects.Image;
  private readonly keys: Record<'left' | 'right', Phaser.Input.Keyboard.Key[]>;
  private x = 0;
  private v = 0;
  private clock = 0;
  private gust = 0;
  private next = 1;
  private over = false;

  constructor(private readonly aboard: Aboard, private readonly done: () => void) {
    const { world } = aboard;
    const { x, y } = world.player;
    this.tray = world.scene.add.graphics().setDepth(DEPTH_AIR + 4);
    this.cup = world.scene.add.image(x, y - 46, CABIN_ATLAS, 'cup-full:0').setDepth(DEPTH_AIR + 5);
    const keyboard = world.scene.input.keyboard!;
    const { LEFT, RIGHT, A, D } = Phaser.Input.Keyboard.KeyCodes;
    this.keys = { left: [keyboard.addKey(LEFT, false), keyboard.addKey(A, false)], right: [keyboard.addKey(RIGHT, false), keyboard.addKey(D, false)] };
    world.speak('She pours. In the same second the captain clears his throat. Left and right, to keep it on the table.', 3000);
  }

  private get push(): number {
    const down = (keys: Phaser.Input.Keyboard.Key[]): number => Number(keys.some(({ isDown }) => isDown));
    return down(this.keys.right) - down(this.keys.left);
  }

  update(dt: number): void {
    if (this.over) return;
    this.clock += dt;
    this.next -= dt;
    const storm = Math.min(1, this.clock / 5);
    this.aboard.rough = 0.35 + storm * 0.65;
    if (this.next <= 0) {
      this.next = 0.5 + Math.random() * 0.8;
      this.gust = (Math.random() < 0.5 ? -1 : 1) * (30 + 62 * storm * Math.random());
    }
    this.v += (this.gust + this.x * LEAN + this.push * PULL * 1.5) * dt;
    this.v *= 1 - 0.7 * dt;
    this.x += this.v * dt;
    this.draw();
    if (Math.abs(this.x) > HALF) return this.end(false);
    if (this.clock > SECONDS) this.end(true);
  }

  private draw(): void {
    const { x, y } = this.aboard.world.player;
    const top = y - 36;
    const tilt = this.gust * 0.0016;
    this.cup.setPosition(x + this.x, top - 11 + this.x * tilt).setRotation(tilt * 1.6 - this.v * 0.002);
    this.tray.clear();
    this.tray.fillStyle(0x1d1719).fillRect(x - HALF - 8, top - 1, HALF * 2 + 16, 7);
    this.tray.fillStyle(0xdcdad2).fillRect(x - HALF - 7, top, HALF * 2 + 14, 4);
    this.tray.fillStyle(0x4fbf7a).fillRect(x - HALF - 7, top + 4, (HALF * 2 + 14) * Math.min(1, this.clock / SECONDS), 1);
  }

  private end(dry: boolean): void {
    const { world } = this.aboard;
    this.destroy();
    world.audio.cue(dry ? 'slurp' : 'splash', { volume: 0.12 });
    if (!dry) this.spill();
    world.apply(state => applyEffects(state, dry ? { hp: 6, energy: 8, fun: 4 } : { fun: -4, hp: 3 }));
    world.speak(dry ? 'I drank it standing in my own hands, more or less. The row behind me clapped, quietly, with one spoon.' : 'The tea is on Mr Pinto. He looks at it, and then at me. “It was too sweet anyway,” he says.', 4200);
    world.scene.time.delayedCall(2600, this.done);
  }

  private spill(): void {
    const { world } = this.aboard;
    for (let i = 0; i < 9; i++) {
      const drop = prop(world, 'blink', { x: world.player.x + this.x, y: world.player.y - 44 }, DEPTH_AIR + 5).setTint(0xb06a34);
      world.scene.tweens.add({ targets: drop, x: drop.x + (Math.random() - 0.3) * 60, y: drop.y + 26 + Math.random() * 16, alpha: 0, duration: 500 + Math.random() * 300, ease: 'Quad.easeIn', onComplete: () => drop.destroy() });
    }
  }

  destroy(): void {
    this.over = true;
    this.aboard.rough = 0;
    this.tray.destroy();
    this.cup.destroy();
  }
}
