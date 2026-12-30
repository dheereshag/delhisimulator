import { GATE, INNER_WALL, place, ROAD_END } from '../../art/gali/plan.ts';
import { DOORWAYS } from '../../map.ts';
import type { World } from '../world.ts';
import { wanted } from './wanted.ts';

/** Where the lane meets the main road, on the city's side. */
export const OPENING = { x: 136, half: 20, y: 316 } as const;
const [, GATE_TOP] = DOORWAYS.gate;
/** Where his own gate stops him, until he leans on it. */
const DOORSTEP = GATE_TOP - 2;
const INDOORS = { x: DOORWAYS.gate[0] + DOORWAYS.gate[2] / 2, y: GATE_TOP - 6 } as const;
const FADE = 130;
/** On wheels he comes out by the kerb, clear of the lamp post. */
const KERB = 16;
/** How straight at the opening he has to be riding. */
const STRAIGHT = 0.9;

/** Older saves could be made inside the gateway, which nobody can stand in any more. */
const stranded = (x: number, y: number): boolean => Math.abs(x - INDOORS.x) < 16 && y > GATE_TOP + 4 && y < GATE_TOP + 48;

type Way = 'out' | 'in' | 'leave' | 'enter';

/** The three places he passes on the way to work: his room, the lane and the road. */
export class Doors {
  private moving = false;

  constructor(private readonly world: World, private readonly arrive: (way: Way) => void) {
    // Leaning on the gate works as well, but nobody guesses that at eleven at night.
    world.addSpot({ id: 'gali:gate', radius: 20, at: place(GATE), prompt: 'Go in, room 11 and bed', use: () => this.pass('in') });
  }

  update(): void {
    const { world } = this;
    if (this.moving || !world.free) return;
    const { x, y } = world.player;
    if (stranded(x, y)) return world.teleport(INDOORS.x, INDOORS.y);
    const way = this.wayFrom(x, y);
    if (way) this.pass(way);
  }

  /** The body says which way he is really going, whatever his feet are doing. */
  private wayFrom(x: number, y: number): Way | null {
    const { player, state } = this.world;
    const { velocity } = player.body as Phaser.Physics.Arcade.Body;
    const wheels = state.riding || state.pushing;
    const want = wanted(this.world).y;
    if (state.zone === 'corridor' && y > DOORSTEP && Math.abs(x - INDOORS.x) < 12 && want > 0) return 'out';
    const gate = place(GATE);
    if (!wheels && Math.abs(x - gate.x) < 9 && y > gate.y - 20 && y < place({ x: 0, y: INNER_WALL }).y + 11 && want < 0) return 'in';
    const road = place(ROAD_END);
    if (Math.abs(x - road.x) < 30 && y > road.y + 6 && y < road.y + 40) return 'leave';
    if (Math.abs(x - OPENING.x) > OPENING.half || y > OPENING.y || y < OPENING.y - 40) return null;
    if (state.riding && Math.abs(Math.atan2(velocity.x, -velocity.y)) > STRAIGHT) return null;
    return velocity.y < 0 || want < 0 ? 'enter' : null;
  }

  pass(way: Way): void {
    if (this.moving) return;
    this.moving = true;
    const { scene } = this.world;
    scene.cameras.main.fadeOut(FADE, 12, 10, 8);
    this.world.audio.play(way === 'out' || way === 'in' ? 'doorOpen' : 'doorClose');
    scene.time.delayedCall(FADE + 20, () => {
      this.move(way);
      this.arrive(way);
      scene.cameras.main.fadeIn(FADE, 12, 10, 8);
      this.moving = false;
    });
  }

  private move(way: Way): void {
    const { world } = this;
    if (way === 'in') return world.teleport(INDOORS.x, INDOORS.y);
    const { riding, pushing } = world.state;
    const outside = { x: OPENING.x, y: OPENING.y + (riding || pushing ? KERB : 9) };
    const { x, y } = way === 'out' ? place(GATE) : way === 'enter' ? place({ x: ROAD_END.x, y: ROAD_END.y - 6 }) : outside;
    world.rideTo(x, y);
  }
}

