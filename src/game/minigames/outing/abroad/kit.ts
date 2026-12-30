import type Phaser from 'phaser';
import type { Land } from '../../../life/abroad/places.ts';
import { settingFor } from '../../../systems/abroad/setting.ts';
import { Pix } from '../../../art/pix.ts';
import type { Framing, Scenery } from '../scenery.ts';
import type { ActStage } from '../stage.ts';

export type Image = Phaser.GameObjects.Image;

/** The place he is standing in, with the pictures that are hanging there already. */
export const backcloth = (stage: ActStage, land: Land, framing: Omit<Framing, 'dark'>): Scenery => stage.scenery(framing, settingFor(land, stage.state.day));

/** Somebody or something from that country. */
export const local = (stage: ActStage, land: Land, name: string, x: number, y: number, depth: number, frame = 0): Image =>
  stage.image('abroad-' + land, x, y, depth, `${name}:${frame}`).setName(name);

/** A picture that is painted for this act only, standing on its foot. */
export function painted(stage: ActStage, name: string, w: number, h: number, draw: (p: Pix) => void, depth: number): Image {
  const p = new Pix(w, h);
  draw(p);
  return stage.scene.add.image(0, 0, stage.picture('abroad-' + name, p)).setOrigin(0.5, 1).setDepth(depth);
}

export interface Steering { x(): number; y(): number }
/** Both hands on the arrow keys, or on the letters. */
export function steering(stage: ActStage): Steering {
  const [left, right, up, down] = [stage.hold('A LEFT'), stage.hold('D RIGHT'), stage.hold('W UP'), stage.hold('S DOWN')];
  return { x: () => Number(right()) - Number(left()), y: () => Number(down()) - Number(up()) };
}

/** Which of the twelve walking frames, for somebody going that way. */
export const walking = (clock: number, dx: number, dy: number): number => {
  const row = dx < 0 ? 6 : dx > 0 ? 9 : dy < 0 ? 3 : 0;
  return row + (dx || dy ? 1 + Math.floor(clock * 7) % 2 : 0);
};
