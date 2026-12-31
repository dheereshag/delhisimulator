import Phaser from 'phaser';
import { OUTFITS, WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import { campuses } from './district.ts';
import { paintLaptop, paintOffice } from './art/campus.ts';
import { paintDistrict } from './art/ringRoad.ts';
import { paintSurfaces, windowLight } from './art/surfaces.ts';
import { headlamp, nightStreet, streetShadows, sunset, tailLamp, vignette, type Scenery } from './art/light.ts';
import { washroom } from './art/washroom.ts';
import { home, PILLOW } from './art/home.ts';
import { namePlate, office } from './art/office.ts';
import { heroSprite, napper, signature, sleeper } from './art/hero.ts';
import { wornBy } from './art/heroWear.ts';
import type { OutfitId, SimState } from './types.ts';
import { people } from './art/people.ts';
import { render, type Sprite } from './art/pix.ts';
import { boughtSheet, type Use } from './art/garage/sheets.ts';
import { parkedSheet, pushingSheet, ridingSheet, type Gear, type PaintId, type StickerId } from './art/rider.ts';
import { shops } from './art/shops.ts';
import { street } from './art/street.ts';
import { terraceProps } from './art/terrace/props.ts';
import type { Turntable } from './art/voxel.ts';
import { figureOf, type Figure } from './life/body.ts';
import { inUse, owns } from './life/flat.ts';
import { wheelsOf } from './life/garage.ts';
import { wetness } from './weather.ts';

/** Draws every sprite once. Frames are numbered from 0, also for single-frame sprites. */
export function registerGameTextures(scene: Phaser.Scene, state: SimState): void {
  drawHero(scene, figureOf(state));
  registerSprite(scene, 'name-plate', namePlate(state.life.body.name));
  for (const [key, sprite] of Object.entries({ ...people, ...home, ...street, ...shops, ...office })) {
    registerSprite(scene, key, sprite);
  }

  registerSprite(scene, 'washroom', washroom);
  registerSprite(scene, 'laptop', { w: 38, h: 32, draw: paintLaptop });
  for (const { id } of campuses) {
    registerSprite(scene, id, { w: 320, h: 224, draw: pix => paintOffice(pix, id) });
  }
  bake(scene, 'surfaces', WORLD_WIDTH, WORLD_HEIGHT, ctx => {
    paintSurfaces(ctx);
    paintDistrict(ctx);
  });
  bake(scene, 'sunlight', 72, 68, windowLight);
  bake(scene, 'shadow', 48, 12, shadow);
  bake(scene, 'glow', 128, 128, glow);
  bake(scene, 'smog', 2, 2, (ctx) => {
    ctx.fillStyle = '#ead2a4';
    ctx.fillRect(0, 0, 2, 2);
  });
}

export function registerSprite(scene: Phaser.Scene, key: string, sprite: Sprite): void {
  if (scene.textures.exists(key)) return;
  const pix = render(sprite);
  const texture = scene.textures.createCanvas(key, pix.w, pix.h)!;
  texture.getContext().putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
  texture.refresh();
  for (let f = 0; f < (sprite.frames ?? 1); f++) texture.add(f, 0, f * sprite.w, 0, sprite.w, sprite.h);
}

/** What each of his pictures shows, by texture. */
const shown = new WeakMap<Phaser.Textures.Texture, string>();

/** Draws him in every outfit, what he puts on against the weather, and him in his bed. Pictures of how he used to look are painted over. */
export function drawHero(scene: Phaser.Scene, figure: Figure): void {
  for (const outfit of Object.keys(OUTFITS) as OutfitId[]) {
    const key = `aman-${outfit}`;
    const wears = { ...figure, outfit };
    keepDrawn(scene, key, signature(wears), () => heroSprite(wears));
  }
  for (const id of ['coat', 'cap', 'mask'] as const) keepDrawn(scene, `aman-${id}`, signature(figure), () => wornBy(figure, id));
  keepDrawn(scene, 'bed', signature(figure), () => sleeper(home.bed, figure, PILLOW));
  keepDrawn(scene, 'terrace-charpai', signature(figure), () => napper(terraceProps.charpai, figure));
}

function keepDrawn(scene: Phaser.Scene, key: string, seen: string, sprite: () => Sprite): void {
  if (!scene.textures.exists(key)) registerSprite(scene, key, sprite());
  else if (shown.get(scene.textures.get(key)) !== seen) repaint(scene.textures.get(key) as Phaser.Textures.CanvasTexture, sprite());
  shown.set(scene.textures.get(key), seen);
}

function repaint(texture: Phaser.Textures.CanvasTexture, sprite: Sprite): void {
  const { data, w, h } = render(sprite);
  texture.getContext().putImageData(new ImageData(data, w, h), 0, 0);
  texture.refresh();
}

/** One row of headings per pose. Frames turn about the spot where the thing stands. */
export function registerTurntable(scene: Phaser.Scene, key: string, sheet: Turntable): void {
  if (scene.textures.exists(key)) return;
  const { data, w, h } = render(sheet);
  const image = new ImageData(data, w, h);
  const width = sheet.w * sheet.headings;
  const texture = scene.textures.createCanvas(key, width, w / width * h)!;
  for (let row = 0; row * width < w; row++) texture.getContext().putImageData(image, -row * width, row * h, row * width, 0, width, h);
  texture.refresh();
  for (let f = 0; f < sheet.frames!; f++) {
    const frame = texture.add(f, 0, f % sheet.headings * sheet.w, Math.floor(f / sheet.headings) * h, sheet.w, h)!;
    Object.assign(frame, { customPivot: true, pivotX: 0.5, pivotY: sheet.originY });
  }
}

/** Large sheets that can be drawn again at any time, in the order in which they were last asked for. */
const sheets = new WeakMap<Phaser.Textures.TextureManager, string[]>();
/** Everything he owns in every weather for a day or two. A rider in one coat takes about 3 MB. */
const KEPT = 10;

/** Draws a turntable unless it is there already, and forgets old ones that nobody is looking at. Ask again before every use. */
export function drawnSheet(scene: Phaser.Scene, key: string, draw: () => Turntable): string {
  const { textures } = scene;
  if (!textures.exists(key)) registerTurntable(scene, key, draw());
  const known = (sheets.get(textures) ?? []).filter(other => other !== key && textures.exists(other)).concat(key);
  const old = known.slice(0, -KEPT).filter(other => !onShow(scene, other));
  for (const other of old) textures.remove(other);
  sheets.set(textures, known.filter(other => !old.includes(other)));
  return key;
}

function onShow({ game }: Phaser.Scene, key: string): boolean {
  return game.scene.scenes.some(({ children }) => children?.list.some(child => (child as Phaser.GameObjects.Image).texture?.key === key));
}

/** Paint and stickers, by the ends of their ids: body-red is red. */
function finishOf(state: SimState): Pick<Gear, 'paint' | 'sticker'> {
  const [paint, sticker] = (['body', 'sticker'] as const).map(slot => inUse(state, slot)?.split('-')[1]);
  return { paint: paint as PaintId | undefined, sticker: sticker as StickerId | undefined };
}

/** What he has bolted on, what has fallen off, and what he wears in the rain. */
function gearOf(state: SimState): Gear {
  const { helmet, brokenBelt, brokenLamp, brokenMirror, life: { comfort } } = state;
  const raincoat = comfort.raincoat && !comfort.covered && wetness(state.day, state.minuteOfDay) > 0.08;
  return {
    helmet, fullFace: owns(state, 'helmet'), raincoat, box: owns(state, 'box'), horn: owns(state, 'horn'), leds: owns(state, 'leds'),
    brokenBelt, brokenLamp, brokenMirror, ...finishOf(state),
  };
}

/** Draws whatever he rides in its present condition the first time it is needed. */
export function scooterTexture(scene: Phaser.Scene, state: SimState, pose: Use): string {
  if (wheelsOf(state).id !== 'step') {
    const { key, draw } = boughtSheet(state, pose, gearOf(state));
    return drawnSheet(scene, key, draw);
  }
  return oldScooterTexture(scene, state, pose);
}

/** The one from 2012, which is also drawn where it waits when he is using something better. */
export function oldScooterTexture(scene: Phaser.Scene, state: SimState, pose: Use): string {
  const gear = gearOf(state);
  const { brokenBelt, brokenLamp, brokenMirror } = state;
  const figure = figureOf(state);
  const who = `${figure.outfit}-${signature(figure)}`;
  const worn = pose !== 'riding' ? '' : (gear.raincoat ? '-coat' : '') + (!gear.helmet ? '-bare' : gear.fullFace ? '-visor' : '');
  const fitted = (['box', 'horn', 'leds'] as const).filter(part => gear[part]).map(part => '-' + part).join('');
  const finish = [gear.paint, gear.sticker].filter(Boolean).map(look => '-' + look).join('');
  const damage = brokenBelt || brokenLamp || brokenMirror ? '-' + Number(brokenBelt) + Number(brokenLamp) + Number(brokenMirror) : '';
  const key = (pose === 'parked' ? 'scooter' : pose === 'pushing' ? `push-${who}` : `ride-${who}`) + worn + fitted + finish + damage;
  return drawnSheet(scene, key, () => pose === 'parked' ? parkedSheet(gear) : pose === 'pushing' ? pushingSheet(figure, gear) : ridingSheet(figure, gear));
}

export function bake(scene: Phaser.Scene, key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height)!;
  paint(texture.getContext());
  texture.refresh();
}

