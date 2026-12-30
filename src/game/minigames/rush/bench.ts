import type Phaser from 'phaser';
import { bits, pointer } from '../../art/stall/counter.ts';
import { FOAMS, kitchen, tins } from '../../art/stall/kitchen.ts';
import { registerSprite } from '../../textures.ts';
import type { Dust } from './dust.ts';
import type { Layout, Spot } from './layout.ts';
import type { Extra, Pantry } from './orders.ts';
import { ROLLS, type Coin } from './service.ts';
import { Stove } from './stove.ts';

type Image = Phaser.GameObjects.Image;

const PAN_HEIGHT = 17;
/** A coin lands beside the glass, and the next one beside that. */
const COIN = { x: -27, step: 9, y: -7 } as const;

export function registerBench(scene: Phaser.Scene): void {
  for (const [id, sprite] of Object.entries(kitchen)) registerSprite(scene, 'rush-' + id, sprite);
  for (const [id, sprite] of Object.entries(tins)) registerSprite(scene, 'rush-tin-' + id, sprite);
  registerSprite(scene, 'rush-pointer', pointer);
  registerSprite(scene, 'rush-puddle', bits.puddle);
}

/** The fire, the pan that wants to boil over, and how much is left in the kettle. */
export class Hob {
  private readonly scene: Phaser.Scene;
  private readonly fire: Image;
  readonly pan: Image;
  private readonly cups: Image[];
  private readonly foot: Spot;
  private readonly dust: Dust;
  private clock = 0;
  private steamIn = 0;

  constructor(scene: Phaser.Scene, at: Layout, dust: Dust) {
    this.scene = scene;
    this.dust = dust;
    this.foot = at.stove;
    this.fire = scene.add.image(this.foot.x, this.foot.y, 'rush-stove', 0).setOrigin(0.5, 1).setDepth(10);
    this.pan = scene.add.image(this.foot.x + 5, this.foot.y - PAN_HEIGHT, 'rush-pan', 0).setOrigin(0.5, 1).setDepth(11);
    this.cups = Array.from({ length: Stove.KETTLE }, (_, i) => scene.add.image(at.gauge.x + i * 8, at.gauge.y, 'rush-cup', 0).setOrigin(0.5, 1).setDepth(12));
  }

  update(dt: number, stove: Stove): void {
    this.clock += dt;
    const { foam, heat } = stove;
    this.fire.setFrame(Math.floor(this.clock * 11) % 3);
    this.pan.setFrame(foam > 0 ? Math.min(FOAMS - 1, 1 + Math.floor(foam * (FOAMS - 1))) : 0);
    const nervous = foam > 0.55 ? Math.round(Math.sin(this.clock * 44)) : 0;
    if (!this.scene.tweens.isTweening(this.pan)) this.pan.setPosition(this.foot.x + 5 + nervous, this.foot.y - PAN_HEIGHT);
    this.cups.forEach((cup, i) => cup.setFrame(i >= Math.ceil(stove.cups) ? 0 : i < stove.fresh ? 2 : 1));
    this.steamIn -= dt * (0.5 + heat + foam * 4);
    if (this.steamIn > 0) return;
    this.steamIn = 0.28;
    this.dust.puff(this.foot.x - 4 + Math.random() * 20, this.foot.y - 62 - foam * 10);
  }

  lift(): void {
    this.scene.tweens.killTweensOf(this.pan);
    this.pan.y = this.foot.y - PAN_HEIGHT;
    this.scene.tweens.add({ targets: this.pan, y: this.pan.y - 24, duration: 150, yoyo: true, hold: 90, ease: 'Quad.easeOut' });
    this.dust.puff(this.foot.x, this.foot.y - 66, 9);
  }

  spill(): void {
    this.dust.splash(this.foot.x, this.foot.y - 58, 34);
    this.dust.puff(this.foot.x, this.foot.y - 50, 14);
  }
}

