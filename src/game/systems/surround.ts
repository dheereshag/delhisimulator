import Phaser from 'phaser';
import type { Rect } from '../map.ts';
import { viewBounds } from '../places.ts';
import { DEPTH_AIR } from './depth.ts';
import type { System, World } from './world.ts';

/** The colour behind everything, as in createGame.ts. */
const DARK = 0x1d191b;
/** Far enough past the edge for any window. */
const BEYOND = 900;
/** The stage fades into the dark in so many steps of so many pixels. */
const FADE = { steps: 6, wide: 4 } as const;

/** The four sides of a frame whose inner edge lies `inset` pixels inside a stage, `wide` pixels across. */
export function frameSides([x, y, w, h]: Rect, inset: number, wide: number): Rect[] {
  const [left, top, right, bottom] = [x + inset, y + inset, x + w - inset, y + h - inset];
  return [
    [left - wide, top - wide, right - left + 2 * wide, wide], [left - wide, bottom, right - left + 2 * wide, wide],
    [left - wide, top, wide, bottom - top], [right, top, wide, bottom - top],
  ];
}

/** Where the window is larger than a stage, the picture ends softly, and nothing drifts about in the dark around it. */
export function createSurround({ scene, player }: World): System {
  let frame: Phaser.GameObjects.Graphics;
  let drawn = '';

  function draw(rect: Rect): void {
    frame.clear();
    for (let i = 0; i < FADE.steps; i++) {
      frame.fillStyle(DARK, 1 - i / FADE.steps);
      const wide = i ? FADE.wide : BEYOND;
      for (const side of frameSides(rect, i * FADE.wide, wide)) frame.fillRect(...side);
    }
  }

  return {
    create() {
      drawn = '';
      frame = scene.add.graphics().setDepth(DEPTH_AIR + 20).setVisible(false);
    },
    update() {
      const rect = viewBounds(player.x, player.y);
      frame.setVisible(scene.scale.width > rect[2] || scene.scale.height > rect[3]);
      if (!frame.visible || String(rect) === drawn) return;
      drawn = String(rect);
      draw(rect);
    },
  };
}
