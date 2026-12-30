import Phaser from 'phaser';
import { DEPTH_AIR, DEPTH_GLOW } from '../depth.ts';
import { openAir } from '../weather/openAir.ts';
import type { Point, World } from '../world.ts';
import { burst, fly, FULL, pop, shine, type Shell, type Spark } from './sparks.ts';

export const FESTIVAL_ATLAS = 'festival';
const DOT = 'festival-dot';

interface Flash { image: Phaser.GameObjects.Image; left: number; lasts: number; strength: number }

/** Fast sparks draw a line behind them: where they were this many seconds ago, and how much of them can still be seen there. */
const TAIL = { ago: 0.045, alpha: 0.42, from: 38 } as const;

/** Draws one kind of spark: over the night, or under it, where powder belongs. */
class Layer {
  private readonly sheet: Phaser.GameObjects.Blitter;
  private readonly bobs: Array<{ bob: Phaser.GameObjects.Bob; size: number }> = [];
  sparks: Spark[] = [];

  constructor(scene: Phaser.Scene, depth: number, private readonly tails: boolean) {
    this.sheet = scene.add.blitter(0, 0, DOT).setDepth(depth);
  }

  update(dt: number): void {
    const popped: Spark[] = [];
    this.sparks = this.sparks.filter(spark => {
      if (fly(spark, dt)) return true;
      if (spark.pops) popped.push(...pop(spark));
      return false;
    });
    this.sparks.push(...popped);
    this.sparks.splice(0, this.sparks.length - FULL);
    let used = 0;
    for (const spark of this.sparks) {
      this.draw(used++, spark);
      if (this.tails && Math.abs(spark.vx) + Math.abs(spark.vy) > TAIL.from) this.draw(used++, spark, TAIL.ago, TAIL.alpha);
    }
    for (let i = used; i < this.bobs.length; i++) this.bobs[i].bob.setVisible(false);
  }

  private draw(i: number, spark: Spark, ago = 0, alpha = 1): void {
    const entry = this.bobs[i] ??= { bob: this.sheet.create(0, 0, '0'), size: 1 };
    const { bob } = entry;
    if (entry.size !== spark.size) bob.setFrame(String(spark.size - 1));
    entry.size = spark.size;
    bob.x = Math.round(spark.x - spark.vx * ago);
    bob.y = Math.round(spark.y - spark.vy * ago);
    bob.setTint(spark.color).setAlpha(shine(spark) * alpha).setVisible(openAir(bob.x, bob.y));
  }

  destroy(): void {
    this.sheet.destroy();
  }
}

/** Fireworks, embers, powder and petals, and the light they throw on the street. */
export class Show {
  private readonly world: World;
  private readonly light: Layer;
  private readonly dust: Layer;
  private readonly flashes: Flash[] = [];
  /** The rest of the street steps back while there is something to look up at. */
  private readonly dusk: Phaser.GameObjects.Image;
  private dim = 0;

  constructor(world: World) {
    this.world = world;
    const { scene } = world;
    if (!scene.textures.exists(DOT)) paintDots(scene);
    this.light = new Layer(scene, DEPTH_GLOW + 6, true);
    this.dust = new Layer(scene, DEPTH_AIR - 2, false);
    this.dusk = scene.add.image(0, 0, DOT, '2').setDepth(DEPTH_GLOW + 3).setTint(0x070a20).setAlpha(0).setVisible(false);
  }

  glow(...sparks: Spark[]): void {
    this.light.sparks.push(...sparks);
  }

  scatter(...sparks: Spark[]): void {
    this.dust.sparks.push(...sparks);
  }

  /** Opens a shell, and lights up everything under it. */
  open(shell: Shell, { x, y }: Point, color: number, { ground = null as Point | null, scale = 1 } = {}): void {
    this.glow(...burst(shell, x, y, color, Math.random, scale));
    this.flash({ x, y }, color, 3.6 * scale, 0.5 * scale, 0.7);
    if (ground) this.flash(ground, color, 5.4, 0.3, 1.1);
    this.world.audio.cue('burst', { volume: 0.05 + 0.13 * scale, rate: 0.85 + Math.random() * 0.35 });
  }

  flash({ x, y }: Point, color: number, scale: number, strength: number, lasts: number): void {
    const flash = this.flashes.find(({ left }) => left <= 0) ?? this.addFlash();
    flash.image.setPosition(x, y).setScale(scale).setTint(color);
    Object.assign(flash, { left: lasts, lasts, strength });
  }

  private addFlash(): Flash {
    const image = this.world.scene.add.image(0, 0, 'glow').setDepth(DEPTH_GLOW + 4).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    const flash = { image, left: 0, lasts: 1, strength: 0 };
    this.flashes.push(flash);
    return flash;
  }

  /** Called every frame for as long as it should be darker than it is. */
  darken(by: number): void {
    this.dim = by;
  }

  private shade(dt: number): void {
    const { dusk, world: { scene: { cameras: { main: { worldView } } } } } = this;
    dusk.setAlpha(dusk.alpha + (this.dim - dusk.alpha) * Math.min(1, dt * 2)).setVisible(dusk.alpha > 0.01);
    if (dusk.visible) dusk.setPosition(worldView.centerX, worldView.centerY).setDisplaySize(worldView.width + 40, worldView.height + 40);
    this.dim = 0;
  }

  update(dt: number): void {
    this.light.update(dt);
    this.dust.update(dt);
    this.shade(dt);
    for (const flash of this.flashes) {
      flash.left = Math.max(0, flash.left - dt);
      flash.image.setAlpha(flash.strength * (flash.left / flash.lasts) ** 1.6);
    }
  }

  destroy(): void {
    this.light.destroy();
    this.dust.destroy();
    this.dusk.destroy();
    for (const { image } of this.flashes) image.destroy();
  }
}

/** Three white squares, to be tinted. */
function paintDots(scene: Phaser.Scene): void {
  const texture = scene.textures.createCanvas(DOT, 9, 3)!;
  const ctx = texture.getContext();
  ctx.fillStyle = '#ffffff';
  for (const [i, x] of [0, 2, 5].entries()) {
    ctx.fillRect(x, 0, i + 1, i + 1);
    texture.add(String(i), 0, x, 0, i + 1, i + 1);
  }
  texture.refresh();
}
