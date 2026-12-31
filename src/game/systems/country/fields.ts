import type Phaser from 'phaser';
import { seasonOf } from '../../calendar.ts';
import { ACRE_IDS, PLACES, stripsOf } from '../../art/country/acres.ts';
import { FIELDS, ROW_GAP, SEGMENT, standing, SWAYS, THEIR_YEARS, TUFT, type Field, type Stage } from '../../art/country/crops.ts';
import { place, ROWS, STRIP } from '../../art/country/plan.ts';
import { farmOf, holds, SAMPLES, THROWS } from '../../life/farm.ts';
import { growth, phaseOf } from '../../life/farm/crops.ts';
import { feel, moisture } from '../../life/farm/soil.ts';
import { skyAt } from '../../weather.ts';
import type { World } from '../world.ts';
import { CROPS } from './painter.ts';

type Image = Phaser.GameObjects.Image;
interface Row { x: number; y: number; name: string; swaying: boolean; flip: boolean }

const LOOK_AROUND = 0.25;
const MARGIN = 70;
/** Wind that lays a field flat, and pixels between two gusts. */
const GALE = 90;
const WAVE = 190;
/** How much of a bend in the plough’s way shows in the rows. */
const WANDER = 0.6;
/** Where a stretch of somebody's crop begins along a strip, so that the last one ends where the strip does. */
const STRETCHES = [0, 64, 128, 192, 256, STRIP.w - SEGMENT] as const;
/** Steps in which wet earth gets darker. */
const SHADES = 20;

const stageOf = (grown: number): Stage => grown >= 1 ? 3 : grown > 0.55 ? 2 : grown > 0.18 ? 1 : 0;
const rowY = (index: number, row: number): number => PLACES[index].y + 8 + row * 11;

/** Rows of everything that grows. Only those in the picture exist, so he can ride through all of it. */
export class Fields {
  private rows: Row[] = [];
  private readonly pool: Image[] = [];
  private shown: Array<{ row: Row; image: Image }> = [];
  private lookIn = 0;
  private clock = 0;
  private wind = 0;
  /** Under the furrows, how wet it is. */
  private readonly damp: Phaser.GameObjects.Graphics;
  private readonly soil: Phaser.GameObjects.Graphics;
  /** The sickle changes what stands before the harvest is written down. */
  private cutTo: number[] = [];
  private grown = '';
  private wet = '';

  constructor(private readonly world: World) {
    this.damp = world.scene.add.graphics().setDepth(1.05);
    this.soil = world.scene.add.graphics().setDepth(1.1);
    this.refresh();
  }

  /** Everything the rows are drawn from. */
  private get now(): string {
    const { state } = this.world;
    return JSON.stringify([state.day, farmOf(state).strips, ACRE_IDS.map(id => holds(state, id)), PLACES.map((_, i) => feel(state, i) === 'dry')]);
  }

  /** After a night or a season. Work in progress is not in the state yet, so the clock alone must not wipe it away. */
  grow(): void {
    if (this.grown !== this.now) this.refresh();
    else this.drawDamp();
  }

  /** The way it is written down, whatever has just been going on out there. */
  refresh(): void {
    this.grown = this.now;
    this.cutTo = PLACES.map(() => 0);
    this.rows = [...this.theirs(), ...this.his()];
    this.lookIn = 0;
    this.drawFurrows();
    this.drawDamp();
  }

  /** As far as the sickle has come, from the west end, 0 to 1. */
  cut(index: number, share: number): void {
    this.cutTo[index] = share;
    this.rows = [...this.theirs(), ...this.his()];
    this.lookIn = 0;
  }

  // --- The soil ---

  /** Dark where it is wet, pale where it is dust, and a sheet of sky where it is a pond. */
  private drawDamp(): void {
    const { state } = this.world;
    const shares = PLACES.map((_, i) => Math.round(moisture(state, i) * SHADES) / SHADES);
    if (shares.join() === this.wet) return;
    this.wet = shares.join();
    this.damp.clear();
    for (const [i, share] of shares.entries()) this.wetten(i, share);
  }

  private wetten(index: number, share: number): void {
    const { x, y } = place(PLACES[index]);
    if (share < 0.3) this.damp.fillStyle(0xe8d0a0, 0.34 * (1 - share / 0.3)).fillRect(x, y, STRIP.w, STRIP.h);
    else this.damp.fillStyle(0x2a1a10, Math.min(0.42, (share - 0.3) * 0.62)).fillRect(x, y, STRIP.w, STRIP.h);
    if (share <= 0.95) return;
    const deep = Math.min(1, (share - 0.95) / 0.2);
    for (let row = 0; row <= ROWS; row++) {
      this.damp.fillStyle(0x7fb0b8, 0.35 + 0.35 * deep).fillRect(x + 2, y + 1 + row * 11, STRIP.w - 4, 3 + Math.round(deep * 3));
      for (let i = 0; i < 9; i++) this.damp.fillStyle(0xd8eef0, 0.7).fillRect(x + 8 + (i * 43 + row * 17) % (STRIP.w - 20), y + 2 + row * 11, 7, 1);
    }
  }

  private drawFurrows(): void {
    this.soil.clear();
    for (const [s, { furrows }] of farmOf(this.world.state).strips.entries()) {
      for (const [pass, furrow] of furrows.entries()) for (const [i, offset] of furrow.entries()) this.scratch(s, pass, PLACES[s].x + STRIP.w * (i + 0.5) / SAMPLES, offset);
    }
  }

