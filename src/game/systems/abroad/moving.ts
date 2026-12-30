import type Phaser from 'phaser';
import type { Land } from '../../life/abroad/places.ts';
import { DEPTH_GLOW } from '../depth.ts';
import { between } from '../crowd/street.ts';
import type { Living, Surroundings } from '../trips/life.ts';

type At = readonly [x: number, y: number];
type Image = Phaser.GameObjects.Image;

/** Something with a way of its own, and a pause before it comes again. */
interface Route {
  piece: string;
  from: At;
  to: At;
  speed: number;
  /** Seconds between two of them, or at each end if it comes back. */
  pause: readonly [number, number];
  /** Turns round at the end. `flip` is for pieces that look the wrong way on the first leg. */
  back?: boolean;
  flip?: boolean;
  hours?: readonly [number, number];
  /** It belongs to the distance, and drifts with it. */
  far?: boolean;
  depth?: number;
  bob?: number;
  /** It drives where people walk, and brakes for him. */
  road?: boolean;
  cue?: 'metro' | 'splash' | 'wings';
  /** Has lit windows. */
  lit?: boolean;
}

const BEHIND = 0.35;
const ROUTES: Readonly<Record<Land, readonly Route[]>> = {
  tokyo: [
    { piece: 'loopTrain', from: [-130, 84], to: [1000, 84], speed: 120, pause: [6, 16], far: true, depth: 0.25, hours: [5, 24.6], lit: true },
    { piece: 'loopTrain', from: [1000, 82], to: [-130, 82], speed: 105, pause: [10, 24], far: true, depth: 0.24, hours: [5, 24.6], lit: true, flip: true },
  ],
  kyoto: [],
  alps: [
    { piece: 'cabin', from: [654, 105], to: [798, 58], speed: 13, pause: [9, 14], back: true, depth: BEHIND, lit: true, hours: [6, 24] },
    { piece: 'steamer', from: [430, 178], to: [640, 160], speed: 9, pause: [14, 22], back: true, depth: BEHIND, bob: 1, lit: true, hours: [8, 20] },
    { piece: 'swan', from: [405, 184], to: [482, 180], speed: 5, pause: [4, 9], back: true, depth: 0.38, bob: 0.6 },
    { piece: 'swan', from: [600, 182], to: [520, 185], speed: 4, pause: [6, 12], back: true, flip: true, depth: 0.38, bob: 0.6 },
  ],
  singapore: [
    { piece: 'bumboat', from: [540, 172], to: [800, 172], speed: 16, pause: [8, 20], depth: BEHIND, bob: 1, lit: true, hours: [7, 23] },
    { piece: 'otters', from: [520, 181], to: [840, 181], speed: 22, pause: [5, 11], depth: 0.38, bob: 0.6, hours: [6.8, 9.3], cue: 'splash' },
  ],
  dubai: [
    { piece: 'abra', from: [400, 168], to: [720, 172], speed: 18, pause: [4, 12], depth: BEHIND, bob: 1, lit: true, hours: [5, 25] },
    { piece: 'abra', from: [720, 156], to: [400, 154], speed: 13, pause: [7, 16], flip: true, depth: 0.32, bob: 0.7, lit: true, hours: [5, 25] },
    { piece: 'gull', from: [380, 92], to: [760, 70], speed: 42, pause: [6, 15], bob: 5, depth: BEHIND, hours: [6, 18.5] },
  ],
  london: [
    { piece: 'brickTrain', from: [20, 54], to: [288, 54], speed: 46, pause: [8, 20], back: true, depth: BEHIND, lit: true, cue: 'metro', hours: [5, 24.8] },
    { piece: 'doubleDecker', from: [-90, 268], to: [1130, 268], speed: 58, pause: [14, 26], road: true, lit: true },
    { piece: 'blackCab', from: [1100, 290], to: [-60, 290], speed: 74, pause: [5, 14], road: true, flip: true, lit: true },
    { piece: 'gull', from: [420, 116], to: [900, 88], speed: 38, pause: [5, 14], bob: 6, depth: BEHIND, hours: [6, 18.5] },
  ],
};

