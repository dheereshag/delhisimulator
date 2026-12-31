import Phaser from 'phaser';
import { inVest } from '../../art/gym/regulars.ts';
import { note } from '../../art/gym/writing.ts';
import type { Lifter } from '../../art/gym/body.ts';
import { Clay } from '../../art/gym/clay.ts';
import type { FaceKey } from '../../art/treats/cast.ts';
import { bales, CROWD_AT, paintYard, villagers, YARD } from '../../art/treats/pit.ts';
import type { Pix, Sprite } from '../../art/pix.ts';
import { figureOf } from '../../life/body.ts';
import { SKINS } from '../../life/look.ts';
import { registerSprite } from '../../textures.ts';
import type { SimState } from '../../types.ts';
import { canvas } from '../gym/picture.ts';
import { lamplight } from '../kite/backdrop.ts';

const grain: Sprite = { w: 2, h: 2, draw: p => p.rect(0, 0, 2, 2, '#c0683c') };
const drop: Sprite = { w: 2, h: 3, draw: p => { p.rect(0, 0, 1, 1, '#dff4ff'); p.rect(0, 1, 2, 2, '#a9dcf4'); } };
const SIGN = 'WRESTLING PIT';
const BIG_DAY = 'SPRING TOURNAMENT';

/** Himself, in what the pit lends to people who came in office clothes. */
export function inTheRing(state: SimState): Lifter {
  const figure = figureOf(state);
  const skin = SKINS[figure.look.skin];
  return { ...inVest(figure), kit: { top: skin, low: '#c04a3c', sleeve: 0, leg: 0.3, shoe: skin } };
}

/** A picture of clay that is made again for every frame. */
export class Moving {
  readonly image: Phaser.GameObjects.Image;
  readonly clay: Clay;
  private readonly blank: Clay;
  private readonly data: ImageData;
  private readonly out: Uint32Array;
  private readonly texture: Phaser.Textures.CanvasTexture;

  constructor(scene: Phaser.Scene, key: string, { w, h, foot }: { w: number; h: number; foot: readonly [number, number] }, camera = { yaw: 0, pitch: 0.12 }) {
    this.clay = new Clay(w, h, foot[0], foot[1], camera);
    this.blank = new Clay(w, h, foot[0], foot[1], camera);
    this.data = new ImageData(w, h);
    this.out = new Uint32Array(this.data.data.buffer);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    this.texture = scene.textures.createCanvas(key, w, h)!;
    this.image = scene.add.image(0, 0, key).setOrigin(foot[0] / w, foot[1] / h);
  }

  draw(paint: (clay: Clay) => void): void {
    paint(this.clay.begin(this.blank));
    this.clay.onto(this.out);
    this.texture.getContext().putImageData(this.data, 0, 0);
    this.texture.refresh();
  }
}

/** A painted place with its dust, its sweat and its scraps of paper. The middle of its ground is at 0, 0. */
export class Place {
  readonly dust: Phaser.GameObjects.Particles.ParticleEmitter;
  readonly sweat: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly scene: Phaser.Scene;
  private readonly ground: number;
  private crowd: Phaser.GameObjects.Image | null = null;
  private notes = 0;

  constructor(scene: Phaser.Scene, state: SimState, picture: Pix, ground: number) {
    this.scene = scene;
    this.ground = ground;
    canvas(scene, 'pit-yard', picture);
    scene.add.image(0, ground, 'pit-yard').setOrigin(0.5, 1).setTint(lamplight(state.minuteOfDay));
    registerSprite(scene, 'pit-grain', grain);
    registerSprite(scene, 'pit-drop', drop);
    this.dust = scene.add.particles(0, 0, 'pit-grain', { speedX: { min: -70, max: 70 }, speedY: { min: -70, max: -8 }, gravityY: 190, lifespan: 700, emitting: false }).setDepth(12);
    this.sweat = scene.add.particles(0, 0, 'pit-drop', { speedX: { min: -34, max: 34 }, speedY: { min: -40, max: -8 }, gravityY: 190, lifespan: 600, emitting: false }).setDepth(12);
    this.aim();
    scene.scale.on('resize', this.aim, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off('resize', this.aim, this));
  }

  private aim(): void {
    const { width, height } = this.scene.scale;
    this.scene.cameras.main.setBackgroundColor(0x2c5030).setRoundPixels(true).setScroll(-Math.round(width / 2), this.ground - height);
  }

  /** What somebody says, with the tail of the paper over a place. */
  say(words: string, x: number, y: number, seconds: number): void {
    this.hush();
    const pix = note(words);
    const { width, height } = this.scene.scale;
    const [half, top] = [width / 2, this.ground - height + 4];
    const left = Math.max(-half + 4, Math.min(half - pix.w - 4, x + 18 - pix.w));
    this.scene.add.image(Math.round(left), Math.round(Math.max(top, y - pix.h)), canvas(this.scene, 'pit-note', pix)).setOrigin(0).setDepth(20).setName('pit-note');
    const mine = ++this.notes;
    this.scene.time.delayedCall(seconds * 1000, () => { if (mine === this.notes) this.hush(); });
  }

  hush(): void {
    this.scene.children.getByName('pit-note')?.destroy();
  }

  /** People along the wall, for a day on which there are any. */
  fill(state: SimState): void {
    registerSprite(this.scene, 'pit-villagers', villagers);
    registerSprite(this.scene, 'pit-bales', bales);
    const row = (key: string, y: number, depth: number) => this.scene.add.image(0, y, key, 0).setOrigin(0.5, 1).setDepth(depth).setTint(lamplight(state.minuteOfDay));
    this.crowd = row('pit-villagers', CROWD_AT, 1);
    row('pit-bales', CROWD_AT + 5, 2);
  }

  /** Arms up, and on their toes. */
  cheer(times: number): void {
    const { crowd } = this;
    if (!crowd) return;
    this.scene.tweens.killTweensOf(crowd);
    crowd.setFrame(1).setY(CROWD_AT);
    this.scene.tweens.add({ targets: crowd, y: CROWD_AT - 4, duration: 130, yoyo: true, repeat: times, onComplete: () => crowd.setFrame(0) });
  }

  stick(key: string, pix: Pix, x: number, y: number): void {
    this.scene.children.getByName(key)?.destroy();
    this.scene.add.image(Math.round(x), Math.round(y), canvas(this.scene, key, pix)).setOrigin(0.5, 0).setDepth(15).setName(key);
  }
}

/** The yard of the pit, with whoever has time to watch. */
export function yardOf(scene: Phaser.Scene, state: SimState, watching: readonly FaceKey[], bigDay = false): Place {
  const place = new Place(scene, state, paintYard(watching, bigDay ? BIG_DAY : SIGN), YARD.ground);
  if (bigDay) place.fill(state);
  return place;
}

/** Over the head of the man with his arms folded. */
export const COACH = { x: -146, y: -186 } as const;
