import { terraceOf, unlock } from '../../life/rooftop.ts';
import type { World } from '../world.ts';
import { at, PLAN } from './spots.ts';

/** Where he comes out in the corridor, before the barred door. */
const FOOT = { x: 56, y: 222 } as const;
/** All of the floor before that door belongs to it, or the map's own locked door would answer first. */
const MAT = { left: 48, right: 64, top: 206, bottom: 226 } as const;
const STEP = 170;

const between = (value: number, from: number, to: number): number => Math.max(from, Math.min(to, value));

/** Three floors, one landlady. */
export class Stairs {
  private readonly world: World;
  /** Called in the dark, when he is on neither floor. */
  private readonly onClimb: () => void;
  private climbing = false;

  constructor(world: World, onClimb: () => void) {
    this.world = world;
    this.onClimb = onClimb;
    const { player } = world;
    world.addSpot({
      id: 'terrace-stairs', radius: 9, speaker: 'Sushma aunty', prompt: () => this.open ? 'Up to the terrace' : 'Stairs to the terrace',
      at: { get x() { return between(player.x, MAT.left, MAT.right); }, get y() { return between(player.y, MAT.top, MAT.bottom); } },
      use: () => this.open ? this.up() : this.ask(),
    });
  }

  private get open(): boolean {
    return terraceOf(this.world.state).open;
  }

  /** The door on the roof, once there is a roof. */
  addDoor(): void {
    this.world.addSpot({ id: 'terrace-door', prompt: 'Go down', radius: 18, at: at(PLAN.door.x, PLAN.door.y), use: () => this.climb(FOOT) });
  }

  private climb({ x, y }: { x: number; y: number }, then: () => void = () => {}): void {
    if (this.climbing) return;
    this.climbing = true;
    const { audio, scene: { cameras, time } } = this.world;
    audio.play('doorOpen');
    cameras.main.fadeOut(STEP, 12, 10, 8);
    time.delayedCall(STEP + 20, () => {
      this.climbing = false;
      this.onClimb();
      this.world.teleport(x, y);
      cameras.main.fadeIn(STEP, 12, 10, 8);
      then();
    });
  }

  private up(then?: () => void): void {
    this.climb(at(PLAN.door.x, PLAN.door.y + 5), then);
  }

  private ask(): void {
    const { world } = this;
    world.menu({
      title: '“Terrace is for family,” says Sushma aunty. “And for pickles. These three jars need sun and I have only two knees.”',
      options: [
        { id: 'carry', label: 'Carry the jars up', icon: 'jars' },
        { id: 'later', label: 'Say you are late for work', icon: 'no' },
      ],
    }, id => id === 'carry' ? this.firstTime() : world.speak('"Work, work. Mangoes also work. They do it quietly."', 3000), { cancel: null });
  }

  private firstTime(): void {
    const { world } = this;
    this.up(() => {
      world.apply(unlock);
      world.audio.cue('quest', { volume: 0.12 });
      world.toast('The terrace is yours', { text: 'Aunty left the key on the nail. Washing, water, stars, and a trunk full of paper.', tone: 'gold', icon: 'terrace' });
      world.speak('Three floors of stairs, and suddenly the city has a top.', 4600);
    });
  }
}
