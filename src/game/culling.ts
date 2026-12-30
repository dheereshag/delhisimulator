import type Phaser from 'phaser';

/** What decides whether a picture can be on the screen. */
export interface Placed {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  scrollFactorX: number;
  scrollFactorY: number;
  frame: { realWidth: number; realHeight: number };
}

export interface View { scrollX: number; scrollY: number; width: number; height: number }

/** Room for a hop, a shaking camera and an origin outside the picture. */
const SLACK = 32;

/** Whether any of it may be in view. Generous, so that neither its origin nor its angle matters. */
export function inView({ x, y, scaleX, scaleY, scrollFactorX, scrollFactorY, frame }: Placed, { scrollX, scrollY, width, height }: View): boolean {
  const reach = frame.realWidth * Math.abs(scaleX) + frame.realHeight * Math.abs(scaleY) + SLACK;
  const left = x - scrollX * scrollFactorX;
  const top = y - scrollY * scrollFactorY;
  return left + reach > 0 && top + reach > 0 && left - reach < width && top - reach < height;
}

function shows(child: Phaser.GameObjects.GameObject, camera: Phaser.Cameras.Scene2D.Camera): boolean {
  if (child.type === 'Zone' || !child.willRender(camera)) return false;
  return (child.type !== 'Image' && child.type !== 'Sprite') || inView(child as Phaser.GameObjects.Image, camera);
}

/** Phaser draws everything in a scene wherever it is, and this one has thousands of things. The camera must not zoom. */
export function cullOffScreen(cameras: Phaser.Cameras.Scene2D.CameraManager): void {
  cameras.getVisibleChildren = (children, camera) => children.filter(child => shows(child, camera));
}
