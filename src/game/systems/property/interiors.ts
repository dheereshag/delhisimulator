import type Phaser from 'phaser';
import { interior, nightGlass } from '../../art/homes/interior.ts';
import { GLASS, LEVEL, roomsOf } from '../../art/homes/plan.ts';
import type { Pix } from '../../art/pix.ts';
import { isForSale, type MarketId } from '../../life/property/homes.ts';
import { stageAt, STAGES } from '../../places.ts';
import { hasPower } from '../../simulation.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';

function register(scene: Phaser.Scene, key: string, { data, w, h }: Pix): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, w, h)!;
  texture.getContext().putImageData(new ImageData(data, w, h), 0, 0);
  texture.refresh();
}

/** The market home whose stage this is, if it is one. */
export function homeAt(x: number, y: number): MarketId | null {
  const stage = stageAt(x, y);
  return isForSale(stage) ? stage : null;
}

/** Walls, floors and glass of the homes. Each is drawn the first time he is near to going in. */
export class Interiors {
  private readonly shown = new Map<MarketId, { night: Phaser.GameObjects.Image | null; lamps: Phaser.GameObjects.Image[] }>();
  private day = 1;

  constructor(private readonly world: World) {
    const { home } = world.state.life.property;
    if (isForSale(home)) this.show(home);
  }

  show(home: MarketId): void {
    if (this.shown.has(home)) return;
    const { scene } = this.world;
    const [left, top] = STAGES[home].rect;
    const key = 'home-inside-' + home;
    if (!scene.textures.exists(key)) register(scene, key, interior(home));
    scene.add.image(left, top, key).setOrigin(0).setDepth(0.5);
    const dark = scene.textures.exists(key + '-night') ? null : nightGlass(home);
    if (dark) register(scene, key + '-night', dark);
    const night = GLASS[home] ? scene.add.image(left, top, key + '-night').setOrigin(0).setDepth(0.6) : null;
    this.shown.set(home, { night, lamps: this.lamps(home) });
    this.light(this.day);
  }

  /** One lamp in every room that has none from the map. They follow the switch by the bed. */
  private lamps(home: MarketId): Phaser.GameObjects.Image[] {
    const [left, top] = STAGES[home].rect;
    const { main, kitchen, bath, spare } = roomsOf(home);
    return [main, kitchen, bath, spare].filter(room => room !== null).map(({ x, w }) =>
      this.world.glow(left + x + w / 2, top + LEVEL.top + 26, 0.9, { tint: 0xffe2b0, always: true }).setDepth(DEPTH_GLOW).setAlpha(0));
  }

  light(day: number): void {
    this.day = day;
    const { state } = this.world;
    for (const [home, { night, lamps }] of this.shown) {
      night?.setAlpha(1 - day);
      const his = state.life.property.home === home;
      const on = his ? hasPower(state) && state.devices.lightOn : true;
      for (const lamp of lamps) lamp.setAlpha(on ? 0.12 + 0.3 * (1 - day) : 0);
    }
  }
}
