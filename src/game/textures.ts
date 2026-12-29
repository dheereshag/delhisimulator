import Phaser from 'phaser';
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import { paintSurfaces, windowLight } from './art/surfaces.ts';
import { headlamp, nightStreet, streetShadows, sunset, tailLamp, vignette, type Scenery } from './art/light.ts';
import { home } from './art/home.ts';
import { office } from './art/office.ts';
import { people } from './art/people.ts';
import { render } from './art/pix.ts';
import { shops } from './art/shops.ts';
import { street } from './art/street.ts';

/** Draws every sprite once. Frames are numbered from 0, also for single-frame sprites. */
export function registerGameTextures(scene: Phaser.Scene): void {
  for (const [key, sprite] of Object.entries({ ...people, ...home, ...street, ...shops, ...office })) {
    const pix = render(sprite);
    const texture = scene.textures.createCanvas(key, pix.w, pix.h)!;
    texture.getContext().putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
    texture.refresh();
    for (let f = 0; f < (sprite.frames ?? 1); f++) texture.add(f, 0, f * sprite.w, 0, sprite.w, sprite.h);
  }

  const surfaces = scene.textures.createCanvas('surfaces', WORLD_WIDTH, WORLD_HEIGHT)!;
  paintSurfaces(surfaces.getContext());
  surfaces.refresh();
  const sunlight = scene.textures.createCanvas('sunlight', 72, 68)!;
  windowLight(sunlight.getContext());
  sunlight.refresh();
  registerLighting(scene);
}

function registerLighting(scene: Phaser.Scene): void {
  const shadow = scene.textures.createCanvas('shadow', 48, 12)!;
  const brush = shadow.getContext();
  brush.fillStyle = '#19142666';
  for (const radius of [5, 3]) {
    brush.beginPath();
    brush.ellipse(24, 6, radius * 4.5, radius, 0, 0, Math.PI * 2);
    brush.fill();
  }
  shadow.refresh();

  const glow = scene.textures.createCanvas('glow', 128, 128)!;
  const ctx = glow.getContext();
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,214,140,0.9)');
  gradient.addColorStop(0.4, 'rgba(255,190,100,0.35)');
  gradient.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  glow.refresh();

  const smog = scene.textures.createCanvas('smog', 2, 2)!;
  smog.getContext().fillStyle = '#ead2a4';
  smog.getContext().fillRect(0, 0, 2, 2);
  smog.refresh();
}

export function registerStreetLighting(scene: Phaser.Scene, props: Scenery[]): void {
  for (const [key, paint] of Object.entries({ sunset, vignette })) {
    const overlay = scene.textures.createCanvas(key, 256, 144)!;
    paint(overlay.getContext());
    overlay.refresh();
  }

  const beam = scene.textures.createCanvas('beam', 76, 32)!;
  headlamp(beam.getContext());
  beam.refresh();

  const tail = scene.textures.createCanvas('tail', 16, 10)!;
  tailLamp(tail.getContext());
  tail.refresh();

  const lights = scene.textures.createCanvas('night-street', WORLD_WIDTH, 352)!;
  nightStreet(lights.getContext(), props);
  lights.refresh();

  const shade = scene.textures.createCanvas('street-shadows', WORLD_WIDTH, 240)!;
  streetShadows(shade.getContext(), props, (key) => scene.textures.get(key).getSourceImage() as HTMLCanvasElement);
  shade.refresh();
}
