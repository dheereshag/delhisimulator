import type Phaser from 'phaser';
import { blackboard, type Chalked } from '../../art/cricket/board.ts';
import { CANVAS } from '../../art/cricket/ground.ts';
import { paintMaidan } from '../../art/cricket/maidan.ts';
import { cricketProps } from '../../art/cricket/props.ts';
import { HOURS, paintSky, type HourId } from '../../art/cricket/sky.ts';
import { render, type Sprite } from '../../art/pix.ts';
import { registerSprite } from '../../textures.ts';
import type { Bits } from './bits.ts';
import { depthOf } from './cast.ts';
import { CAR, GROUND, PITCH, project, TREE, WASHING, WINDOW, type Vec } from './field.ts';

const BOARD = 'cricket-board';
const SKY = -2000;
const FAR = -1500;

/** The ground with everything on it that is not a person. */
export class Stage {
  readonly hour: (typeof HOURS)[HourId];
  private readonly scene: Phaser.Scene;
  private readonly bits: Bits;
  private readonly tree: Phaser.GameObjects.Image;
  private readonly car: Phaser.GameObjects.Image;
  private readonly washing: Phaser.GameObjects.Image;
  private readonly stumps: Phaser.GameObjects.Image;
  private readonly bricks: Phaser.GameObjects.Image;
  private readonly board: Phaser.GameObjects.Image;
  private readonly kites: { image: Phaser.GameObjects.Image; phase: number }[];
  private readonly train: Phaser.GameObjects.Image;
  private flying: { image: Phaser.GameObjects.Image; p: Vec; v: Vec; turn: number }[] = [];
  private clock = 0;
  private treeShakes = 0;
  private sheetSwings = 0;
  private alarm = 0;

  constructor(scene: Phaser.Scene, bits: Bits, hour: HourId, cup: boolean) {
    this.scene = scene;
    this.bits = bits;
    this.hour = HOURS[hour];
    this.paint(hour);
    this.tree = this.thing('tree', TREE);
    this.car = this.thing('car', { x: (CAR.x1 + CAR.x2) / 2, z: CAR.z1 });
    this.washing = this.thing('washing', { x: (WASHING.x1 + WASHING.x2) / 2, z: WASHING.z });
    this.stumps = this.thing('stumps', { x: 0, z: PITCH.stumps[0] });
    this.bricks = this.thing('bricks', { x: 0, z: PITCH.stumps[1] });
    this.board = scene.add.image(...this.spot({ x: 4.8, y: 0, z: GROUND.front }), this.boardTexture({ top: 'LANE 9', marks: [], low: 'V WHOEVER' })).setOrigin(0.5, 1).setDepth(depthOf(GROUND.front - 0.2)).setTint(this.hour.tint);
    this.kites = ['kite-red', 'kite-green', 'kite-pink'].map((name, i) =>
      ({ image: this.prop(name, 0, 0).setDepth(FAR), phase: i * 2.2 }));
    this.train = scene.add.image(-900, Math.round(project({ x: 0, y: 11.3, z: 78 }).y), this.trainTexture()).setOrigin(0, 1).setDepth(FAR + 1);
    if (this.hour.lamps > 0.5 || cup) this.hang('bulbs', [[-7, 14], [9, 14]]);
    if (cup) this.hang('bunting', [[-13, 22], [0, 22], [13, 22]]);
    if (this.hour.lamps > 0.5) this.lights();
  }

  // --- Setting it up ---

  private paint(hour: HourId): void {
    const { scene } = this;
    const sheet = (key: string, sprite: Sprite, depth: number): Phaser.GameObjects.Image => {
      registerSprite(scene, key, sprite);
      return scene.add.image(-CANVAS.w / 2, -CANVAS.up, key).setOrigin(0).setDepth(depth);
    };
    const size = { w: CANVAS.w, h: CANVAS.up + CANVAS.down };
    sheet('cricket-sky:' + hour, { ...size, draw: p => paintSky(p, HOURS[hour]) }, SKY);
    sheet('cricket-ground', { ...size, draw: p => p.data.set(paintMaidan().data) }, FAR + 100).setTint(this.hour.tint);
  }

  private prop(name: string, x: number, y: number): Phaser.GameObjects.Image {
    const key = 'cricket-' + name;
    registerSprite(this.scene, key, cricketProps[name as keyof typeof cricketProps]);
    return this.scene.add.image(x, y, key, 0);
  }

  private spot(at: Vec): [number, number] {
    const { x, y } = project(at);
    return [Math.round(x), Math.round(y) + 1];
  }

  private thing(name: string, { x, z }: { x: number; z: number }): Phaser.GameObjects.Image {
    return this.prop(name, ...this.spot({ x, y: 0, z })).setOrigin(0.5, 1).setDepth(depthOf(z)).setTint(this.hour.tint);
  }

  private hang(name: string, spots: readonly (readonly [number, number])[]): void {
    for (const [x, z] of spots) this.prop(name, ...this.spot({ x, y: 7.2, z })).setDepth(depthOf(z));
  }

