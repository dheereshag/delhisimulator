import type Phaser from 'phaser';
import { mirrorView, type MirrorId } from '../../art/mirror.ts';
import { signature } from '../../art/hero.ts';
import { render, type Sprite } from '../../art/pix.ts';
import { dwellingOf } from '../../art/homes/plan.ts';
import { GLASS as PANE } from '../../art/washroom.ts';
import type { Figure } from '../../life/body.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { Point, World } from '../world.ts';

/** The glass over the washbasin, in the world, wherever he lives. */
export function glassOf({ state }: World): typeof PANE & Point {
  const { x, y } = dwellingOf(state.life.property.home)?.washroom ?? { x: 192, y: 96 };
  return { ...PANE, x: x + PANE.x, y: y + PANE.y } as typeof PANE & Point;
}
/** Where he has to stand to be in it, measured from the glass. */
const SEEN = { left: -8, right: 24, bottom: 70 } as const;
/** Frames that look back at us while he looks at the glass: down and up trade places. */
const TURNED = [3, 4, 5, 0, 1, 2, 6, 7, 8, 9, 10, 11];
/** His head starts here in his frame, whatever his height. */
const HAIR_ROW = 4;

/** The small mirror, with him in it as he walks past. */
export class Reflection {
  private readonly world: World;
  private readonly image: Phaser.GameObjects.Image;
  private readonly glass: ReturnType<typeof glassOf>;

  constructor(world: World) {
    this.world = world;
    this.glass = glassOf(world);
    this.image = world.scene.add.image(0, 0, world.player.texture.key, 0).setOrigin(0).setDepth(1.01).setTint(0xcfe6ee).setVisible(false);
  }

  update(): void {
    const { glass, world: { player } } = this;
    const frame = TURNED[Number(player.frame.name)];
    const seen = player.visible && frame !== undefined && player.x > glass.x + SEEN.left && player.x < glass.x + SEEN.right && player.y > glass.y && player.y < glass.y + SEEN.bottom;
    this.image.setVisible(seen);
    if (!seen) return;
    const left = Math.round(player.x) - 10;
    const top = glass.y - HAIR_ROW + Math.round((player.y - glass.y - 36) / 12);
    this.image.setTexture(player.texture.key, frame).setPosition(left, top);
    this.crop(glass.x - left, glass.y - top);
  }

  /** Only what is inside the glass, which may begin outside his picture. */
  private crop(x: number, y: number): void {
    const [cx, cy] = [Math.max(0, x), Math.max(0, y)];
    this.image.setCrop(cx, cy, this.glass.w + Math.min(0, x), this.glass.h + Math.min(0, y));
  }
}

const KEYS: Record<MirrorId, string> = { home: 'mirror-home', own: 'mirror-own', barber: 'mirror-barber' };

/** Half a mirror until he has a bathroom of his own. */
export const mirrorAt = ({ state }: World): MirrorId => dwellingOf(state.life.property.home) ? 'own' : 'home';

/** A picture that hangs over his head for as long as something is going on in it. */
export class Panel {
  private readonly scene: Phaser.Scene;
  private readonly image: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.image = scene.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 1).setDepth(DEPTH_AIR + 1).setVisible(false);
  }

  /** Hangs it there, growing out of the wall. */
  open(key: string, first: Sprite, { x, y }: Point): void {
    registerSprite(this.scene, key, first);
    this.image.setTexture(key);
    if (this.image.visible) return;
    this.image.setPosition(Math.round(x), Math.round(y)).setVisible(true).setScale(0.25).setAlpha(0);
    this.scene.tweens.add({ targets: this.image, scale: 1, alpha: 1, duration: 160, ease: 'Cubic.easeOut' });
  }

  paint(sprite: Sprite): void {
    const { data, w, h } = render(sprite);
    const texture = this.image.texture as Phaser.Textures.CanvasTexture;
    texture.getContext().putImageData(new ImageData(data, w, h), 0, 0);
    texture.refresh();
  }

  close(): void {
    if (!this.image.visible) return;
    this.scene.tweens.killTweensOf(this.image);
    this.image.setVisible(false);
  }
}

/** The same mirror as he sees it: large, and with whatever he is thinking of trying on. */
export class Closeup {
  private readonly panel: Panel;
  private shown = '';
  private id: MirrorId = 'home';

  constructor(scene: Phaser.Scene) {
    this.panel = new Panel(scene);
  }

  open(id: MirrorId, figure: Figure, at: Point): void {
    this.id = id;
    this.shown = '';
    this.panel.open(KEYS[id], mirrorView(figure, id), at);
    this.show(figure);
  }

  show(figure: Figure): void {
    const seen = signature(figure) + figure.outfit;
    if (seen === this.shown) return;
    this.shown = seen;
    this.panel.paint(mirrorView(figure, this.id));
  }

  close(): void {
    this.panel.close();
  }
}
