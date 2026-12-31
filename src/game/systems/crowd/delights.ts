import type Phaser from 'phaser';
import { LOOKS, onShow, type Look } from '../../city/looks.ts';
import { NOTES, noteOn, wallMark, wallSeen } from '../../city/story.ts';
import { CITY_ATLAS } from '../landmarks/props.ts';
import type { Point } from '../world.ts';
import { LIFE_ATLAS } from './figure.ts';
import { notice, remember } from './notice.ts';
import type { Life, Street } from './street.ts';

const REACH = 24;
const WALL: Point = { x: 520, y: 1034 };
/** In the neem at the corner of the maidan. */
const STUCK: Point = { x: 497, y: 1276 };
const READ_FROM = 90;

/** Small things that were always there, for whoever slows down. */
export class Delights implements Life {
  private readonly street: Street;
  private readonly chalk: Phaser.GameObjects.Image;
  private readonly kite: Phaser.GameObjects.Image;

  constructor(street: Street) {
    this.street = street;
    const { scene } = street.world;
    this.chalk = scene.add.image(WALL.x - 5, WALL.y - 10, CITY_ATLAS, 'chalk:0').setOrigin(0.5, 1).setDepth(WALL.y + 0.1);
    this.kite = scene.add.image(STUCK.x, STUCK.y, LIFE_ATLAS, 'paper-kite:0').setAngle(28).setDepth(1322.5);
    for (const look of LOOKS) this.offer(look);
    street.world.addSpot({ id: 'look:wall', at: WALL, radius: REACH + 6, prompt: 'Read the wall', use: () => this.read() });
  }

  private offer(look: Look): void {
    const { world } = this.street;
    world.addSpot({
      id: `look:${look.id}`, at: look, radius: REACH, prompt: () => onShow(look, world.state) ? `Look at ${look.name}` : null,
      use: () => {
        world.speak(look.line, 5200);
        notice(world, look.id, look.name);
      },
    });
  }

  update(): void {
    const { world, now } = this.street;
    this.kite.setAngle(28 + Math.sin(now * 2.1) * 5 + Math.max(0, Math.sin(now * 0.7)) * Math.sin(now * 13) * 4);
    if (!this.street.inView(WALL)) return;
    // The story waits for him to come by once.
    if (!wallSeen(world.state) && world.free && this.street.toPlayer(WALL) < READ_FROM) remember(world, wallMark(world.state.day));
    this.chalk.setFrame(`chalk:${noteOn(world.state, world.state.day)}`);
  }

  private read(): void {
    const { world } = this.street;
    const note = noteOn(world.state, world.state.day);
    world.speak(NOTES[note].line, 5200);
    notice(world, 'wall', 'a wall with something to say');
    if (remember(world, `note:${note}`, 2)) world.float('Fun +2', 'good');
  }
}