  /** Lit windows and the glow under the bulbs. */
  private lights(): void {
    const glow = (x: number, y: number, scale: number, tint: number, alpha: number): void => {
      this.scene.add.image(x, y, 'glow').setScale(scale).setTint(tint).setAlpha(alpha).setBlendMode('ADD').setDepth(1050);
    };
    for (const [x, y, z] of [[-11.8, 4.4, 30], [-15.8, 8, 30], [-12.7, 8, 30], [12, 4.8, 30], [15.4, 6.4, 30], [-14.8, 1.4, 30], [12.6, 1.2, 30]]) glow(...this.spot({ x, y, z }), 0.32, 0xffc46a, 0.5);
    for (const [x, y, z, size] of [[-7, 5, 14, 1.9], [9, 5, 14, 1.9], [0, 2, 8, 2.6]]) glow(...this.spot({ x, y, z }), size, 0xffd08a, 0.3 * this.hour.lamps);
  }

  private trainTexture(): string {
    registerSprite(this.scene, 'cricket-train', {
      w: 150, h: 9, draw: (p) => {
        for (let i = 0; i < 5; i++) {
          p.box(i * 30, 1, 29, 7, '#d8dde2', '#ffffff', '#8c96a0');
          p.rect(i * 30, 5, 29, 1, '#d2453a');
          for (let x = 3; x < 26; x += 5) p.rect(i * 30 + x, 2, 3, 2, '#33424f');
        }
      },
    });
    return 'cricket-train';
  }

  private boardTexture(words: Chalked): string {
    if (this.scene.textures.exists(BOARD)) this.scene.textures.remove(BOARD);
    registerSprite(this.scene, BOARD, blackboard(words));
    return BOARD;
  }

  /** Rubs out the board and writes on it again. */
  chalk(words: Chalked): void {
    const sprite = render(blackboard(words));
    const texture = this.scene.textures.get(BOARD) as Phaser.Textures.CanvasTexture;
    texture.getContext().putImageData(new ImageData(sprite.data, sprite.w, sprite.h), 0, 0);
    texture.refresh();
    this.board.setTexture(BOARD, 0);
  }

  // --- What the ball does to it ---

  shakeTree(at: Vec): void {
    this.treeShakes = 0.5;
    this.bits.burst('leaf', at, 14, 1.4);
  }

  swingSheets(): void {
    this.sheetSwings = 0.9;
  }

  soundAlarm(): void {
    this.alarm = 4;
  }

  breakWindow(at: Vec): void {
    const [x, y] = this.spot({ x: (WINDOW.x1 + WINDOW.x2) / 2, y: (WINDOW.y1 + WINDOW.y2) / 2, z: GROUND.front });
    this.prop('broken-glass', x, y).setDepth(FAR + 101);
    this.bits.burst('glass', { ...at, z: GROUND.front - 0.3 }, 34, 2.6, { z: -2.5, y: 1 });
  }

  /** Stumps go where the ball was going. */
  scatterStumps(end: 0 | 1, speed: number, side: number): void {
    const z = PITCH.stumps[end];
    this.bits.burst('dust', { x: 0, y: 0.1, z }, 10, 1.4);
    if (end === 1) return void this.bricks.setFrame(1);
    this.stumps.setVisible(false);
    for (const [i, x] of [-0.12, 0, 0.12].entries()) {
      const image = this.prop('flying-stump', 0, 0).setTint(this.hour.tint);
      this.flying.push({ image, p: { x, y: 0.4, z }, v: { x: x * 9 + side * 1.4, y: 2.4 + i * 0.7, z: -Math.min(2, speed * 0.12) + i * 0.3 }, turn: i * 2.5 });
    }
  }

  repair(): void {
    for (const { image } of this.flying) image.destroy();
    this.flying = [];
    this.stumps.setVisible(true);
    this.bricks.setFrame(0);
  }

  // --- Every frame ---

  update(dt: number, wind: number): void {
    this.clock += dt;
    this.treeShakes -= dt;
    this.sheetSwings -= dt;
    this.alarm -= dt;
    this.tree.setFrame(this.treeShakes > 0 && this.treeShakes % 0.16 > 0.08 ? 1 : 0);
    this.washing.setFrame(this.sheetSwings > 0 ? 3 : Math.floor(this.clock * (1.2 + Math.abs(wind) * 0.4)) % 3);
    this.car.setFrame(this.alarm > 0 && this.alarm % 0.4 > 0.2 ? 1 : 0);
    this.kites.forEach(({ image, phase }, i) => image.setFrame(Math.floor(this.clock * 3 + i) % 2)
      .setPosition(Math.round(-110 + i * 130 + Math.sin(this.clock * 0.5 + phase) * 22), Math.round(-118 - i * 24 + Math.sin(this.clock * 0.9 + phase * 2) * 10)));
    // A train every forty seconds, with the usual gap in between.
    this.train.x = Math.round(-760 + (this.clock * 60 + 500) % 2400);
    for (const stump of this.flying) this.tumble(stump, dt);
  }

  private tumble(stump: { image: Phaser.GameObjects.Image; p: Vec; v: Vec; turn: number }, dt: number): void {
    const { image, p, v } = stump;
    if (p.y > 0.08 || v.y > 0) {
      v.y -= 9.8 * dt;
      stump.turn += dt * 14;
      p.x += v.x * dt;
      p.z += v.z * dt;
    }
    p.y = Math.max(0.08, p.y + v.y * dt);
    const lying = p.y <= 0.08;
    image.setPosition(...this.spot(p)).setFrame(lying ? 4 : Math.floor(stump.turn) % 8).setDepth(depthOf(p.z));
  }
}
