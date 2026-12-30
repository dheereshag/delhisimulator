import { festivalOn } from '../../calendar.ts';
import type { World } from '../world.ts';
import { SHELLS } from './sparks.ts';
import type { Show } from './show.ts';
import { underTheSky } from './stains.ts';

/** The hours in which the city is allowed to be loud, and the ones in which it mostly still is. */
const FROM = 18.8 * 60;
const [BUSY, UNTIL] = [20 * 60, 22 * 60];
const COLORS = [0xff3a40, 0xffb030, 0x3a90ff, 0x40e060, 0xb050ff, 0xff50b0];

/** Everybody else's fireworks: over the roofs, wherever he is, all evening long. */
export class FarRockets {
  private wait = 2;

  constructor(private readonly world: World, private readonly show: Show) {}

  update(dt: number): void {
    const { state, scene } = this.world;
    const minute = state.minuteOfDay;
    if (festivalOn(state.day)?.id !== 'diwali' || minute < FROM || minute > UNTIL + 25 || !underTheSky(this.world)) return;
    if ((this.wait -= dt) > 0) return;
    this.wait = (minute >= BUSY && minute < UNTIL ? 0.8 : 3) * (0.5 + Math.random() * 1.6);
    const { x, y, width, height } = scene.cameras.main.worldView;
    const at = { x: x + width * Math.random(), y: y + height * 0.2 * Math.random() };
    this.show.open(SHELLS[Math.floor(Math.random() * 4)], at, COLORS[Math.floor(Math.random() * COLORS.length)], { scale: 0.32 + Math.random() * 0.2 });
  }
}
