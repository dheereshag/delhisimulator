import type Phaser from 'phaser';
import { noticeBoard } from '../../art/quests/board.ts';
import { boardOpen, claimable, todays } from '../../life/dailies.ts';
import { registerSprite } from '../../textures.ts';
import type { World } from '../world.ts';

/** On the grass between the tea stall and Motor Works, where everybody passes and nobody reads. */
export const BOARD = { x: 818, y: 309 } as const;
const WIDTH = 40;

/** The notice board in the market. Papers that have been paid for are taken down. */
export class NoticeBoard {
  private readonly world: World;
  private readonly image: Phaser.GameObjects.Image;
  private readonly lamp: Phaser.GameObjects.Image;

  constructor(world: World) {
    this.world = world;
    registerSprite(world.scene, 'notice-board', noticeBoard);
    const { x, y } = BOARD;
    this.image = world.scene.add.image(x, y + 2, 'notice-board', 0).setOrigin(0.5, 1).setDepth(y);
    this.lamp = world.glow(x, y - 30, 0.7);
    world.addWall([x - WIDTH / 2, y - 5, WIDTH, 6]);
    world.addSpot({ id: 'notice-board', at: { x, y: y + 12 }, radius: 26, prompt: () => this.prompt(), use: () => this.read() });
    this.refresh();
  }

  private prompt(): string {
    const ready = claimable(this.world.state);
    return ready ? `Notice board: ${ready} to collect` : 'Read the notice board';
  }

  private read(): void {
    if (!boardOpen(this.world.state)) return this.world.speak('Lost: one goat. Found: one goat. New papers every morning, it says.', 3400);
    this.world.audio.cue('tap');
    this.world.hud({ type: 'board' });
  }

  refresh(): void {
    this.image.setFrame(todays(this.world.state).filter(({ claimed }) => !claimed).length);
  }

  light(day: number): void {
    this.lamp.setAlpha(0.5 * (1 - day));
  }
}
