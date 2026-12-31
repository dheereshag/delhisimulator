import type Phaser from 'phaser';
import { owns } from '../../life/flat.ts';
import { dishes, drooping, dust, plantStage, PLANT_STAGES, shirtWet } from '../../life/flat/pastimes.ts';
import { hasPower } from '../../simulation.ts';
import { registerSprite } from '../../textures.ts';
import { powerCut, temperatureAt } from '../../weather.ts';
import type { Point, World } from '../world.ts';
import type { Dirt } from './dirt.ts';
import type { Furnishings } from './furnish.ts';
import type { Layout } from './layout.ts';
import { VOICES } from './lines.ts';

type Image = Phaser.GameObjects.Image;

const HOT = 29;
const DRIP_EVERY = 1.7;
/** Seconds between two things that the neighbours do not know he can hear. */
const [QUIET, LOUD] = [70, 130];
const FLIES = 3;

const partOfDay = (minute: number): keyof typeof VOICES => minute < 300 || minute >= 1350 ? 'night' : minute < 600 ? 'morning' : minute < 1080 ? 'day' : 'evening';

/** What goes on in a room while nobody is doing anything in it. */
export class SmallLife {
  private clock = 0;
  private drip = DRIP_EVERY;
  private voice = QUIET * 0.4;
  private said = '';
  private readonly patches: Image[];
  private readonly flies: Image[];
  private readonly lizard: Image;
  private lizardPlan = { x: 0, y: 0, wait: 3 };
  private wet = false;

  constructor(private readonly world: World, private readonly layout: Layout, private readonly furniture: Furnishings, private readonly dirt: Dirt) {
    const { scene } = world;
    registerSprite(scene, 'flat-fly', { w: 2, h: 1, draw: p => p.rect(0, 0, 2, 1, '#1d1719') });
    this.patches = layout.dust.map(({ x, y }, i) => scene.add.image(x, y, 'flat-dust', i % 3).setDepth(0.95).setVisible(false));
    this.flies = Array.from({ length: FLIES }, () => scene.add.image(0, 0, 'flat-fly', 0).setDepth(900).setVisible(false));
    const { left, bottom } = layout.lizard;
    this.lizard = scene.add.image(left, bottom, 'flat-lizard', 0).setDepth(1.9).setVisible(false);
  }

  /** Once in a while is enough for anything that time does. */
  settle(): void {
    const { state } = this.world;
    const lies = dust(state);
    this.patches.forEach((patch, i) => patch.setVisible(i < lies).setAlpha(0.55 + 0.15 * Math.min(3, lies - i)));
    this.wet = shirtWet(state);
    this.furniture.get('shirt')?.setFrame(Number(this.wet));
    const plates = dishes(state);
    this.furniture.get('dishes')?.setVisible(plates > 0).setFrame(Math.max(0, plates - 1));
    this.furniture.get('plant')?.setFrame(plantStage(state) + (drooping(state) ? PLANT_STAGES : 0));
  }

  /** Takes the dust away patch by patch while he sweeps. */
  swept(progress: number): void {
    const lies = dust(this.world.state);
    this.patches.forEach((patch, i) => patch.setVisible(i < lies && progress < (i + 1) / lies));
  }

  /** Where the dust is that he would start with. */
  get nearestDust(): Image {
    const { x, y } = this.world.player;
    const far = (patch: Image): number => patch.visible ? Math.hypot(patch.x - x, patch.y - y) : Infinity;
    return this.patches.reduce((best, patch) => far(patch) < far(best) ? patch : best);
  }

  /** The patch he will come to last. */
  farthestDust({ x, y }: Point): Point {
    const lying = this.layout.dust.slice(0, dust(this.world.state));
    return lying.reduce((best, at) => Math.hypot(at.x - x, at.y - y) > Math.hypot(best.x - x, best.y - y) ? at : best);
  }

