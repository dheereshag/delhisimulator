import Phaser from 'phaser';
import { kitchenArt, ROOM } from '../art/festivals/kitchen.ts';
import { registerSprite } from '../textures.ts';
import { POSE } from '../art/landmarks/folk.ts';
import { Minigame } from './base.ts';
import { ball, ready, ROUND, roll, SPOKES } from './kitchen/dough.ts';
import { full, pour, seat, type Eater } from './kitchen/row.ts';

type Image = Phaser.GameObjects.Image;
type Keys = Record<'left' | 'right' | 'up' | 'down' | 'a' | 'd' | 'w' | 's' | 'e' | 'space', Phaser.Input.Keyboard.Key>;

/** Folk and their poses come from the street, where they are already painted. */
const PEOPLE = 'street-life';
const SEATED = ['visitorWoman', 'clerk', 'sardarElder', 'girl', 'porter', 'salwar', 'coder', 'uncle', 'hijab', 'mason'] as const;
const [BREADS, PLATES] = [3, 3];
const GAP = 58;
const FIRST = 120;
const PACE = 74;
const SPONGE = 150;
/** The dirt on a plate is a grid of these. */
const [CELLS, CELL, REACH] = [15, 8, 56];

const WORDS = {
  bread: ['A woman next to me: “Turn it a little after every push. The bread turns, not you.”', '“That one looks like a map of somewhere. Good. Somebody is from there.”', '“You have stopped looking at the others. Now it goes by itself.”'],
  serve: 'Everybody on one mat, all at the same height. Stop when a hand goes up.',
  spilt: 'Some of it is on the floor. Somebody hands me a cloth, and nobody looks up.',
  wash: ['Nine thousand plates. I have three.', 'The man beside me drives a bank. Today he has the sponge.', 'My hands are wrinkled, and I have not thought about anything for an hour.'],
} as const;

/** Roll, carry, wash. There is nothing to win here, and nobody is counting. */
export class Kitchen extends Minigame {
  private keys!: Keys;
  private step: (dt: number) => void = () => {};
  private things: Phaser.GameObjects.GameObject[] = [];
  private dough: number[] = [];
  private turn = 0;
  private breads = 0;
  private pie!: Phaser.GameObjects.Graphics;
  private tool!: Image;
  private row: Eater[] = [];
  private dishes: Image[] = [];
  private palms: Image[] = [];
  private me!: Phaser.GameObjects.Sprite;
  private at = { x: 0, y: 0 };
  private dirt = new Set<number>();
  private washed = 0;
  private walked = 0;
  /** Seconds until the next small sound of work. */
  private hush = 0;

  constructor() {
    super('kitchen');
  }

