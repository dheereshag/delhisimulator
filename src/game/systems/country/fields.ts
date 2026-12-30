import type Phaser from 'phaser';
import { seasonOf } from '../../calendar.ts';
import { FIELDS, ROW_GAP, SEGMENT, standing, SWAYS, TUFT, type Stage } from '../../art/country/crops.ts';
import { place, rowY, ROWS, STRIP } from '../../art/country/plan.ts';
import { farmOf, SAMPLES, THROWS } from '../../life/farm.ts';
import { growth, phaseOf } from '../../life/farm/crops.ts';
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

const stageOf = (grown: number): Stage => grown >= 1 ? 3 : grown > 0.55 ? 2 : grown > 0.18 ? 1 : 0;

/** Rows of everything that grows. Only those in the picture exist, so he can ride through all of it. */
export class Fields {
  private rows: Row[] = [];
  private readonly pool: Image[] = [];
  private shown: Array<{ row: Row; image: Image }> = [];
  private lookIn = 0;
  private clock = 0;
  private wind = 0;
  private readonly soil: Phaser.GameObjects.Graphics;
  /** The sickle changes what stands before the harvest is written down. */
  private cutTo = [0, 0];
  private grown = '';

  constructor(private readonly world: World) {
    this.soil = world.scene.add.graphics().setDepth(1.1);
    this.refresh();
  }

  /** After a night or a season. Work in progress is not in the state yet, so the clock alone must not wipe it away. */
  grow(): void {
    const { day } = this.world.state;
    if (this.grown !== JSON.stringify([day, farmOf(this.world.state).strips])) this.refresh();
  }

  /** The way it is written down, whatever has just been going on out there. */
  refresh(): void {
    const { day } = this.world.state;
    this.grown = JSON.stringify([day, farmOf(this.world.state).strips]);
    this.cutTo = [0, 0];
    this.rows = [...this.theirs(), ...this.his()];
    this.lookIn = 0;
    this.drawFurrows();
  }

  /** As far as the sickle has come, from the west end, 0 to 1. */
  cut(index: number, share: number): void {
    this.cutTo[index] = share;
    this.rows = [...this.theirs(), ...this.his()];
    this.lookIn = 0;
  }

  // --- The soil ---

  private drawFurrows(): void {
    this.soil.clear();
    for (const [s, { furrows }] of farmOf(this.world.state).strips.entries()) {
      for (const [pass, furrow] of furrows.entries()) for (const [i, offset] of furrow.entries()) this.scratch(s, pass, STRIP.x + STRIP.w * (i + 0.5) / SAMPLES, offset);
    }
  }

  /** One step of a furrow, where the plough really went. */
  scratch(index: number, pass: number, x: number, offset: number): void {
    const step = STRIP.w / SAMPLES;
    for (const row of pass ? [2, 3] : [0, 1]) {
      const at = place({ x: x - step / 2, y: rowY(index, row) + Math.round(offset * WANDER) });
      this.soil.fillStyle(0x6b4d33).fillRect(Math.round(at.x), at.y, Math.ceil(step), 3).fillStyle(0xc09a6e).fillRect(Math.round(at.x), at.y - 2, Math.ceil(step), 1);
    }
  }

  private theirs(): Row[] {
    const { day } = this.world.state;
    return FIELDS.flatMap(field => {
      const crop = standing(field, seasonOf(day).id);
      if (crop === 'ploughed' || crop === 'flooded') return [];
      const name = crop === 'stubble' ? 'row-stubble' : `row-${crop[0]}-${crop[1]}`;
      const [left, top, w, h] = field.rect;
      const rows: Row[] = [];
      for (let y = ROW_GAP; y <= h; y += ROW_GAP) for (let x = 0; x < w; x += SEGMENT) {
        const at = place({ x: left + x, y: top + y });
        rows.push({ ...at, name, swaying: crop !== 'stubble', flip: (y / ROW_GAP + x / SEGMENT) % 2 === 1 });
      }
      return rows;
    });
  }

  /** His own come up exactly where the plough went and the seed fell, whatever that says about him. */
  private his(): Row[] {
    const { state } = this.world;
    return farmOf(state).strips.flatMap((strip, s) => {
      if (!strip.crop || phaseOf(strip, state.day) === 'bare') return [];
      const name = `tuft-${strip.crop}-${stageOf(growth(strip, state.day))}`;
      const rows: Row[] = [];
      for (let i = 0; i < THROWS; i++) for (let r = 0; r < ROWS; r++) {
        if (i / THROWS < this.cutTo[s] || !strip.seeds[i] || (strip.lost > 0.05 && (i * 7 + r * 5) % 20 < strip.lost * 20)) continue;
        const furrow = strip.furrows[r < ROWS / 2 ? 0 : 1] ?? [];
        const wander = furrow[Math.floor(i / THROWS * SAMPLES)] ?? 0;
        rows.push({ ...place({ x: STRIP.x + 2 + i * (STRIP.w / THROWS), y: rowY(s, r) + Math.round(wander * WANDER) }), name, swaying: true, flip: (i + r) % 2 === 1 });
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
