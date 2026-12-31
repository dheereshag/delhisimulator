import { patchLife } from '../../life/index.ts';
import { changeNeeds } from '../../life/needs.ts';
import { MARKET_ROAD } from '../../surface.ts';
import type { Spot, World } from '../world.ts';
import type { Climate, Part } from './climate.ts';
import { between, lift } from './flock.ts';
import { kerbFlow } from './puddles.ts';

/** The water along the near kerb, from the first crossing to the end of the market. */
const WATER = { y: MARKET_ROAD.top + 7, from: 330, to: 1640 } as const;
const METRE = 13;
const DEEP_ENOUGH = 0.35;
/** Pixels a second. A little slower than he walks, and a little faster after every snag. */
const PACE = { first: 38, more: 3, most: 53 } as const;
/** Seconds between two snags, and how long paper lasts against one. */
const SNAG_IN = [2.6, 5.5] as const;
const SOAKED_IN = 3.5;
const LEFT_BEHIND = 130;

const LAUNCH = [
  'I folded that without looking. Some things the hands remember.', 'Last month’s electricity bill finally has a use.',
  'Guddi and I had a whole navy of these.',
];
const ENDINGS = {
  sunk: 'And down she goes, with one hand on board. Mine.',
  alone: 'It went on without me. Boats do that.',
  dry: 'No more water. She has run aground with honour.',
  far: 'To the very end of the market. Somebody should tell the navy.',
} as const;

interface Voyage { from: number; x: number; pace: number; snagIn: number; stuck: number; age: number }

/** In a cloudburst the kerb is a river, and every river in this city was once full of paper boats. */
export class Boat implements Part {
  private readonly world: World;
  private readonly image: Phaser.GameObjects.Image;
  private readonly spot: Spot;
  private voyage: Voyage | null = null;
  private river = false;
  private line = 0;
  private told = '';

  constructor(world: World) {
    this.world = world;
    this.image = world.scene.add.image(0, 0, 'paper-boat', 1).setOrigin(0.5, 1).setVisible(false);
    this.spot = world.addSpot({ id: 'boat', at: { x: 0, y: WATER.y }, radius: 13, prompt: () => this.prompt, use: () => this.voyage ? this.free() : this.launch() });
  }

  private get prompt(): string | null {
    if (this.voyage) return this.voyage.stuck ? 'Free the boat' : null;
    return this.river ? 'Float a paper boat' : null;
  }

  update(dt: number, { sky, stage, outdoors }: Climate): void {
    const { player, free } = this.world;
    this.river = outdoors && !stage && kerbFlow(sky) > DEEP_ENOUGH && player.x > WATER.from && player.x < WATER.to - 200;
    if (!this.voyage) this.spot.at.x = player.x;
    else if (free) this.sail(this.voyage, dt, outdoors && kerbFlow(sky) > 0);
  }

  private launch(): void {
    const { x } = this.world.player;
    this.voyage = { from: x, x: x + 8, pace: PACE.first, snagIn: between(...SNAG_IN), stuck: 0, age: 0 };
    this.spot.radius = 30;
    this.world.audio.cue('splash', { volume: 0.05, rate: 1.5 });
    this.world.speak(LAUNCH[this.line++ % LAUNCH.length], 2800);
  }

  private sail(voyage: Voyage, dt: number, water: boolean): void {
    voyage.age += dt;
    if (voyage.stuck) voyage.stuck += dt;
    else {
      voyage.x += voyage.pace * dt;
      voyage.snagIn -= dt;
      if (voyage.snagIn <= 0) this.snag(voyage);
    }
    this.show(voyage);
    if (voyage.stuck > SOAKED_IN) return this.finish(voyage, 'sunk');
    if (voyage.x > WATER.to) return this.finish(voyage, 'far');
    if (Math.hypot(this.world.player.x - voyage.x, this.world.player.y - WATER.y) > LEFT_BEHIND) return this.finish(voyage, 'alone');
    if (!water) this.finish(voyage, 'dry');
  }

  /** On a crisp packet, a slipper or yesterday's news. */
  private snag(voyage: Voyage): void {
    voyage.stuck = 0.01;
    this.world.audio.cue('tick', { volume: 0.08 });
  }

  private free(): void {
    const { voyage } = this;
    if (!voyage?.stuck) return;
    Object.assign(voyage, { stuck: 0, snagIn: between(...SNAG_IN), pace: Math.min(PACE.most, voyage.pace + PACE.more) });
    this.world.audio.cue('pop', { volume: 0.07 });
  }

  private show(voyage: Voyage): void {
    const { x, stuck, age } = voyage;
    this.spot.at.x = x;
    const roll = Math.sin(age * (stuck ? 17 : 3.4));
    this.image.setPosition(Math.round(x), WATER.y + Math.round(Math.sin(age * 2.6) * 0.8) + (stuck ? Math.floor(stuck) : 0))
      .setFrame(roll > 0.4 ? 2 : roll < -0.4 ? 0 : 1).setVisible(true);
    lift(this.image, WATER.y);
    const { boatBest } = this.world.state.life.comfort;
    this.tell(stuck ? 'Stuck. Free it before it soaks' : `${this.metres(voyage)} m${boatBest ? ` · best ${boatBest} m` : ''}`, !!stuck);
  }

  private metres({ x, from }: Voyage): number {
    return Math.max(0, Math.round((x - from) / METRE));
  }

  private tell(detail: string, urgent: boolean): void {
    if (detail === this.told) return;
    this.told = detail;
    this.world.track('weather:boat', { title: 'Paper boat', detail, icon: 'boat', tone: urgent ? 'bad' : 'info', order: 1 });
  }

  /** The first boat of the day is worth something, and so is the longest voyage so far. */
  private finish(voyage: Voyage, how: keyof typeof ENDINGS): void {
    const { world } = this;
    const { day, life: { comfort } } = world.state;
    const metres = this.metres(voyage);
    const fun = comfort.boatDay === day ? 0 : Math.min(12, 4 + Math.floor(metres / 6));
    const best = Math.max(comfort.boatBest, metres);
    this.dock();
    world.apply(state => changeNeeds(patchLife(state, 'comfort', { boatDay: day, boatBest: best }), { fun }));
    if (fun) world.float(`Fun +${fun}`, 'gold');
    world.toast(`Paper boat · ${metres} m`, { text: metres > comfort.boatBest ? 'The longest voyage this street has seen.' : `Your best is ${best} m.`, icon: 'boat', tone: 'info' });
    world.speak(ENDINGS[how], 3000);
  }

  private dock(): void {
    this.voyage = null;
    this.told = '';
    this.spot.radius = 13;
    this.image.setVisible(false);
    this.world.track('weather:boat', null);
  }

  destroy(): void {
    if (this.voyage) this.dock();
  }
}
