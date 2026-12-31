import type Phaser from 'phaser';
import { seasonOf, type SeasonId } from '../../calendar.ts';
import { carriers } from '../../art/country/carriers.ts';
import { crops } from '../../art/country/crops.ts';
import { GROUND_JOBS, holePicture, surfaces } from '../../art/country/ground.ts';
import { pieces } from '../../art/country/layout.ts';
import { machines } from '../../art/country/machines.ts';
import { HOLES, LAND } from '../../art/country/plan.ts';
import { beasts, villagers, visitors } from '../../art/country/villagers.ts';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { Pix } from '../../art/pix.ts';
import { registerTurntable } from '../../textures.ts';
import type { World } from '../world.ts';

export const GROUND = 'country-ground';
/** Everything that stands. */
export const PIECES = 'country-pieces';
/** Everybody who walks. */
export const FOLK = 'country-folk';
export const CROPS = 'country-crops';
const SMALL = 'country-small';
export const FLAT = SMALL;

/** Frames between two pieces of painting, so that riding towards it stays smooth. */
const REST = 2;

/** The season each canvas was painted in, which outlives the scene as the canvas does. */
let painted: SeasonId | null = null;

/** Two villages take half a second to paint, so it is done in slices while he is still on his way. */
export class Painter {
  private readonly scene: Phaser.Scene;
  private pix: Pix | null = null;
  private jobs: Array<() => void> = [];
  private wait = REST;

  constructor(private readonly world: World) {
    this.scene = world.scene;
  }

  private get season(): SeasonId { return seasonOf(this.world.state.day).id; }
  get done(): boolean { return this.scene.textures.exists(GROUND) && painted === this.season && !this.jobs.length; }

  private plan(): void {
    const { season } = this;
    this.pix = new Pix(LAND.w, LAND.h);
    this.jobs = [
      ...this.atlases(),
      ...GROUND_JOBS.map(job => () => job(this.pix!, season)),
      () => this.show(season),
    ];
  }

  private atlases(): Array<() => void> {
    const { scene } = this;
    const flat = { ...surfaces, ...Object.fromEntries(HOLES.flatMap(({ id, rx, ry }) => [['hole-' + id, holePicture(rx, ry, false)], [`hole-${id}-wet`, holePicture(rx, ry, true)]])), dent: holePicture(8, 4, false), 'dent-wet': holePicture(8, 4, true) };
    return [
      () => registerAtlas(scene, PIECES, pieces),
      () => registerAtlas(scene, FOLK, { ...villagers, ...beasts, ...visitors, ...carriers }),
      () => registerAtlas(scene, CROPS, crops),
      () => registerAtlas(scene, SMALL, flat, 512),
      ...Object.entries(machines).map(([key, make]) => () => { if (!scene.textures.exists(key)) registerTurntable(scene, key, make()); }),
    ];
  }

  private show(season: SeasonId): void {
    const { textures } = this.scene;
    const texture = (textures.exists(GROUND) ? textures.get(GROUND) : textures.createCanvas(GROUND, LAND.w, LAND.h)) as Phaser.Textures.CanvasTexture;
    texture.getContext().putImageData(new ImageData(this.pix!.data, LAND.w, LAND.h), 0, 0);
    texture.refresh();
    this.pix = null;
    painted = season;
  }

  private step(): void {
    if (!this.jobs.length) this.plan();
    this.jobs.shift()!();
  }

  /** One slice now and then, while the city still needs the rest of the frame. */
  prepare(): void {
    if (this.done || --this.wait > 0) return;
    this.wait = REST;
    this.step();
  }

  finish(): void {
    while (!this.done) this.step();
  }
}
