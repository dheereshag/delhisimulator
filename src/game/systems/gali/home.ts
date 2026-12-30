import type Phaser from 'phaser';
import { GAP, paintFrontage } from '../../art/gali/frontage.ts';
import { paintSurround } from '../../art/gali/surround.ts';
import { Pix } from '../../art/pix.ts';
import { HOME_VIEW } from '../../map.ts';
import { powerCut } from '../../weather.ts';
import { DEPTH_AIR, DEPTH_GLOW, DEPTH_SHADE } from '../depth.ts';
import type { World } from '../world.ts';

type Image = Phaser.GameObjects.Image;

const [DAY, LIT, AROUND] = ['home-front', 'home-front-lit', 'home-around'];
/** Heads of people on the footpath reach this high, and nothing in front of them may be painted over them. */
const SILL = 272;
const GROUND = 304;
/** The colour of night, as in DelhiScene, for walls that are painted above it. */
const NIGHT = [0x0b, 0x10, 0x30] as const;
const [DARK, DARKER] = [0.48, 0.66];

function register(scene: Phaser.Scene, key: string, { data, w, h }: Pix): void {
  const texture = scene.textures.createCanvas(key, w, h)!;
  texture.getContext().putImageData(new ImageData(data, w, h), 0, 0);
  texture.refresh();
}

function paint(scene: Phaser.Scene): void {
  if (scene.textures.exists(DAY)) return;
  const { day, lit } = paintFrontage();
  register(scene, DAY, day);
  register(scene, LIT, lit);
  const around = new Pix(HOME_VIEW[2], HOME_VIEW[3]);
  paintSurround(around);
  register(scene, AROUND, around);
}

/** The house in the city. From the road it is a row of shops with a gap in it; from the inside there is no road. */
export class Home {
  private readonly front: Image[];
  private readonly lit: Image;
  private readonly around: Image;
  private inside: boolean | null = null;

  constructor(private readonly world: World) {
    const { scene } = world;
    paint(scene);
    const piece = (top: number, bottom: number, depth: number): Image => scene.add.image(0, 0, DAY).setOrigin(0).setCrop(0, top, GAP.right + 120, bottom - top).setDepth(depth);
    this.front = [piece(0, SILL, DEPTH_SHADE + 0.5), piece(SILL, GROUND, GROUND)];
    this.lit = scene.add.image(0, 0, LIT).setOrigin(0).setDepth(DEPTH_GLOW);
    this.around = scene.add.image(HOME_VIEW[0], HOME_VIEW[1], AROUND).setOrigin(0).setDepth(DEPTH_AIR - 1);
    this.update();
  }

  update(): void {
    const inside = this.world.state.zone === 'room' || this.world.state.zone === 'corridor';
    if (inside === this.inside) return;
    this.inside = inside;
    this.around.setVisible(inside);
    for (const image of [...this.front, this.lit]) image.setVisible(!inside);
  }

  /** The upper floors stand above the painted night, so they get dark by themselves. */
  light(day: number): void {
    const { day: date, minuteOfDay } = this.world.state;
    const out = powerCut(date, minuteOfDay);
    const night = (out ? DARKER : DARK) * (1 - day);
    const [r, g, b] = NIGHT.map(c => Math.round(255 * (1 - night) + c * night));
    this.front[0].setTint((r << 16) | (g << 8) | b);
    const late = minuteOfDay < 300 || minuteOfDay >= 1410 ? 0.25 : 1;
    this.lit.setAlpha(out ? 0 : Math.min(1, (1 - day) * 1.3) * late);
  }
}
