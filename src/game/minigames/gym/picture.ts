import type Phaser from 'phaser';
import { Clay } from '../../art/gym/clay.ts';
import { SHOTS } from '../../art/gym/moves/index.ts';
import { FRAME, type Cast, type Shot } from '../../art/gym/moves/shot.ts';
import { SET } from '../../art/gym/sets.ts';
import type { Pix, Sprite } from '../../art/pix.ts';
import { registerSprite } from '../../textures.ts';
import type { Drill } from './drill.ts';
import type { MoveId } from './stations.ts';

const PUFFS = 7;
/** From the middle of his mouth to clean air, so that the breath never hides the face that goes with it. */
const CHEEK = 13;
/** His breath, from empty to full. */
const puff: Sprite = {
  w: 26, h: 20, frames: PUFFS,
  draw: (p, frame) => {
    const r = 1.5 + frame * 1.1;
    for (const [x, y, share] of [[13, 11, 1], [13 - r, 12, 0.7], [13 + r, 12, 0.72], [12, 11 - r * 0.7, 0.66]] as const) p.oval(Math.round(x), Math.round(y), Math.round(r * share), Math.round(r * share), '#f4f8ff', 1);
  },
};
const drop: Sprite = { w: 2, h: 3, draw: p => { p.rect(0, 0, 1, 1, '#dff4ff'); p.rect(0, 1, 2, 2, '#a9dcf4'); } };
const dust: Sprite = { w: 2, h: 2, draw: p => p.rect(0, 0, 2, 2, '#f3eee2') };

/** Puts a small picture on the screen, or changes the one that is there. */
export function canvas(scene: Phaser.Scene, key: string, { w, h, data }: Pix): string {
  const old = scene.textures.exists(key) ? scene.textures.get(key) as Phaser.Textures.CanvasTexture : null;
  if (old && (old.width !== w || old.height !== h)) scene.textures.remove(key);
  const texture = scene.textures.exists(key) ? old! : scene.textures.createCanvas(key, w, h)!;
  texture.getContext().putImageData(new ImageData(data, w, h), 0, 0);
  texture.refresh();
  return key;
}

const KEY = 'gym-body';

/** The body and everything it touches, drawn again for every frame. */
export class Picture {
  readonly image: Phaser.GameObjects.Image;
  private readonly shot: Shot<Drill>;
  private readonly now: Clay;
  private still: Clay;
  private readonly data = new ImageData(FRAME.w, FRAME.h);
  private readonly out = new Uint32Array(this.data.data.buffer);
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly breath: Phaser.GameObjects.Image;
  private readonly sweat: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly chalk: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly foot: readonly [x: number, y: number];

  constructor(scene: Phaser.Scene, move: MoveId, private cast: Cast) {
    this.shot = SHOTS[move];
    const [dx, dy] = this.shot.shift ?? [0, 0];
    this.foot = [FRAME.foot[0] + dx, FRAME.foot[1] + dy];
    this.now = this.clay();
    this.still = this.standing();
    this.texture = (scene.textures.exists(KEY) ? scene.textures.get(KEY) : scene.textures.createCanvas(KEY, FRAME.w, FRAME.h)) as Phaser.Textures.CanvasTexture;
    for (const [key, sprite] of Object.entries({ puff, drop, dust })) registerSprite(scene, 'gym-' + key, sprite);
    this.image = scene.add.image(SET.foot[0] - FRAME.foot[0], SET.foot[1] - FRAME.foot[1], KEY).setOrigin(0).setDepth(10);
    this.breath = scene.add.image(0, 0, 'gym-puff', 0).setDepth(12).setAlpha(0);
    this.sweat = scene.add.particles(0, 0, 'gym-drop', { speedX: { min: -26, max: 26 }, speedY: { min: -40, max: -8 }, gravityY: 190, lifespan: 620, emitting: false }).setDepth(13);
    this.chalk = scene.add.particles(0, 0, 'gym-dust', { speed: { min: 6, max: 46 }, gravityY: 22, lifespan: 900, alpha: { start: 0.8, end: 0 }, emitting: false }).setDepth(13);
  }

  private clay(): Clay {
    return new Clay(FRAME.w, FRAME.h, ...this.foot, this.shot.camera);
  }

  private standing(): Clay {
    const still = this.clay();
    this.shot.still(still, this.cast);
    return still;
  }

  /** Other plates on the bar, or a pin in another hole. */
  load(load: number): void {
    this.cast = { ...this.cast, load };
    this.still = this.standing();
  }

  draw(drill: Drill): void {
    const mouth = this.shot.moving(this.now.begin(this.still), this.cast, drill);
    this.now.onto(this.out);
    this.texture.getContext().putImageData(this.data, 0, 0);
    this.texture.refresh();
    const { x, y } = this.now.pixel(mouth);
    this.breathe(drill, this.image.x + x, this.image.y + y);
  }

  private breathe({ breath, strainNow }: Drill, x: number, y: number): void {
    const full = Math.max(0, Math.min(1, breath));
    this.breath.setPosition(Math.round(x + CHEEK + 4 + 9 * full), Math.round(y + 3)).setFrame(Math.round(full * (PUFFS - 1))).setAlpha(0.2 + 0.4 * full);
    if (strainNow > 0.55 && Math.random() < (strainNow - 0.5) * 0.22) this.sweat.emitParticleAt(x - 8 + Math.random() * 16, y - 16, 1);
  }

  /** A clap of chalk where his hands are, or dust under something that was put down in a hurry. */
  cloud(x: number, y: number, count: number): void {
    this.chalk.emitParticleAt(SET.foot[0] + x, SET.foot[1] + y, count);
  }
}
