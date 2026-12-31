import type Phaser from 'phaser';
import { ACRES, ditchesOf, METER, stripsOf, PLACES, type AcreId } from '../../../art/country/acres.ts';
import { place, placeRect, ROWS, STRIP } from '../../../art/country/plan.ts';
import { stripOf } from '../../../life/farm.ts';
import { phaseOf } from '../../../life/farm/crops.ts';
import { gearOf } from '../../../life/farm/gear.ts';
import { DEPTH_AIR, DEPTH_CEILING } from '../../depth.ts';
import type { World } from '../../world.ts';
import type { Stage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;

/** Heads along a strip, and how far each one throws. */
const HEADS = [46, 138, 230, 322] as const;
const THROW = 42;
const FLOW = 210;
/** Pixels between two bamboos under the wire. */
const SPAN = 118;
/** The wire's height at the pole, on a bamboo, and at the motor. */
const [HIGH, MIDDLE, LOW] = [64, 33, 20] as const;
const FRAMES = 0.07;

/** The pump of one field with everything that hangs on it, and the water while it runs. */
export class Rig {
  private readonly pump: Image;
  private readonly box: Image;
  private readonly heads: Image[] = [];
  private readonly sticks: Image[] = [];
  private readonly pipes: Phaser.GameObjects.Graphics;
  private readonly wire: Phaser.GameObjects.Graphics;
  private readonly water: Phaser.GameObjects.Graphics;
  /** Over the leaves: what is in the air. */
  private readonly spray: Phaser.GameObjects.Graphics;
  private wall: Phaser.Physics.Arcade.StaticBody | null = null;
  private left = 0;
  private clock = 0;
  private drawn = '';

  constructor(private readonly world: World, stage: Stage, readonly id: AcreId) {
    const { pump } = ACRES[id];
    this.pump = stage.piece('diesel-pump', pump);
    this.box = stage.piece('timer-box', { x: pump.x + 21, y: pump.y + 2 });
    const { add } = world.scene;
    this.pipes = add.graphics().setDepth(1.25);
    this.water = add.graphics().setDepth(1.32);
    this.wire = add.graphics().setDepth(DEPTH_CEILING);
    this.spray = add.graphics().setDepth(DEPTH_AIR);
    for (const s of stripsOf(id)) for (const x of HEADS) this.heads.push(stage.piece('sprinkler', { x: PLACES[s].x + x, y: PLACES[s].y + 27 }));
    this.plant(stage);
    this.refresh();
  }

  /** Bamboos from the meter to the field, wherever the wire would touch somebody's hat. */
  private plant(stage: Stage): void {
    const { pump } = ACRES[this.id];
    const n = Math.floor(Math.hypot(pump.x - METER.x, pump.y - METER.y) / SPAN);
    for (let i = 1; i <= n; i++) this.sticks.push(stage.piece('stick', { x: METER.x + (pump.x - METER.x) * i / (n + 1), y: METER.y + (pump.y - METER.y) * i / (n + 1) }));
  }

  get running(): boolean { return this.left > 0; }
  /** The solar pump is a piece of the house and stands where it always did. */
  private get bought(): boolean { return gearOf(this.world.state, this.id).pump !== 'none'; }

  refresh(): void {
    const { state } = this.world;
    const { pump, spread, timer, goal, burnt } = gearOf(state, this.id);
    const now = JSON.stringify([pump, spread, timer, goal > 0, burnt]);
    if (now === this.drawn) return;
    this.drawn = now;
    this.pump.setVisible(this.bought).setFrame(`${burnt ? 'burnt' : pump === 'electric' ? 'electric' : 'diesel'}-pump:0`);
    this.box.setVisible(timer).setFrame(`timer-box:${Number(goal > 0)}`);
    for (const head of this.heads) head.setVisible(spread === 'sprinkler');
    for (const stick of this.sticks) stick.setVisible(pump === 'electric');
    this.lay(spread);
    this.hang(pump === 'electric');
    if (this.bought && !this.wall) this.wall = this.world.addWall(placeRect([ACRES[this.id].pump.x - 12, ACRES[this.id].pump.y - 9, 24, 8]));
  }

  // --- What lies about ---

  private lay(spread: 'furrow' | 'sprinkler' | 'drip'): void {
    this.pipes.clear();
    if (spread === 'furrow') return;
    const color = spread === 'drip' ? 0x26242a : 0x8d959c;
    const [first, ...rest] = ditchesOf(this.id);
    for (const [x, y, w, h] of [first, ...rest].map(placeRect)) {
      if (w < h) this.pipes.fillStyle(color).fillRect(x + 1, y, 2, h + 4).fillStyle(0xffffff, 0.25).fillRect(x + 1, y, 1, h + 4);
      else this.pipes.fillStyle(color).fillRect(x, y + 1, w, 2).fillStyle(0xffffff, 0.25).fillRect(x, y + 1, w, 1);
    }
    for (const s of stripsOf(this.id)) {
      const { x, y } = place(PLACES[s]);
      if (spread === 'sprinkler') for (const head of HEADS) this.pipes.fillStyle(color).fillRect(x + head, y - 5, 1, 32);
      else for (let row = 0; row < ROWS; row++) this.pipes.fillStyle(color).fillRect(x, y + 11 + row * 11, STRIP.w, 1);
    }
  }

  private hang(electric: boolean): void {
    this.wire.clear();
    if (!electric) return;
    const { pump } = ACRES[this.id];
    const posts = [{ ...place(METER), lift: HIGH }, ...this.sticks.map(({ x, y }) => ({ x, y, lift: MIDDLE })), { ...place(pump), lift: LOW }];
    this.wire.lineStyle(1, 0x1d1719, 0.75);
    posts.slice(1).forEach((to, i) => sag(this.wire, { x: posts[i].x, y: posts[i].y - posts[i].lift }, { x: to.x, y: to.y - to.lift }, 9));
  }

  // --- While it runs ---

  run(seconds: number): void {
    if (!this.running) this.clock = 0;
    this.left = Math.max(this.left, seconds);
  }

  stop(): void {
    this.left = 0;
    this.water.clear();
    this.spray.clear();
    if (this.bought) this.pump.setFrame(this.pump.frame.name.replace(/:\d/, ':0'));
  }

  update(dt: number): void {
    if (this.left <= 0) return;
    const before = Math.floor(this.clock / FRAMES);
    this.clock += dt;
    if ((this.left -= dt) <= 0) return this.stop();
    if (Math.floor(this.clock / FRAMES) === before) return;
    const { pump, burnt } = gearOf(this.world.state, this.id);
    if (this.bought && !burnt) this.pump.setFrame(`${pump}-pump:${1 + before % 2}`);
    this.pour();
  }

  private pour(): void {
    this.water.clear();
    this.spray.clear();
    const { state } = this.world;
    const { spread } = gearOf(state, this.id);
    const strips = stripsOf(this.id).filter(s => phaseOf(stripOf(state, s), state.day) === 'growing');
    if (spread === 'furrow') return this.fill();
    for (const s of strips) spread === 'sprinkler' ? this.rain(s) : this.drip(s);
  }

  /** Down the side and then along above every strip, with a little light on it. */
  private fill(): void {
    let gone = this.clock * FLOW;
    const [down, across] = [ditchesOf(this.id).filter(([, , w, h]) => w < h), ditchesOf(this.id).filter(([, , w, h]) => w >= h)];
    for (const [x, y, w, h] of down.map(placeRect)) this.water.fillStyle(0x6fa8b8).fillRect(x, y, w, Math.min(h + 4, gone)).fillStyle(0xd8f0f0).fillRect(x + 1, y + gone % (h + 1), 2, 4);
    gone -= 40;
    for (const [x, y, w] of across.map(placeRect)) {
      const long = Math.max(0, Math.min(w, gone));
      this.water.fillStyle(0x6fa8b8).fillRect(x, y, long, 3).fillStyle(0xd8f0f0);
      for (let i = 0; i < 5; i++) if (long > 12) this.water.fillRect(x + (this.clock * 90 + i * w / 5) % (long - 6), y + i % 2, 6, 1);
    }
  }

  /** Each head turns, and throws a bow of drops round itself. */
  private rain(s: number): void {
    const { x, y } = place(PLACES[s]);
    for (const [n, head] of HEADS.entries()) for (const arm of [0, Math.PI]) {
      const angle = this.clock * 2.6 + n * 1.3 + arm;
      for (let i = 1; i <= 9; i++) {
        const t = i / 9;
        const [fx, fy] = [Math.cos(angle - t * 0.35) * THROW * t, Math.sin(angle - t * 0.35) * THROW * 0.5 * t];
        this.spray.fillStyle(i % 3 ? 0xcfe8f0 : 0xffffff, 0.85 - t * 0.3).fillRect(Math.round(x + head + fx), Math.round(y + 12 + 15 * t * t + fy - Math.sin(t * Math.PI) * 13), 1 + i % 2, 2);
      }
    }
    this.water.fillStyle(0x7fb0b8, 0.25);
    for (const head of HEADS) this.water.fillEllipse(x + head, y + 27, THROW * 1.8, THROW * 0.9);
  }

  /** Nothing to see, which is the point. Only a wink here and there. */
  private drip(s: number): void {
    const { x, y } = place(PLACES[s]);
    for (let row = 0; row < ROWS; row++) for (let i = 0; i < 24; i++) {
      const beat = (this.clock * 2.2 + i * 0.37 + row * 0.6) % 1;
      this.water.fillStyle(0x3f6f80, 0.55).fillRect(x + 6 + i * 15, y + 13 + row * 11, 4, 2);
      if (beat < 0.35) this.water.fillStyle(0xd8f0f0).fillRect(x + 7 + i * 15, y + 11 + row * 11 + Math.round(beat * 8), 1, 2);
    }
  }

  destroy(): void {
    if (this.wall) this.world.removeWall(this.wall);
    this.wall = null;
  }
}

/** A wire between two points, and what gravity thinks of it. */
export function sag(g: Phaser.GameObjects.Graphics, from: { x: number; y: number }, to: { x: number; y: number }, depth: number): void {
  g.beginPath().moveTo(from.x, from.y);
  for (let t = 0.1; t <= 1.001; t += 0.1) g.lineTo(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + 4 * depth * t * (1 - t));
  g.strokePath();
}
