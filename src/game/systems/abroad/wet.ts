import type Phaser from 'phaser';
import { GROUND, STAGE } from '../../art/trips/kit.ts';
import type { Land } from '../../life/abroad/places.ts';
import type { Living, Surroundings } from '../trips/life.ts';

const KEY = 'abroad-wet';
/** Heights above the ground go into the asphalt at this scale. */
const SQUASH = 0.92;

/** Every lit sign once more, upside down in the wet street, and longer than it is. */
export class Wet implements Living {
  private readonly image: Phaser.GameObjects.Image;

  constructor(private readonly air: Surroundings, land: Land, wide: number) {
    const { scene } = air.street.world;
    const { origin } = air;
    this.paint(scene, wide, land);
    this.image = scene.add.image(origin.x, origin.y + GROUND + 8, KEY).setOrigin(0).setDepth(0.5).setBlendMode('ADD').setAlpha(0);
  }

  private paint(scene: Phaser.Scene, wide: number, land: Land): void {
    const h = STAGE.h - GROUND - 8;
    const texture = scene.textures.createCanvas(KEY, wide, h);
    if (!texture) return;
    const pen = texture.getContext();
    const lit = (scene.textures.get('abroad-near-lit') as Phaser.Textures.CanvasTexture).getCanvas();
    pen.imageSmoothingEnabled = false;
    // Smeared downwards: a puddle keeps the colour and loses the shape
    for (const [stretch, alpha] of [[1, 0.5], [1.18, 0.3], [1.4, 0.2]] as const) {
      pen.globalAlpha = alpha;
      for (let y = 0; y < h; y++) {
        const from = Math.round(GROUND - y / (SQUASH * stretch));
        const push = Math.round(Math.sin(y * 1.7) * Math.min(3, y * 0.05));
        if (from >= 0) pen.drawImage(lit, 0, from, wide, 1, push, y, wide, 1);
      }
    }
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'destination-in';
    const fade = pen.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(1, land === 'tokyo' ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, wide, h);
    texture.refresh();
  }

  update(): void {
    const { street: { sky: { puddles }, now }, view: { darkness } } = this.air;
    const strength = puddles * Math.max(0, darkness * 1.3 - 0.15);
    this.image.setVisible(strength > 0.02).setAlpha(Math.min(1, strength * (1.15 + Math.sin(now * 1.4) * 0.06)));
  }

  leave(): void {
    this.image.destroy();
  }
}