function shadow(brush: CanvasRenderingContext2D): void {
  brush.fillStyle = '#19142666';
  for (const radius of [5, 3]) {
    brush.beginPath();
    brush.ellipse(24, 6, radius * 4.5, radius, 0, 0, Math.PI * 2);
    brush.fill();
  }
}

function glow(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,214,140,0.9)');
  gradient.addColorStop(0.4, 'rgba(255,190,100,0.35)');
  gradient.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
}

export function registerStreetLighting(scene: Phaser.Scene, props: Scenery[]): void {
  bake(scene, 'sunset', 256, 144, sunset);
  bake(scene, 'vignette', 256, 144, vignette);
  bake(scene, 'beam', 76, 32, headlamp);
  bake(scene, 'tail', 16, 10, tailLamp);
  bake(scene, 'night-street', WORLD_WIDTH, 352, (ctx) => nightStreet(ctx, props));
  bake(scene, 'street-shadows', WORLD_WIDTH, 240, (ctx) =>
    streetShadows(ctx, props, (key) => scene.textures.get(key).getSourceImage() as HTMLCanvasElement)
  );
}

// Canvas has no vertex tint. Reuse a single recolorable copy per window type across the whole day.
const colors = new WeakMap<Phaser.Textures.Texture, number>();

export function tintImage(image: Phaser.GameObjects.Image, color: number): Phaser.GameObjects.Image {
  if (image.scene.renderer.type === Phaser.WEBGL) return image.setTint(color);

  const textures = image.scene.textures;
  const [source] = image.texture.key.split(':');
  const key = source === 'glow' ? 'glow:' + color : source + ':tinted';
  const canvas = textures.get(source).getSourceImage() as HTMLCanvasElement;
  const target = textures.exists(key)
    ? textures.get(key) as Phaser.Textures.CanvasTexture
    : textures.createCanvas(key, canvas.width, canvas.height)!;
  if (colors.get(target) !== color) {
    colorize(canvas, target, color);
    colors.set(target, color);
  }
  return image.texture === target ? image : image.setTexture(key);
}

function colorize(source: HTMLCanvasElement, target: Phaser.Textures.CanvasTexture, color: number): void {
  const pixels = source.getContext('2d')!.getImageData(0, 0, source.width, source.height);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    data[i] *= (color >> 16) / 255;
    data[i + 1] *= ((color >> 8) & 255) / 255;
    data[i + 2] *= (color & 255) / 255;
  }
  target.getContext().putImageData(pixels, 0, 0);
  target.refresh();
}