/** The tins with their numbers, and the mortar that takes a beating. */
export class Shelf {
  private readonly scene: Phaser.Scene;
  private readonly tins = new Map<Extra, Image>();
  private readonly pestle: Image;
  private readonly rest: Spot;

  constructor(scene: Phaser.Scene, at: Layout, pantry: Pantry) {
    this.scene = scene;
    pantry.forEach((extra, i) => {
      const { x, y } = at.tin(i, pantry.length);
      this.tins.set(extra, scene.add.image(x, y, 'rush-tin-' + extra, 0).setOrigin(0.5, 1).setDepth(10));
    });
    const ginger = this.tins.get('ginger');
    this.rest = ginger ? { x: ginger.x + 7, y: ginger.y - 38 } : { x: -50, y: -50 };
    this.pestle = scene.add.image(this.rest.x, this.rest.y, 'rush-pestle', 0).setOrigin(0.5, 1).setDepth(10.5);
  }

  hide(hidden: boolean): void {
    for (const image of [...this.tins.values(), this.pestle]) image.setVisible(!hidden);
  }

  under(x: number, y: number): Extra | null {
    for (const [extra, tin] of this.tins) if (Math.abs(x - tin.x) < 17 && y > tin.y - 50 && y < tin.y + 8) return extra;
    return null;
  }

  /** The lid of the thing, where crumbs come from. */
  top(extra: Extra): Spot {
    const tin = this.tins.get(extra)!;
    return { x: tin.x, y: tin.y - 40 };
  }

  use(extra: Extra): void {
    const tin = this.tins.get(extra)!;
    this.scene.tweens.killTweensOf(tin);
    tin.setScale(1.1, 0.88);
    this.scene.tweens.add({ targets: tin, scaleX: 1, scaleY: 1, duration: 190, ease: 'Back.easeOut' });
    if (extra !== 'ginger') return;
    this.scene.tweens.killTweensOf(this.pestle);
    this.pestle.y = this.rest.y + 8;
    this.scene.tweens.add({ targets: this.pestle, y: this.rest.y, duration: 210, ease: 'Quad.easeOut' });
  }
}

/** Money on the planks and money in the tin. */
export class Till {
  private readonly scene: Phaser.Scene;
  private readonly at: Layout;
  private readonly tin: Image;
  private readonly coins = new Map<number, Image>();
  private clock = 0;

  constructor(scene: Phaser.Scene, at: Layout) {
    this.scene = scene;
    this.at = at;
    this.tin = scene.add.image(at.till.x, at.till.y, 'rush-till', 0).setOrigin(0.5, 1).setDepth(10);
  }

  get mouth(): Spot {
    return { x: this.at.till.x, y: this.at.till.y - 26 };
  }

  under(x: number, y: number): boolean {
    return Math.abs(x - this.tin.x) < 25 && y > this.tin.y - 40;
  }

  drop(coin: Coin, pile: number): void {
    const glass = this.at.glasses[coin.slot];
    const [x, y] = [glass.x + COIN.x - pile * COIN.step, glass.y + COIN.y - (pile % 2) * 3];
    const image = this.scene.add.image(glass.x, glass.y - 40, coin.value >= 20 ? 'rush-note' : 'rush-coin', 0).setOrigin(0.5, 1).setDepth(9.5);
    this.coins.set(coin.id, image);
    this.scene.tweens.add({ targets: image, x, duration: 260 });
    this.scene.tweens.add({ targets: image, y, duration: 300, ease: 'Bounce.easeOut' });
  }

  /** The coin under the pointer, by the place it was left at. */
  slotUnder(x: number, y: number, coins: readonly Coin[]): number | null {
    const found = coins.find(({ id }) => { const image = this.coins.get(id); return image && Math.abs(image.x - x) < 11 && Math.abs(image.y - 5 - y) < 12; });
    return found ? found.slot : null;
  }

