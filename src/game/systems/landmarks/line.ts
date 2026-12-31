import type Phaser from 'phaser';
import { dusk } from '../../city/hours.ts';
import { PIERS } from '../../city/layout.ts';
import { ARRIVES, GONE, HEADWAY, running, trainAt } from '../../city/metro.ts';
import { ring } from '../../district.ts';
import { WORLD_WIDTH } from '../../config.ts';
import { PLACES, stageAt, VIADUCT } from '../../places.ts';
import { DEPTH_CEILING, DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import { CITY_ATLAS } from './props.ts';

/** Heard by the crowd, who come out of the gates. */
export const METRO_STOPPED = 'metro:stopped';

const LAYER = { track: DEPTH_CEILING + 1, far: DEPTH_CEILING + 2, near: DEPTH_CEILING + 3, parapet: DEPTH_CEILING + 4, canopy: DEPTH_CEILING + 5 } as const;
const COACH = 150;
const COACHES = 4;
/** Bottom of the wheels on each track. Trains keep left. */
const RAILS = { east: { y: 474, depth: LAYER.near }, west: { y: 459, depth: LAYER.far } } as const;
/** How high the deck is, and so how far south its shadow falls at noon. */
const HEIGHT = 70;
const EARSHOT = 460;
const FIRST_PILLAR = 641;
const PLATFORM = PLACES.station.door.x;

interface Coach { body: Phaser.GameObjects.Image; windows: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image; offset: number }
interface Span { left: number; right: number; parts: Phaser.GameObjects.Image[] }

/** Over his head the deck goes thin, and within `fade` pixels to either side it is solid again. */
const THIN = { alpha: 0.3, clear: 50, fade: 130, haste: 7 } as const;

export const pillarName = (index: number): string => 'pillar-' + (FIRST_PILLAR + index);

/** The elevated line and the train on it. */
export class MetroLine {
  private readonly world: World;
  private readonly spans: Span[] = [];
  private readonly coaches: Coach[] = [];
  private readonly headlamp: Phaser.GameObjects.Image;
  private readonly roof: Phaser.GameObjects.Image;
  private readonly roofLight: Phaser.GameObjects.Image;
  /** 0 when he is out in the open, 1 when the deck has made way for him. */
  private thin = 0;
  private since = HEADWAY - 14;
  private eastbound = false;
  private out = false;
  private heard = false;
  private called = false;

  constructor(world: World) {
    this.world = world;
    for (let x = VIADUCT.spacing / 2; x < WORLD_WIDTH; x += VIADUCT.spacing) this.buildSpan(x);
    this.roof = this.picture('canopy', PLATFORM, VIADUCT.bottom, LAYER.canopy);
    this.roofLight = this.picture('canopy:lit', PLATFORM, VIADUCT.bottom, DEPTH_GLOW);
    for (const part of [this.roof, this.picture('gantry', ring.x, VIADUCT.bottom + 8, LAYER.canopy)]) this.addSpan([part]);
    for (const [i, { x, y }] of PIERS.entries()) this.picture(pillarName(i), x, y - 12, y + 0.1);
    for (let i = 0; i < COACHES; i++) this.coaches.push(this.buildCoach(i));
    this.headlamp = world.glow(0, 0, 0.5, { tint: 0xf4f8ff, always: true });
    this.show(false);
  }

  private picture(name: string, x: number, y: number, depth: number, frame = 0): Phaser.GameObjects.Image {
    return this.world.scene.add.image(x, y, CITY_ATLAS, `${name}:${frame}`).setOrigin(0.5, 1).setDepth(depth);
  }

  private buildSpan(x: number): void {
    this.addSpan([this.picture('track', x, VIADUCT.top + 40, LAYER.track), this.picture('parapet', x, VIADUCT.bottom, LAYER.parapet)]);
  }

  private addSpan(parts: Phaser.GameObjects.Image[]): void {
    const [{ x, width }] = parts;
    this.spans.push({ left: x - width / 2, right: x + width / 2, parts });
  }

  private buildCoach(i: number): Coach {
    const cab = i === 0 || i === COACHES - 1;
    const offset = (i - (COACHES - 1) / 2) * COACH;
    const body = this.picture('coach', 0, 0, LAYER.near, cab ? 0 : 1).setFlipX(i === 0);
    return { body, offset, windows: this.picture('coach:lit', 0, 0, DEPTH_GLOW).setFlipX(i === 0), shade: this.picture('train-shade', 0, 0, 1.2) };
  }

  private show(out: boolean): void {
    this.out = out;
    for (const { body, windows, shade } of this.coaches) for (const part of [body, windows, shade]) part.setVisible(out);
    this.headlamp.setVisible(out);
  }

  update(dt: number): void {
    this.since += dt;
    if (this.out) this.move();
    else if (this.since >= HEADWAY && running(this.world.state.minuteOfDay)) this.depart();
    this.reveal(dt);
    this.roofLight.setAlpha(dusk(this.world.state) * this.solidAt(PLATFORM));
  }

  private depart(): void {
    this.since = 0;
    this.eastbound = !this.eastbound;
    this.heard = this.called = false;
    const { y, depth } = this.eastbound ? RAILS.east : RAILS.west;
    for (const { body, windows, shade } of this.coaches) {
      body.setY(y).setDepth(depth);
      windows.setY(y);
      shade.setY(y + HEIGHT + 14);
    }
    this.show(true);
    this.move();
  }

  private move(): void {
    if (this.since > GONE) return this.show(false);
    const { at, stopped } = trainAt(this.since);
    const x = Math.round(PLATFORM + (this.eastbound ? at : -at));
    const night = dusk(this.world.state);
    for (const { body, windows, shade, offset } of this.coaches) {
      for (const part of [body, windows, shade]) part.setX(x + offset);
      windows.setAlpha(night);
      this.shutter(windows);
    }
    const front = x + (this.eastbound ? 1 : -1) * (COACH * COACHES / 2);
    this.headlamp.setPosition(front, this.coaches[0].body.y - 10).setAlpha(0.8 * night);
    this.sound(front, stopped);
  }

  /** Rolling thunder when it comes over him, and two polite notes at the platform. */
  private sound(front: number, stopped: boolean): void {
    const { player, audio, scene } = this.world;
    if (stopped && !this.called) {
      this.called = true;
      scene.events.emit(METRO_STOPPED, { x: PLATFORM, y: PLACES.station.rect[1] + 84 });
    }
    if (stageAt(player.x, player.y)) return;
    const away = Math.hypot(Math.max(0, Math.abs(front - player.x) - 100), player.y - VIADUCT.foot);
    if (away > EARSHOT) return;
    const volume = 0.13 * (1 - away / EARSHOT);
    if (!this.heard && this.since < ARRIVES + 9) {
      this.heard = true;
      audio.cue('metro', { volume });
    }
    if (stopped && this.since - ARRIVES < 0.1) audio.cue('metro-chime', { volume });
  }

  /** Lit windows shine over everything, so the part of a coach under the platform roof has to be cut off. */
  private shutter(windows: Phaser.GameObjects.Image): void {
    const left = windows.x - COACH / 2;
    const [roofLeft, roofRight] = [this.roof.x - this.roof.width / 2, this.roof.x + this.roof.width / 2];
    const from = left < roofLeft ? 0 : Math.max(0, roofRight - left);
    const to = left + COACH > roofRight ? COACH : Math.min(COACH, roofLeft - left);
    windows.setCrop(from, 0, Math.max(0, to - from), windows.height);
  }

  private reveal(dt: number): void {
    const { player } = this.world;
    const under = player.visible && player.y > VIADUCT.top && player.y - 20 < VIADUCT.bottom;
    const goal = Number(under);
    if (!goal && !this.thin) return;
    this.thin = Math.abs(goal - this.thin) < 0.02 ? goal : this.thin + (goal - this.thin) * Math.min(1, dt * THIN.haste);
    for (const { left, right, parts } of this.spans) {
      const [from, to] = [this.solidAt(left), this.solidAt(right)];
      for (const part of parts) part.setAlpha(from, to, from, to);
    }
  }

  private solidAt(x: number): number {
    const away = Math.max(0, Math.min(1, (Math.abs(x - this.world.player.x) - THIN.clear) / THIN.fade));
    return 1 - this.thin * (1 - THIN.alpha) * (1 - away);
  }
}