const BRAKES = 46;
const HONK = 3.2;

/** One of them. */
class Mover {
  private readonly body: Image;
  private readonly glow: Image | null;
  private readonly length: number;
  private along: number;
  private wait: number;
  private home = false;
  private stood = 0;

  constructor(private readonly air: Surroundings, atlas: string, private readonly route: Route) {
    const { from, to, piece, lit, depth } = route;
    this.length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    this.along = Math.random() * this.length;
    this.wait = 0;
    const add = (frame: string, at: number): Image => air.street.world.scene.add.image(0, 0, atlas, frame).setOrigin(0.5, 1).setDepth(at);
    this.body = add(piece + ':0', depth ?? air.origin.y + from[1]);
    this.glow = lit ? add(piece + ':lit:0', DEPTH_GLOW + (depth ? 0.05 : 0.35)) : null;
  }

  update(dt: number): void {
    const { hours, pause, back } = this.route;
    const { hour } = this.air.street;
    const works = !hours || (hour >= hours[0] && hour < hours[1]) || hour + 24 < hours[1];
    if (this.wait > 0) this.wait -= dt;
    else if (works || this.along > 0) this.go(dt);
    if (this.along >= this.length) {
      this.along = 0;
      this.wait = between(...pause);
      if (back) this.home = !this.home;
    }
    this.draw(works || (this.along > 0 && this.wait <= 0));
  }

  private go(dt: number): void {
    const { speed, cue, road } = this.route;
    if (road && this.blocked()) {
      if ((this.stood += dt) > HONK) {
        this.stood = -4;
        this.air.street.world.audio.cue('tick', { volume: 0.1, rate: 0.6 });
      }
      return;
    }
    this.stood = 0;
    if (cue && !this.along && this.air.street.inView(this.body, 0)) this.air.street.world.audio.cue(cue, { volume: 0.05 });
    this.along += speed * dt;
  }

  /** He is standing on the road, in front of it. */
  private blocked(): boolean {
    const { player } = this.air.street.world;
    const { body, route: { from, to } } = this;
    const ahead = (player.x - body.x) * Math.sign(to[0] - from[0]) - body.width / 2;
    return ahead > -body.width / 2 && ahead < BRAKES && player.y > body.y - 16 && player.y < body.y + 12;
  }

  private draw(there: boolean): void {
    const { route: { from, to, back, flip = false, far, bob = 0, piece }, air: { origin, view, street: { now } }, body, glow, home } = this;
    const waiting = this.wait > 0;
    const visible = there && (!waiting || !!back);
    body.setVisible(visible);
    glow?.setVisible(visible).setAlpha(Math.max(0, Math.min(1, view.darkness * 1.5 - 0.2)));
    if (!visible) return;
    const share = home ? 1 - this.along / this.length : this.along / this.length;
    const x = (far ? view.farLeft : origin.x) + from[0] + (to[0] - from[0]) * share;
    const y = origin.y + from[1] + (to[1] - from[1]) * share + Math.sin(now * 1.7 + from[0]) * bob;
    const frames = body.texture.has(piece + ':1') ? 2 : 1;
    body.setPosition(Math.round(x), Math.round(y)).setFlipX(flip !== home).setFrame(`${piece}:${Math.floor(now * 3) % frames}`);
    glow?.setPosition(body.x, body.y).setFlipX(body.flipX);
  }

  destroy(): void {
    this.body.destroy();
    this.glow?.destroy();
  }
}

/** Trains, boats, buses, a cable car, and eleven otters. */
export class Moving implements Living {
  private readonly all: Mover[];

  constructor(air: Surroundings, land: Land) {
    this.all = ROUTES[land].map(route => new Mover(air, 'abroad-' + land, route));
  }

  update(dt: number): void {
    for (const each of this.all) each.update(dt);
  }

  leave(): void {
    for (const each of this.all) each.destroy();
  }
}
