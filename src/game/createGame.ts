import Phaser from 'phaser';
import { GameBridge } from './bridge.ts';
import { WORLD_HEIGHT } from './config.ts';
import { DelhiScene } from './DelhiScene.ts';
import type { Draft } from './life/body.ts';
import type { SaveGame } from './save.ts';

/** Whole-number zoom that fills the window and shows roughly 320 x 220 game pixels or more. */
function viewSize(): { width: number; height: number; zoom: number } {
  const { innerWidth, innerHeight } = window;
  const zoom = Math.max(
    1,
    Math.floor(Math.min(innerWidth / 320, innerHeight / 220)),
    Math.ceil(innerHeight / WORLD_HEIGHT)
  );
  return { width: Math.ceil(innerWidth / zoom), height: Math.ceil(innerHeight / zoom), zoom };
}

export function createGame(parentId: string, bridge: GameBridge, save: SaveGame | null, draft: Draft | null = null): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: parentId,
    backgroundColor: '#1d191b',
    pixelArt: true,
    banner: false,
    audio: { noAudio: true }, // howler plays all sound
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scale: { mode: Phaser.Scale.NONE, ...viewSize() },
    scene: [new DelhiScene(bridge, save, draft)],
  });

  survive(game);
  bindWindow(game);
  return game;
}

/** Phaser's loop ends for good on an uncaught error. Whatever goes wrong in one frame must not cost him the whole evening. */
function survive(game: Phaser.Game): void {
  const { step } = game;
  let last = '';
  game.step = (time, delta) => {
    try {
      step.call(game, time, delta);
    } catch (error) {
      if (String(error) !== last) console.error(error);
      last = String(error);
    }
  };
}

function bindWindow(game: Phaser.Game): void {
  const onResize = (): void => {
    const { width, height, zoom } = viewSize();
    game.scale.resize(width, height);
    game.scale.setZoom(zoom); // last, because it sets the canvas's size on the page
  };
  window.addEventListener('resize', onResize);
  game.events.once(Phaser.Core.Events.DESTROY, () => window.removeEventListener('resize', onResize));

  if (import.meta.hot) {
    import.meta.hot.dispose(() => game.destroy(true));
  }
}