  update(dt: number, dark: number): void {
    const { zone } = this.world.state;
    if (zone !== 'room') return;
    this.clock += dt;
    this.sway();
    this.machines();
    this.buzz();
    this.crawl(dt, dark);
    this.leak(dt);
    this.listen(dt);
  }

  private get powered(): boolean {
    return hasPower(this.world.state);
  }

  /** The curtains have a second pair of frames for when the fan reaches them. */
  private sway(): void {
    const { devices } = this.world.state;
    const windy = devices.fanOn && this.powered;
    const out = windy && Math.sin(this.clock * 2.1) + 0.5 * Math.sin(this.clock * 5.3) > 0.35;
    this.world.prop('curtains')?.setFrame(Number(devices.curtainsOpen) + (out ? 2 : 0));
  }

  private machines(): void {
    const { state } = this.world;
    const blowing = this.powered && owns(state, 'cooler') && temperatureAt(state.day, state.minuteOfDay) > HOT;
    this.furniture.get('cooler')?.setFrame(blowing ? 1 + Math.floor(this.clock * 9) % 2 : 0);
    if (blowing && Math.random() < 0.05) this.dirt.steam(this.layout.places.cooler.x - 4, this.layout.places.cooler.y - 14);
    this.furniture.get('inverter')?.setFrame(Number(powerCut(state.day, state.minuteOfDay)));
    this.furniture.get('geyser')?.setFrame(Number(this.powered));
    this.furniture.get('fairylights')?.setFrame(this.powered ? 1 + Math.floor(this.clock / 0.9) % 2 : 0);
  }

  /** They have found the second plate. One plate is beneath them. */
  private buzz(): void {
    const plates = dishes(this.world.state);
    const { x, y } = this.layout.places.dishes;
    this.flies.forEach((fly, i) => {
      const t = this.clock * (2.6 + i * 0.7) + i * 2;
      fly.setVisible(plates > 1 && i < plates).setPosition(Math.round(x + Math.sin(t) * 8 + Math.sin(t * 2.7) * 3), Math.round(y - 10 + Math.cos(t * 1.4) * 5));
    });
  }

  /** He works nights, near the bulb. */
  private crawl(dt: number, dark: number): void {
    const { lizard, lizardPlan: plan, layout: { lizard: { left, right, top, bottom } } } = this;
    const home = dark > 0.5;
    if (home !== lizard.visible) {
      lizard.setVisible(home).setPosition(left, bottom);
      this.lizardPlan = { x: left, y: bottom, wait: 2 };
      return;
    }
    if (!home || (plan.wait -= dt) > 0) return;
    const [dx, dy] = [plan.x - lizard.x, plan.y - lizard.y];
    const far = Math.hypot(dx, dy);
    if (far < 1.5) {
      this.lizardPlan = { x: left + Math.random() * (right - left), y: top + Math.random() * (bottom - top), wait: 1.5 + Math.random() * 6 };
      return;
    }
    const step = Math.min(far, 34 * dt) / far;
    lizard.setPosition(lizard.x + dx * step, lizard.y + dy * step).setFlipX(dx < 0).setFrame(Math.floor(this.clock * 12) % 2);
  }

  private leak(dt: number): void {
    if (!this.wet || (this.drip -= dt) > 0) return;
    this.drip = DRIP_EVERY * (0.6 + Math.random());
    const { x, y } = this.layout.places.shirt;
    this.dirt.drip(x + (Math.random() < 0.5 ? -2 : 1), y);
  }

  private listen(dt: number): void {
    if (!this.world.free || (this.voice -= dt) > 0) return;
    this.voice = QUIET + Math.random() * (LOUD - QUIET);
    const lines = VOICES[partOfDay(this.world.state.minuteOfDay)].filter(line => line !== this.said);
    this.said = lines[Math.floor(Math.random() * lines.length)];
    this.world.shout(this.said, this.layout.neighbour, 'Through the wall', 3400);
  }
}
