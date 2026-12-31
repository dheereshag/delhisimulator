import type Phaser from 'phaser';
import { BED, Gravel } from '../rules/japan.ts';
import type { Act, ActStage } from '../stage.ts';
import { backcloth, local, walking, type Image } from './kit.ts';

const CELL = { w: 30, h: 24 } as const;
const STEP = 0.16;
const RITSU = ['Slowly. It has been here since 1488.', 'Do not look at the end. Look at the rake.', 'Ah. A corner. I know that corner.', 'Breathe out when you turn.'];

/** Seconds in which the second press counts. */
const SURE = 3;

/** One line, without lifting the rake, and out of it again without a footprint. */
export class Rake implements Act {
  private readonly garden: Gravel;
  private readonly sand: Phaser.GameObjects.Graphics;
  private readonly me: Image;
  private readonly rake: Phaser.GameObjects.Graphics;
  private readonly left: number;
  private readonly top: number;
  private moving = 0;
  private from = { x: 0, y: 0 };
  private way: readonly [number, number] = [1, 0];
  private sureUntil = 0;
  private readonly held: readonly (readonly [() => boolean, number, number])[];

  constructor(private readonly stage: ActStage) {
    const { scene, w, h } = stage;
    this.garden = new Gravel(stage.state.day);
    this.left = Math.round((w - BED.w * CELL.w) / 2);
    this.top = h - BED.h * CELL.h - 16;
    backcloth(stage, 'kyoto', { x: 814 - w / 2, y: 300 - h, scale: 1, without: ['bell', 'rakeStand', 'crown'] });
    this.sand = scene.add.graphics().setDepth(8);
    this.rake = scene.add.graphics().setDepth(11);
    this.stones();
    this.me = stage.me(0, 0, 12, 0);
    local(stage, 'kyoto', 'ritsu', this.left - 20, this.top + 74, 12, 9);
    this.from = { x: this.garden.x, y: this.garden.y };
    this.held = [[stage.hold('A LEFT'), -1, 0], [stage.hold('D RIGHT'), 1, 0], [stage.hold('W UP'), 0, -1], [stage.hold('S DOWN'), 0, 1]];
    stage.press('SPACE E', () => this.leave());
    stage.audio.bed('birds', 0.1);
    stage.say('Every spot, once. Do not step on what is done.', w / 2, 74, 4);
    this.paint();
    this.draw();
  }

  private stones(): void {
    const { scene } = this.stage;
    const pen = scene.add.graphics().setDepth(10);
    for (let y = 0; y < BED.h; y++) for (let x = 0; x < BED.w; x++) {
      if (this.garden.at(x, y) !== 'stone') continue;
      const [cx, cy] = [this.left + (x + 0.5) * CELL.w, this.top + (y + 0.5) * CELL.h];
      pen.fillStyle(0x5f7a4c, 1).fillEllipse(cx, cy + 3, 26, 14).fillStyle(0x55585c, 1).fillEllipse(cx, cy - 2, 19, 16).fillStyle(0x8a8f92, 1).fillEllipse(cx - 3, cy - 5, 9, 7);
    }
  }

  /** Only the last bit has changed, but the sand is cheap. */
  private paint(): void {
    const { sand, garden, left, top } = this;
    sand.clear().fillStyle(0x6a5a48, 1).fillRect(left - 5, top - 5, BED.w * CELL.w + 10, BED.h * CELL.h + 10).fillStyle(0xd8d2c0, 1).fillRect(left, top, BED.w * CELL.w, BED.h * CELL.h);
    sand.fillStyle(0xc4bda8, 1);
    for (let i = 0; i < 320; i++) sand.fillRect(left + (i * 53) % (BED.w * CELL.w), top + (i * 37) % (BED.h * CELL.h), 1, 1);
    for (let y = 0; y < BED.h; y++) for (let x = 0; x < BED.w; x++) {
      const cell = garden.at(x, y);
      if (!Array.isArray(cell)) continue;
      const [px, py] = [left + x * CELL.w, top + y * CELL.h];
      sand.fillStyle(0xebe6d8, 1).fillRect(px, py, CELL.w, CELL.h).fillStyle(0xa89f88, 1);
      for (let i = 0; i < 5; i++) if (cell[0]) sand.fillRect(px, py + 2 + i * 5, CELL.w, 1); else sand.fillRect(px + 3 + i * 6, py, 1, CELL.h);
    }
  }

  /** The space bar is easily touched, and half an hour of raking is not easily done again. */
  private leave(): void {
    const { stage, garden } = this;
    if (garden.steps < 6) return;
    if (stage.clock < this.sureUntil) return this.close();
    this.sureUntil = stage.clock + SURE;
    stage.say('Already? Once more, and I believe you.', this.left, this.top + 44, SURE);
  }

  private close(): void {
    const { garden, stage } = this;
    stage.end({ quality: garden.quality, score: Math.round(garden.quality * 100), words: garden.done >= 1 ? 'Every stone, one line' : `${Math.round(garden.done * 100)} in a hundred, and a leaf` });
  }

  update(dt: number): void {
    const { garden, stage } = this;
    if (this.moving > 0) this.moving = Math.max(0, this.moving - dt / STEP);
    else if (!garden.stuck) this.step();
    if (garden.stuck && !this.moving) {
      stage.end({ quality: garden.quality, score: Math.round(garden.quality * 100), words: garden.done >= 1 ? 'Every stone, one line' : 'Into the corner with me' });
    }
    this.draw();
  }

  private step(): void {
    const { garden, stage } = this;
    const [, dx, dy] = this.held.find(([down]) => down()) ?? [null, 0, 0];
    if (!dx && !dy) return;
    this.from = { x: garden.x, y: garden.y };
    if (!garden.go(dx, dy)) return;
    this.way = [dx, dy];
    this.moving = 1;
    stage.audio.cue('whoosh', { volume: 0.03, rate: 1.5 });
    this.paint();
    if (garden.steps % 14 === 5) stage.say(RITSU[Math.floor(garden.steps / 14) % RITSU.length], this.left, this.top + 44, 2.8);
  }

  private draw(): void {
    const { garden, from, moving, left, top, way: [dx, dy], me, rake, stage } = this;
    const x = left + (garden.x + 0.5 - (garden.x - from.x) * moving) * CELL.w;
    const y = top + (garden.y + 0.5 - (garden.y - from.y) * moving) * CELL.h;
    me.setPosition(Math.round(x), Math.round(y + 9)).setDepth(12 + y / 1000).setFrame(walking(stage.clock, moving ? -dx : dx, moving ? -dy : dy));
    rake.clear().fillStyle(0x8a5a34, 1);
    if (dx) rake.fillRect(Math.round(x - (dx > 0 ? 18 : 0)), Math.round(y - 1), 18, 2).fillRect(Math.round(x - dx * 18), Math.round(y - 9), 2, 18);
    else rake.fillRect(Math.round(x - 1), Math.round(y - (dy > 0 ? 14 : 0)), 2, 14).fillRect(Math.round(x - 11), Math.round(y - dy * 14), 22, 2);
  }

  view(): ReturnType<Act['view']> {
    return { title: 'The gravel garden', stats: [['Raked', `${Math.round(this.garden.done * 100)}%`]], hint: 'Arrow keys: rake on, never over what is done · Space, twice: step out' };
  }
}