  /** One step of a furrow, where the plough really went. */
  scratch(index: number, pass: number, x: number, offset: number): void {
    const step = STRIP.w / SAMPLES;
    for (const row of pass ? [2, 3] : [0, 1]) {
      const at = place({ x: x - step / 2, y: rowY(index, row) + Math.round(offset * WANDER) });
      this.soil.fillStyle(0x3a2618, 0.5).fillRect(Math.round(at.x), at.y, Math.ceil(step), 3).fillStyle(0xe8c090, 0.45).fillRect(Math.round(at.x), at.y - 2, Math.ceil(step), 1);
    }
  }

  // --- What grows ---

  private nameOf(field: Pick<Field, 'year'>): string | null {
    const crop = standing(field, seasonOf(this.world.state.day).id);
    if (crop === 'ploughed' || crop === 'flooded') return null;
    return crop === 'stubble' ? 'row-stubble' : `row-${crop[0]}-${crop[1]}`;
  }

  private theirs(): Row[] {
    return [...FIELDS.flatMap(field => {
      const name = this.nameOf(field);
      const [left, top, w, h] = field.rect;
      const rows: Row[] = [];
      if (name) for (let y = ROW_GAP; y <= h; y += ROW_GAP) for (let x = 0; x < w; x += SEGMENT) {
        const at = place({ x: left + x, y: top + y });
        rows.push({ ...at, name, swaying: name !== 'row-stubble', flip: (y / ROW_GAP + x / SEGMENT) % 2 === 1 });
      }
      return rows;
    }), ...this.unsold()];
  }

  /** Whatever the owner has sown on land that he could buy. */
  private unsold(): Row[] {
    return (['ribbon', 'long', 'corner'] as const).filter(id => !holds(this.world.state, id)).flatMap(id => {
      const name = this.nameOf(THEIR_YEARS[id]);
      if (!name) return [];
      return stripsOf(id).flatMap(s => Array.from({ length: ROWS }, (_, r) => STRETCHES.map((x, i) =>
        ({ ...place({ x: PLACES[s].x + x, y: rowY(s, r) + 1 }), name, swaying: name !== 'row-stubble', flip: (r + i) % 2 === 1 }))).flat());
    });
  }

  /** His own come up exactly where the plough went and the seed fell, whatever that says about him. */
  private his(): Row[] {
    const { state } = this.world;
    return farmOf(state).strips.flatMap((strip, s) => {
      if (!strip.crop || phaseOf(strip, state.day) === 'bare') return [];
      const name = `tuft-${strip.crop}-${stageOf(growth(strip, state.day))}${feel(state, s) === 'dry' ? '-limp' : ''}`;
      const rows: Row[] = [];
      for (let i = 0; i < THROWS; i++) for (let r = 0; r < ROWS; r++) {
        if (i / THROWS < this.cutTo[s] || !strip.seeds[i] || (strip.lost > 0.05 && (i * 7 + r * 5) % 20 < strip.lost * 20)) continue;
        const furrow = strip.furrows[r < ROWS / 2 ? 0 : 1] ?? [];
        const wander = furrow[Math.floor(i / THROWS * SAMPLES)] ?? 0;
        rows.push({ ...place({ x: PLACES[s].x + 2 + i * (STRIP.w / THROWS), y: rowY(s, r) + Math.round(wander * WANDER) }), name, swaying: true, flip: (i + r) % 2 === 1 });
      }
      return rows;
    });
  }

  private image(i: number): Image {
    return this.pool[i] ??= this.world.scene.add.image(0, 0, CROPS, 'row-stubble:0').setOrigin(0, 1);
  }

  private lookAround(): void {
    this.lookIn = LOOK_AROUND;
    const { day, minuteOfDay } = this.world.state;
    this.wind = Math.min(1, 0.35 + Math.abs(skyAt(day, minuteOfDay).wind) / GALE);
    const { x, y, right, bottom } = this.world.scene.cameras.main.worldView;
    const seen = this.rows.filter(row => row.x > x - MARGIN - SEGMENT && row.x < right + MARGIN && row.y > y - 10 && row.y < bottom + 60);
    this.shown = seen.map((row, i) => ({ row, image: this.image(i).setFlipX(row.flip).setPosition(row.x, row.y).setDepth(row.y).setVisible(true) }));
    for (let i = seen.length; i < this.pool.length; i++) this.pool[i].setVisible(false);
  }

  /** Gusts cross the fields from the west, and part around whoever is wading through. */
  update(dt: number): void {
    this.clock += dt * (0.8 + this.wind);
    if ((this.lookIn -= dt) <= 0) this.lookAround();
    const { x: px, y: py } = this.world.player;
    for (const { row, image } of this.shown) {
      const wave = Math.sin(row.x / WAVE * 6 + row.y / 47 - this.clock * 2.6) + Math.sin(this.clock * 0.7 + row.x / 400) * 0.6;
      const middle = row.x + (image.width || TUFT) / 2;
      const parted = Math.abs(py - row.y) < 10 && Math.abs(px - middle) < image.width / 2 + 5;
      const lean = parted ? (px > middle ? 0 : 2) : wave * this.wind > 0.55 ? 2 : wave * this.wind < -0.75 ? 0 : 1;
      const frame = `${row.name}:${row.swaying ? lean % SWAYS : 0}`;
      if (image.frame.name !== frame) image.setFrame(frame);
    }
  }
}
