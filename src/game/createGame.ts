import Phaser from 'phaser';
import { GameBridge } from './bridge.ts';
import { DelhiScene } from './DelhiScene.ts';
import type { Draft } from './life/body.ts';
import type { SaveGame } from './save.ts';
import { currentFocus, savedView, viewSize, type ViewSize } from './view.ts';

const viewNow = (): ViewSize => viewSize(savedView(), window.innerWidth, window.innerHeight, window.devicePixelRatio, currentFocus());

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
    scale: { mode: Phaser.Scale.NONE, ...viewNow() },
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
    const { width, height, zoom } = viewNow();
    if (width === game.scale.width && height === game.scale.height && zoom === game.scale.zoom) return;
    game.scale.resize(width, height);
    game.scale.setZoom(zoom); // last, because it sets the canvas's size on the page
  };
  window.addEventListener('resize', onResize);
  game.events.once(Phaser.Core.Events.DESTROY, () => window.removeEventListener('resize', onResize));

  if (import.meta.hot) {
    import.meta.hot.dispose(() => game.destroy(true));
  }
}