  fly({ id }: Coin, order: number, then: () => void): void {
    const image = this.coins.get(id);
    if (!image) return;
    this.coins.delete(id);
    this.scene.tweens.killTweensOf(image);
    const { x, y } = this.mouth;
    this.scene.tweens.add({ targets: image, x, duration: 330, delay: order * 55, ease: 'Sine.easeInOut' });
    this.scene.tweens.add({ targets: image, y, duration: 330, delay: order * 55, ease: 'Back.easeIn', onComplete: () => {
      image.destroy();
      this.tin.setFrame(1).setScale(1.12, 0.86);
      this.scene.tweens.add({ targets: this.tin, scaleX: 1, scaleY: 1, duration: 200, ease: 'Back.easeOut' });
      then();
    } });
  }

  roll({ id }: Coin): void {
    const image = this.coins.get(id);
    if (!image) return;
    this.coins.delete(id);
    this.scene.tweens.add({ targets: image, x: image.x - 26, y: this.at.edge - 2, alpha: 0, duration: 420, ease: 'Quad.easeIn', onComplete: () => image.destroy() });
  }

  update(dt: number, coins: readonly Coin[]): void {
    this.clock += dt;
    for (const { id, age, value } of coins) {
      const image = this.coins.get(id);
      if (!image) continue;
      if (value < 20) image.setFrame(age > ROLLS - 2 ? Math.floor(this.clock * 14) % 4 : 0);
      image.setAlpha(age > ROLLS - 2 && Math.floor(this.clock * 8) % 2 ? 0.55 : 1);
    }
  }
}

/** The kettle, the hand that holds it, and the stream. */
export class Kettle {
  private readonly image: Image;
  private readonly stream: Phaser.GameObjects.Graphics;
  private readonly mark: Image;
  private lifted = 0;
  private clock = 0;
  private wetIn = 0;

  constructor(scene: Phaser.Scene) {
    this.image = scene.add.image(0, 0, 'rush-kettle', 0).setOrigin(0).setDepth(14);
    this.stream = scene.add.graphics().setDepth(13);
    this.mark = scene.add.image(0, 0, 'rush-pointer').setDepth(8);
  }

  hide(): void {
    this.image.setVisible(false);
    this.mark.setVisible(false);
    this.stream.clear();
  }

  /** `rim` is the mouth of the glass and `foot` its bottom. `level` is how far up the tea stands. */
  update(dt: number, rim: Spot, foot: Spot, level: number, pouring: boolean, dust: Dust): void {
    this.clock += dt;
    this.lifted += ((pouring ? 1 : 0) - this.lifted) * Math.min(1, dt * (pouring ? 2.4 : 14));
    const height = 10 + this.lifted * 16;
    const goal = pouring ? { x: rim.x - 2, y: rim.y - height - 30 } : { x: rim.x + 13, y: foot.y - 46 };
    const quick = Math.min(1, dt * 24);
    this.image.x += (goal.x - this.image.x) * quick;
    this.image.y += (goal.y - this.image.y) * quick;
    if (Math.hypot(goal.x - this.image.x, goal.y - this.image.y) < 1) this.image.setPosition(Math.round(goal.x), Math.round(goal.y));
    this.image.setFrame(pouring ? 1 : 0).setVisible(true);
    this.mark.setPosition(foot.x, foot.y - 1).setVisible(true);
    this.stream.clear();
    if (pouring) this.pour(dt, rim, foot, level, dust);
  }

  private pour(dt: number, rim: Spot, foot: Spot, level: number, dust: Dust): void {
    const from = Math.round(this.image.y + 31);
    const to = Math.round(foot.y - 4 - level * (foot.y - rim.y - 6));
    for (let y = from; y < to; y++) {
      const x = Math.round(rim.x + Math.sin(this.clock * 26 + y * 0.35) * 0.7);
      this.stream.fillStyle(0xa8672f).fillRect(x - 1, y, 3, 1).fillStyle(0xe0a45e).fillRect(x - 1, y, 1, 1);
    }
    this.wetIn -= dt;
    if (this.wetIn > 0) return;
    this.wetIn = 0.09;
    dust.splash(rim.x, to, 1);
    dust.puff(rim.x, rim.y - 3);
  }
}
