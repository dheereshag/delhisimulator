import Phaser from 'phaser';
import { stain } from '../../art/festivals/stain.ts';
import { figureOf } from '../../life/body.ts';
import { stainOn } from '../../life/festivals.ts';
import { overheadAt } from '../../places.ts';
import { openAir } from '../weather/openAir.ts';
import type { World } from '../world.ts';

const STEPS = 5;
const CUT = '~stained-';

/** What Holi leaves on him, and on whatever he rides, for as long as it takes to wash out. */
export class Stains {
  private readonly world: World;
  private readonly image: Phaser.GameObjects.Image;
  /** 0 is clean, and the last step is a man who has become a carpet. */
  private level = 0;
  /** What he looked like when the colours were cut to fit him. */
  private look = '';

  constructor(world: World) {
    this.world = world;
    this.image = world.scene.add.image(0, 0, 'shadow').setVisible(false);
    world.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.follow, this);
  }

  private follow(): void {
    const { player, state } = this.world;
    this.level = Math.ceil(stainOn(state) * STEPS);
    this.image.setVisible(this.level > 0 && player.visible);
    if (!this.image.visible) return;
    this.refit();
    this.image.setTexture(this.sheet(player.texture), player.frame.name).setOrigin(player.originX, player.originY)
      .setPosition(player.x, player.y).setScale(player.scaleX, player.scaleY).setFlipX(player.flipX).setAngle(player.angle).setAlpha(player.alpha).setDepth(player.depth + 0.05);
  }

  /** A haircut or a heavy lunch, and yesterday's colours no longer fit. */
  private refit(): void {
    const look = JSON.stringify(figureOf(this.world.state));
    if (look === this.look) return;
    this.look = look;
    this.image.setTexture('shadow');
    const { textures } = this.world.scene;
    for (const key of textures.getTextureKeys()) if (key.includes(CUT)) textures.remove(key);
  }

  /** Only the colour, cut to every pose of the sheet he is drawn from. */
  private sheet(of: Phaser.Textures.Texture): string {
    const key = `${of.key}${CUT}${this.level}`;
    const { textures } = this.world.scene;
    if (textures.exists(key)) return key;
    const source = of.getSourceImage() as HTMLCanvasElement;
    const pixels = source.getContext('2d')!.getImageData(0, 0, source.width, source.height);
    const names = of.getFrameNames();
    const frames = names.map(name => of.get(name)).map(({ cutX, cutY, cutWidth, cutHeight }) => ({ x: cutX, y: cutY, w: cutWidth, h: cutHeight }));
    stain(pixels.data, source.width, frames, this.level / STEPS, { only: true });
    const texture = textures.createCanvas(key, source.width, source.height)!;
    texture.getContext().putImageData(pixels, 0, 0);
    texture.refresh();
    for (const [i, name] of names.entries()) texture.add(name, 0, frames[i].x, frames[i].y, frames[i].w, frames[i].h);
    return key;
  }

  destroy(): void {
    this.world.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.follow, this);
  }
}

/** Whether fireworks, aeroplanes and falling petals can be seen from here. Other people’s offices have no roof in the picture either. */
export const underTheSky = ({ player: { x, y }, state }: World): boolean => state.zone === 'street' && openAir(x, y) && overheadAt(x, y) === 'sky';
