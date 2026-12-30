import type { FolkId } from '../../art/landmarks/folk.ts';
import { ACTS, type Act, type ActId } from '../../city/acts.ts';
import { gathered, pitOpen } from '../../life/treats/pit.ts';
import { Figure } from '../crowd/figure.ts';
import type { World } from '../world.ts';

type Part = readonly [who: FolkId, x: number, y: number, act: ActId];
/** Who is there anyway in the morning and in the evening. */
const REGULARS: readonly Part[] = [['wrestler', 1682, 1342, 'grapple'], ['wrestlerBlue', 1682, 1342, 'grapple'], ['sardarElder', 1736, 1336, 'stand']];
/** Eleven villages, or as many of them as fit round one ring. */
const VILLAGES: readonly Part[] = [
  ['kurta', 1642, 1304, 'sell'], ['uncle', 1658, 1298, 'talk'], ['sardar', 1674, 1296, 'sell'], ['gardener', 1690, 1296, 'sell'], ['boy', 1704, 1299, 'laugh'], ['uncleSweater', 1718, 1304, 'talk'],
  ['patkaBoy', 1630, 1322, 'laugh'], ['porter', 1624, 1342, 'sell'], ['visitor', 1632, 1384, 'back'], ['schoolboy', 1648, 1390, 'back'], ['sareeGreen', 1664, 1393, 'back'], ['clerk', 1700, 1393, 'back'],
];
const NEAR = 320;
const EARSHOT = 240;
/** Seconds between two rolls of the drum, and between two shouts. */
const [DRUM, SHOUT] = [2.4, 7];
const SHOUTS = ['HIS LEG!', 'UP! UP!', 'That is my cousin!', 'Down! He is down!', 'Referee! Clean your glasses!'];

/** The one day of the year when the wrestling pit is full. */
export class Villages {
  private readonly world: World;
  private readonly figures: Figure[] = [];
  private clock = 0;
  private drumIn = 0;
  private shoutIn = SHOUT;

  constructor(world: World) {
    this.world = world;
  }

  private get near(): boolean {
    const { state, player } = this.world;
    return gathered(state) && Math.hypot(player.x - 1682, player.y - 1342) < NEAR;
  }

  update(dt: number): void {
    this.clock += dt;
    if (!this.near) return this.leave();
    const parts = pitOpen(this.world.state) ? VILLAGES : [...REGULARS, ...VILLAGES];
    while (this.figures.length < REGULARS.length + VILLAGES.length) this.figures.push(new Figure(this.world.scene));
    this.figures.forEach((figure, i) => {
      if (!parts[i]) return figure.hide();
      const [who, x, y, act] = parts[i];
      const play: Act = ACTS[act];
      const { frame, dx = 0, dy = 0, lift = 0, carry = null } = play(this.clock, i);
      figure.show({ frame: `${who}:${frame}`, x: x + dx, y: y + dy, lift, carry });
    });
    this.sound(dt);
  }

  private sound(dt: number): void {
    const { world } = this;
    const near = 1 - Math.hypot(world.player.x - 1682, world.player.y - 1342) / EARSHOT;
    if (near <= 0 || !world.free) return;
    if ((this.drumIn -= dt) <= 0) {
      this.drumIn = DRUM;
      world.audio.cue('dhol', { volume: 0.1 * near });
    }
    if ((this.shoutIn -= dt) > 0) return;
    this.shoutIn = SHOUT;
    const [, x, y] = VILLAGES[Math.floor(this.clock) % 6];
    world.shout(SHOUTS[Math.floor(this.clock) % SHOUTS.length], { x, y: y - 24 }, 'Somebody from a village', 1900);
  }

  private leave(): void {
    for (const figure of this.figures) figure.hide();
  }
}
