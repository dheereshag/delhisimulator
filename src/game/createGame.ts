import Phaser from 'phaser';
import { GameBridge } from './bridge.ts';
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.ts';
import { DelhiScene } from './DelhiScene.ts';
import type { SaveGame } from './save.ts';

export function createGame(parentId: string, bridge: GameBridge, save: SaveGame | null): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: parentId,
    backgroundColor: '#0e0c0a',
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
    scale: {
      parent: parentId,
      mode: Phaser.Scale.NONE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: VIEW_WIDTH,
      height: VIEW_HEIGHT,
      zoom: Phaser.Scale.MAX_ZOOM,
    },
    scene: [new DelhiScene(bridge, save)],
  });

  const handleResize = (): void => {
    if (game.scale.getMaxZoom() !== game.scale.zoom) {
      game.scale.setMaxZoom();
    }
  };
  game.scale.on(Phaser.Scale.Events.RESIZE, handleResize);

  const windowResize = (): void => {
    game.scale.refresh();
    handleResize();
  };
  window.addEventListener('resize', windowResize);

  game.events.once(Phaser.Core.Events.DESTROY, () => {
    window.removeEventListener('resize', windowResize);
    game.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
  });

  if (import.meta.hot) {
    import.meta.hot.dispose(() => game.destroy(true));
  }

  return game;
}