  protected begin(): void {
    Object.assign(this, { things: [], breads: 0, washed: 0, walked: 0, hush: 0 });
    this.keys = this.input.keyboard!.addKeys({ left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN', a: 'A', d: 'D', w: 'W', s: 'S', e: 'E', space: 'SPACE' }, false) as Keys;
    for (const [key, sprite] of Object.entries(kitchenArt)) registerSprite(this, key, sprite);
    const camera = this.cameras.main;
    camera.setBackgroundColor(0xd8d2c4).setRoundPixels(true).setZoom(Math.max(1, Math.floor(Math.min(this.scale.width / 426, this.scale.height / 250)))).centerOn(ROOM.x, ROOM.y);
    this.input.on('pointermove', ({ worldX, worldY }: Phaser.Input.Pointer) => { this.at = { x: worldX, y: worldY }; });
    this.startBread();
  }

  update(_: number, ms: number): void {
    const dt = Math.min(0.05, ms / 1000);
    this.hush -= dt;
    this.step(dt);
  }

  private get across(): number { return Number(this.keys.d.isDown || this.keys.right.isDown) - Number(this.keys.a.isDown || this.keys.left.isDown); }
  private get along(): number { return Number(this.keys.s.isDown || this.keys.down.isDown) - Number(this.keys.w.isDown || this.keys.up.isDown); }
  private get works(): boolean { return this.keys.e.isDown || this.keys.space.isDown || this.input.activePointer.isDown; }

  /** Clears the table for the next kind of work. */
  private setTheRoom(floor: string, step: (dt: number) => void): void {
    for (const thing of this.things) thing.destroy();
    this.things = [];
    this.keep(this.add.image(0, 0, floor).setOrigin(0));
    this.step = step;
  }

  private keep<T extends Phaser.GameObjects.GameObject>(thing: T): T {
    this.things.push(thing);
    return thing;
  }

  private say(words: string, controls: string): void {
    this.hud({ title: 'The free kitchen', hint: `${words}  ·  ${controls}` });
  }

  private hum(cue: Parameters<Minigame['audio']['cue']>[0], every: number, volume: number): void {
    if (this.hush > 0) return;
    this.hush = every;
    this.audio.cue(cue, { volume, rate: 0.9 + Math.random() * 0.2 });
  }

  // --- Bread ---

  private startBread(): void {
    this.setTheRoom('kitchen-table', dt => this.rolls(dt));
    this.pie = this.keep(this.add.graphics());
    this.tool = this.keep(this.add.image(ROOM.x, ROOM.y, 'kitchen-pin').setDepth(3));
    this.newDough();
  }

  private newDough(): void {
    this.dough = ball(this.breads * 3 + this.state.day);
    this.turn = 0.4;
    this.say(WORDS.bread[this.breads], 'Hold E to roll · A and D turn the bread');
  }

  private rolls(dt: number): void {
    this.turn += this.across * dt * 1.9;
    const swing = this.works ? Math.sin(this.time.now / 110) * 26 : 0;
    if (this.works) {
      this.dough = roll(this.dough, this.turn, dt);
      this.hum('tick', 0.36, 0.02);
    }
    this.tool.setRotation(this.turn + Math.PI / 2).setPosition(ROOM.x + Math.cos(this.turn) * swing, ROOM.y + Math.sin(this.turn) * swing);
    this.drawDough();
    if (ready(this.dough)) this.bake();
  }

  private drawDough(): void {
    const { pie } = this;
    const outline = (grow: number, down: number): Phaser.Math.Vector2[] => this.dough.map((reach, i) => {
      const angle = i / SPOKES * Math.PI * 2;
      return new Phaser.Math.Vector2(Math.round(ROOM.x + Math.cos(angle) * (reach + grow)), Math.round(ROOM.y + down + Math.sin(angle) * (reach + grow)));
    });
    pie.clear().lineStyle(1, 0xfff8ea, 0.8).strokeCircle(ROOM.x, ROOM.y, ROUND);
    pie.fillStyle(0x7d5630, 0.5).fillPoints(outline(1, 4), true).fillStyle(0xcbb48c).fillPoints(outline(1, 1), true).fillStyle(0xf2e4c4).fillPoints(outline(-1, 0), true);
  }

  /** Off the board and onto somebody's pile. */
  private bake(): void {
    this.audio.cue('sizzle', { volume: 0.08 });
    const bread = this.keep(this.add.image(ROOM.x, ROOM.y, 'kitchen-thali', 0).setTint(0xf0d3a0).setScale(4).setDepth(2));
    this.tweens.add({ targets: bread, x: 548, y: 180 - this.breads * 4, scaleX: 2, scaleY: 2, duration: 380 });
    if (++this.breads < BREADS) return this.newDough();
    this.step = () => {};
    this.time.delayedCall(700, () => this.startServing());
  }

  // --- The hall ---

  private startServing(): void {
    this.setTheRoom('kitchen-hall', dt => this.serves(dt));
    this.row = seat(SEATED.length, GAP, this.state.day);
    this.row.forEach((eater, i) => this.keep(this.add.image(FIRST + eater.x, 192, PEOPLE, `${SEATED[i]}:${POSE.sit}`).setOrigin(0.5, 1).setScale(2)));
    this.dishes = this.row.map(({ x }) => this.keep(this.add.image(FIRST + x, 214, 'kitchen-thali', 0)));
    this.palms = this.row.map(({ x }) => this.keep(this.add.image(FIRST + x + 14, 190, 'kitchen-palm').setOrigin(0.5, 1).setVisible(false)));
    this.me = this.keep(this.add.sprite(FIRST - 50, 256, this.options.look as string, 9).setOrigin(0.5, 1).setScale(2).setDepth(5));
    this.tool = this.keep(this.add.image(0, 0, 'kitchen-bucket').setDepth(6));
    this.say(WORDS.serve, 'A and D walk · hold E to pour');
  }

  private serves(dt: number): void {
    const i = this.row.findIndex(({ x }) => Math.abs(FIRST + x - this.me.x) < 17);
    const pouring = this.works && i >= 0 && !this.row[i].spilt;
    const way = pouring ? 0 : this.across;
    this.walked = way ? this.walked + dt : 0;
    this.me.x = Phaser.Math.Clamp(this.me.x + way * PACE * dt, FIRST - 60, FIRST + GAP * SEATED.length);
    this.me.setFrame(pouring ? 3 : (way < 0 ? 6 : 9) + (way ? [1, 0, 2, 0][Math.floor(this.walked * 6) % 4] : 0));
    this.tool.setPosition(this.me.x + 13, this.me.y - (pouring ? 26 : 12)).setAngle(pouring ? -38 : Math.sin(this.walked * 9) * 6);
    if (pouring) this.ladle(i, dt);
    this.cameras.main.scrollX += (Phaser.Math.Clamp(this.me.x, 214, ROOM.w - 214) - this.scale.width / 2 - this.cameras.main.scrollX) * Math.min(1, dt * 5);
    if (!this.row.every(eater => full(eater)) || pouring) return;
    this.step = () => {};
    this.time.delayedCall(1100, () => this.startWashing());
  }

  private ladle(i: number, dt: number): void {
    const before = this.row[i];
    const now = this.row[i] = pour(before, dt);
    this.hum('pour', 0.5, 0.05);
    this.dishes[i].setFrame(Math.min(4, Math.ceil(now.plate / now.enough * 4)));
    if (full(now) && !full(before)) this.palms[i].setVisible(true);
    if (!now.spilt || before.spilt) return;
    this.keep(this.add.image(this.dishes[i].x + 12, 222, 'kitchen-puddle'));
    this.say(WORDS.spilt, 'A and D walk · hold E to pour');
  }

  // --- The trough ---

  private startWashing(): void {
    this.setTheRoom('kitchen-trough', dt => this.scrubs(dt));
    this.cameras.main.centerOn(ROOM.x, ROOM.y);
    this.pie = this.keep(this.add.graphics().setDepth(2));
    this.dishes = [this.keep(this.add.image(ROOM.x, ROOM.y, 'kitchen-plate').setDepth(1))];
    this.tool = this.keep(this.add.image(ROOM.x, ROOM.y, 'kitchen-sponge').setDepth(4));
    this.at = { x: ROOM.x - 80, y: ROOM.y };
    this.newPlate();
  }

  private newPlate(): void {
    this.dirt = new Set();
    for (let i = 0; i < CELLS * CELLS; i++) {
      const [x, y] = this.cell(i);
      const patch = Math.sin(x * 0.11 + this.washed * 2) + Math.cos(y * 0.13 - this.washed) + Math.sin((x + y) * 0.07);
      if (Math.hypot(x, y) < REACH && patch > -0.2) this.dirt.add(i);
    }
    this.say(WORDS.wash[this.washed], 'Scrub with the mouse, or with WASD');
  }

  /** Middle of a patch of dirt, from the middle of the plate. */
  private cell(i: number): [number, number] {
    return [(i % CELLS - (CELLS - 1) / 2) * CELL, (Math.floor(i / CELLS) - (CELLS - 1) / 2) * CELL];
  }

  private scrubs(dt: number): void {
    this.at.x = Phaser.Math.Clamp(this.at.x + this.across * SPONGE * dt, ROOM.x - 110, ROOM.x + 110);
    this.at.y = Phaser.Math.Clamp(this.at.y + this.along * SPONGE * dt, ROOM.y - 90, ROOM.y + 90);
    const moved = Math.hypot(this.at.x - this.tool.x, this.at.y - this.tool.y) > 0.3;
    this.tool.setPosition(this.at.x, this.at.y);
    if (moved) this.wipe();
    this.drawDirt();
    if (!this.dirt.size) this.stack();
  }

  /** Two coats: the sauce, and what has dried into it. */
  private drawDirt(): void {
    this.pie.clear();
    for (const [color, size, shift] of [[0xa86a1c, 8, 1], [0xd29a38, 7, 0]] as const) {
      this.pie.fillStyle(color);
      for (const i of this.dirt) {
        const [x, y] = this.cell(i);
        this.pie.fillCircle(Math.round(ROOM.x + x + (i * i) % 5 - 2), Math.round(ROOM.y + y + (i * 11) % 5 - 2 + shift), size - (i % 3) / 2);
      }
    }
  }

  private wipe(): void {
    const before = this.dirt.size;
    for (const i of this.dirt) {
      const [x, y] = this.cell(i);
      if (Math.abs(ROOM.x + x - this.at.x) < 17 && Math.abs(ROOM.y + y - this.at.y) < 13) this.dirt.delete(i);
    }
    if (this.dirt.size < before) this.hum('splash', 0.35, 0.04);
  }

  private stack(): void {
    this.audio.cue('clank', { volume: 0.07, rate: 0.9 + this.washed * 0.1 });
    const clean = this.keep(this.add.image(ROOM.x, ROOM.y, 'kitchen-plate').setDepth(3));
    this.tweens.add({ targets: clean, x: 566, y: 170 + this.washed * 6, scaleX: 0.5, scaleY: 0.3, duration: 350 });
    if (++this.washed < PLATES) return this.newPlate();
    this.step = () => {};
    this.time.delayedCall(700, () => this.finish({ finished: true, won: true, score: 0 }));
  }
}
