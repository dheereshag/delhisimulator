import type Phaser from 'phaser';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { JOBS, type Sheets } from '../../art/enclave/backdrop.ts';
import { people as neighbours } from '../../art/gali/neighbours.ts';
import { crowd } from '../../art/enclave/people.ts';
import { ARM, things } from '../../art/enclave/things.ts';
import { FOUNTAIN, GATE, GREEN, place, placeRect, SERVICE, SHEET, SOLIDS, WALL } from '../../art/enclave/plan.ts';
import { Pix } from '../../art/pix.ts';
import type { Rect } from '../../map.ts';
import { DEPTH_CEILING, DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import { ENCLAVE_ATLAS } from './figure.ts';

type Image = Phaser.GameObjects.Image;

const { qadir, kanta, pinky, shabnam } = neighbours;
const DAY = 'enclave-day';
const LIT = 'enclave-lit';
/** Frames between two pieces of painting. */
const REST = 4;

type Thing = keyof typeof things & string;
interface Put { thing: Thing; x: number; y: number; solid?: readonly [w: number, h: number] }

const row = (thing: Thing, y: number, xs: readonly number[], solid?: Put['solid']): Put[] => xs.map(x => ({ thing, x, y, solid }));
const [DOGS, PADDOCK] = [GREEN.dogs, GREEN.paddock];

const LAMPS: readonly { x: number; y: number }[] = [
  ...[150, 378, 578, 742, 912, 1126, 1322, 1512, 1752].map(x => ({ x, y: 208 })), ...[448, 700, 1010, 1240, 1400, 1640].map(x => ({ x, y: 291 })),
];

/** Everything that stands about, being looked after. */
const PUTS: readonly Put[] = [
  ...row('pillar', GATE.top, [122], [16, 6]), ...row('pillar', GATE.bottom + 8, [122], [16, 6]),
  ...row('cabin', 200, [74], [38, 10]), ...row('hatch', SERVICE.top - 2, [94], [36, 10]),
  ...LAMPS.map(({ x, y }): Put => ({ thing: 'lamp', x, y, solid: [4, 3] })),
  ...row('cafe', 211, [498, 552], [26, 6]), ...row('valet', 207, [962], [14, 5]),
  ...row('shade', 402, [380, 520, 576, 770, 1396], [8, 4]), ...row('shade', 330, [366], [8, 4]),
  ...row('blossom', 398, [706, 816, 984, 1226, 1634], [6, 4]), ...row('blossom', 322, [796, 1008], [6, 4]),
  ...row('topiary-dog', 326, [578], [10, 4]), ...row('topiary-ball', 326, [620, 712], [10, 4]), ...row('topiary-spiral', 326, [754], [10, 4]),
  ...row('bench', 402, [856, 944], [28, 6]), ...row('bench', 322, [1290], [28, 6]), ...row('bench', 400, [DOGS[0] + 90], [28, 6]),
  ...row('fence', PADDOCK[1] + 8, [0, 1, 2, 3].map(i => PADDOCK[0] + 17 + i * 34 + (i > 1 ? 2 : 0)), [34, 4]).filter(({ x }) => Math.abs(x - 1713) > 14),
  ...row('fence', PADDOCK[1] + 94, [0, 1, 2, 3].map(i => PADDOCK[0] + 17 + i * 34), [34, 4]),
];

const SPRINKLERS = [[440, 356], [640, 368], [1090, 398], [1370, 392], [1470, 330]] as const;
/** They have been told to stop before anybody important wakes up. */
const WATERING = [300, 600] as const;

/** The two poles between him and thirty families. */
export type PoleId = 'gate' | 'service';
export const POLES = { gate: { x: WALL.x - 8, y: GATE.top + 2 }, service: { x: WALL.x - 8, y: SERVICE.top } } as const;

/** The enclave itself: what it is painted on, what stands on it, and what moves without legs. */
export class Stage {
  private readonly scene: Phaser.Scene;
  private readonly bodies: Phaser.Physics.Arcade.StaticBody[] = [];
  private readonly moving: { image: Image; name: string; frames: number; every: number }[] = [];
  private readonly sprinklers: Image[];
  /** A bench, a roof and cold water, once somebody has asked for them in writing. */
  private readonly comforts: Image;
  readonly poles: Record<PoleId, Image>;
  private fresh: Sheets | null = null;
  private job = 0;
  private wait = REST;
  private clock = 0;
  private lit: Image | null = null;
  private dark = 0;

  constructor(private readonly world: World) {
    this.scene = world.scene;
    registerAtlas(this.scene, ENCLAVE_ATLAS, { ...crowd, ...things, qadir, kanta, pinky, shabnam });
    for (const rect of SOLIDS) this.wall(rect);
    for (const each of PUTS) this.stand(each);
    for (const { x, y } of LAMPS) this.lamp(x, y);
    this.animate(this.stand({ thing: 'fountain', x: FOUNTAIN.x, y: FOUNTAIN.y + 10 }).setDepth(place(FOUNTAIN).y + 1), 'fountain', 4, 0.14);
    this.sprinklers = SPRINKLERS.map(([x, y]) => this.animate(this.stand({ thing: 'sprinkler', x, y }, false), 'sprinkler', 6, 0.22));
    this.animate(this.stand({ thing: 'flag', x: 1566, y: 346 }, false), 'flag', 2, 0.4);
    this.comforts = this.stand({ thing: 'comforts', x: 222, y: 354 }, false);
    this.stand({ thing: 'stable', x: 1754, y: 378, solid: [56, 12] });
    this.poles = { gate: this.pole('gate'), service: this.pole('service') };
    if (this.scene.textures.exists(DAY)) this.show();
  }

  private wall(rect: Rect): void {
    this.bodies.push(this.world.addWall(placeRect(rect)));
  }

  private stand({ thing, x, y, solid }: Put, shaded = true): Image {
    const at = place({ x, y });
    const image = this.scene.add.image(at.x, at.y, ENCLAVE_ATLAS, thing + ':0').setOrigin(0.5, 1).setDepth(at.y);
    if (shaded) this.world.shadow(image);
    if (solid) this.wall([x - solid[0] / 2, y - solid[1], ...solid]);
    return image;
  }

  private animate(image: Image, name: string, frames: number, every: number): Image {
    this.moving.push({ image, name, frames, every });
    return image;
  }

  private lamp(x: number, y: number): void {
    const at = place({ x, y });
    this.world.glow(at.x, at.y - 37, 1.1, { tint: 0xffd59a });
  }

  private pole(id: PoleId): Image {
    const at = place(POLES[id]);
    const length = ARM[id];
    return this.scene.add.image(at.x, at.y, ENCLAVE_ATLAS, `arm-${id}:0`).setOrigin(0.5, length / (length * 2 + 14)).setDepth(DEPTH_CEILING);
  }

  // --- Painting ---

  private get painted(): boolean { return this.lit !== null; }

  private paintNext(): void {
    this.fresh ??= { day: new Pix(SHEET.w, SHEET.h), lit: new Pix(SHEET.w, SHEET.h) };
    JOBS[this.job++](this.fresh);
    if (this.job < JOBS.length) return;
    for (const [key, { data }] of [[DAY, this.fresh.day], [LIT, this.fresh.lit]] as const) {
      const texture = this.scene.textures.createCanvas(key, SHEET.w, SHEET.h)!;
      texture.getContext().putImageData(new ImageData(data, SHEET.w, SHEET.h), 0, 0);
      texture.refresh();
    }
    this.fresh = null;
    this.show();
  }

  /** He is already on the avenue, so the rest is painted while he is still in the dark. */
  finish(): void {
    while (!this.painted) this.paintNext();
  }

  private show(): void {
    const { x, y } = place({ x: 0, y: 0 });
    this.scene.add.image(x, y, DAY).setOrigin(0).setDepth(1);
    this.lit = this.scene.add.image(x, y, LIT).setOrigin(0).setDepth(DEPTH_GLOW).setAlpha(this.dark);
  }

  light(day: number): void {
    this.dark = Math.max(0, 1 - day * 1.15);
    this.lit?.setAlpha(this.dark);
  }

  /** Paints ahead while he is on his way, and only moves the water when he can see it. */
  update(dt: number, near: boolean, inside: boolean): void {
    if (near && !this.painted && --this.wait <= 0) {
      this.wait = REST;
      this.paintNext();
    }
    if (!inside) return;
    this.clock += dt;
    for (const { image, name, frames, every } of this.moving) if (image.visible) image.setFrame(`${name}:${Math.floor(this.clock / every) % frames}`);
  }

  settle(minute: number, raining: boolean, chairs: boolean): void {
    this.comforts.setVisible(chairs);
    const on = minute >= WATERING[0] && minute < WATERING[1];
    // Rain has never been a reason to stop. It is on a timer.
    for (const [i, image] of this.sprinklers.entries()) image.setVisible(on || (raining && i % 2 === 0));
  }

  destroy(): void {
    for (const body of this.bodies) this.world.removeWall(body);
  }
}
