import type Phaser from 'phaser';
import { findStars, knows, terraceOf } from '../../life/rooftop.ts';
import { clearness, FIGURE_IDS, FIGURES, starry, upTonight, type Figure, type FigureId } from '../../life/stars.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import type { Lift } from './lift.ts';
import type { Part } from './part.ts';
import { at } from './spots.ts';

/** Where a figure hangs, from the corner of the stage. */
const PLACE = { x: 350, y: 7 } as const;
const LINE_EVERY = 0.34;
const CLEAR_ENOUGH = 0.3;

/** Lying on his back, learning the names of things that are older than rent. */
export class Stargazing implements Part {
  private readonly world: World;
  private readonly lift: Lift;
  private readonly ink: Phaser.GameObjects.Graphics;
  private figure: FigureId | null = null;
  /** Lines drawn so far. Fractions are a line on its way. */
  private drawn = 0;
  private naming = false;
  private asking: Phaser.Time.TimerEvent | null = null;
  private fade = 0;
  private age = 0;

  constructor(world: World, lift: Lift) {
    this.world = world;
    this.lift = lift;
    this.ink = world.scene.add.graphics().setDepth(DEPTH_GLOW + 4);
  }

  get looking(): boolean {
    return this.figure !== null;
  }

  /** Why there is nothing to see, or null. */
  problem(): string | null {
    const { day, minuteOfDay } = this.world.state;
    if (!starry(minuteOfDay)) return 'It is still today up there.';
    if (clearness(day, minuteOfDay) < CLEAR_ENOUGH) return 'Nothing. One orange lid from here to Haryana.';
    return null;
  }

  start(): void {
    const { state } = this.world;
    const up = upTonight(state.day);
    const unknown = up.filter(id => !knows(state, id));
    if (unknown.length && terraceOf(state).starsOn === state.day) return this.world.speak('One name a night. Otherwise they get mixed up, like the flatmates.', 3200);
    this.figure = (unknown.length ? unknown : up)[state.day % (unknown.length || up.length)];
    Object.assign(this, { drawn: 0, naming: false, fade: 1 });
    this.lift.look(this, true);
    if (knows(state, this.figure)) return this.connect();
    this.askIn(1300);
  }

  private askIn(ms: number): void {
    this.asking = this.world.scene.time.delayedCall(ms, () => this.ask());
  }

  /** Three names, one of them right. The others are out of season, or have wheels. */
  private ask(): void {
    const { world, figure } = this;
    if (!figure || !world.free) return this.stop();
    const { day } = world.state;
    const asleep = FIGURE_IDS.find(id => !upTonight(day).includes(id));
    const names = [figure, asleep, 'plane' as const].filter(id => id !== undefined);
    const options = names.map((_, i) => names[(i + day) % names.length])
      .map(id => ({ id, icon: 'stars' as const, label: id === 'plane' ? 'A flight from Dubai, holding' : `${FIGURES[id].name}, ${FIGURES[id].also}` }));
    world.menu({ title: 'A few that belong together. Who is it?', options }, id => this.guess(id), { cancel: 'Just stars. Let them be', onCancel: () => this.stop() });
  }

  private guess(id: string): void {
    if (id === this.figure) return this.connect();
    this.world.audio.cue('error', { volume: 0.06 });
    this.world.speak(id === 'plane' ? 'It has not moved for a minute. Even for Dubai that is slow.' : 'No. That one sleeps in this season. Look again.', 2600);
    this.askIn(1700);
  }

  private connect(): void {
    this.naming = true;
  }

  private found(id: FigureId): void {
    const { world } = this;
    const { name, also, line }: Figure = FIGURES[id];
    const fresh = !knows(world.state, id);
    world.speak(line, 6000);
    if (!fresh) return;
    world.apply(state => findStars(state, id));
    world.audio.cue('quest', { volume: 0.1 });
    world.toast(`${name} · ${also}`, { text: `${terraceOf(world.state).stars.length} of ${FIGURE_IDS.length} figures over the roof`, tone: 'gold', icon: 'stars' });
  }

  stop(): void {
    this.figure = null;
    this.asking?.remove();
    this.lift.look(this, false);
    this.ink.clear();
  }

  update(dt: number): void {
    this.age += dt;
    if (!this.figure) return;
    const { points, lines }: Figure = FIGURES[this.figure];
    if (this.naming && this.drawn < lines.length) this.join(dt, lines.length);
    else if (this.naming) this.fade -= dt / 9;
    if (this.fade <= 0) return this.stop();
    this.ink.clear();
    const drawnTo = Math.floor(this.drawn);
    lines.slice(0, drawnTo + 1).forEach(([from, to], i) => this.thread(points[from], points[to], i < drawnTo ? 1 : this.drawn % 1));
    points.forEach(([x, y], i) => this.star(x, y, i));
  }

  private join(dt: number, count: number): void {
    const before = Math.floor(this.drawn);
    this.drawn = Math.min(count, this.drawn + dt / LINE_EVERY);
    if (Math.floor(this.drawn) !== before) this.world.audio.cue('tick', { volume: 0.06, rate: 1 + this.drawn * 0.08 });
    if (this.drawn === count) this.found(this.figure!);
  }

  private thread(from: readonly [number, number], to: readonly [number, number], share: number): void {
    const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
    this.ink.fillStyle(0x9fc4ff, 0.55 * Math.min(1, this.fade * 3));
    for (let i = 2; i < steps * share - 1; i++) {
      if (i % 3 === 2) continue;
      const spot = at(PLACE.x + from[0] + (to[0] - from[0]) * i / steps, PLACE.y + from[1] + (to[1] - from[1]) * i / steps);
      this.ink.fillRect(Math.round(spot.x), Math.round(spot.y), 1, 1);
    }
  }

  private star(x: number, y: number, index: number): void {
    const { x: sx, y: sy } = at(PLACE.x + x, PLACE.y + y);
    const alpha = Math.min(1, this.fade * 3) * (0.75 + 0.25 * Math.sin(this.age * 3 + index * 2));
    this.ink.fillStyle(0xffffff, alpha).fillRect(sx, sy, 1, 1);
    this.ink.fillStyle(0xcfe0ff, alpha * 0.6).fillRect(sx - 1, sy, 3, 1).fillRect(sx, sy - 1, 1, 3);
  }
}
