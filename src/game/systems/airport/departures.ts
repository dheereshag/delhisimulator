import type Phaser from 'phaser';
import { paintDepartures } from '../../art/airport/hall.ts';
import { DOOR, GATE, HALL, OPEN_DESK, place, placeRect, ROOMS, type RoomId } from '../../art/airport/plan.ts';
import { formatClock } from '../../simulation.ts';
import { gateShuts, lastEntry } from '../../life/flights/hall.ts';
import { flightsOf, paidFor, past, type Step } from '../../life/flights/state.ts';
import { applyEffects } from '../../life/effects.ts';
import type { Rect } from '../../map.ts';
import { canvas } from '../../minigames/gym/picture.ts';
import { Clutter } from '../garage/props.ts';
import type { Point, World } from '../world.ts';
import { Border } from './border.ts';
import { DEPARTING, Travellers } from './crowd.ts';
import { DeskRoom } from './desk.ts';
import { GateRoom, gateNow } from './gate.ts';
import { Kerb } from './kerb.ts';
import { Night } from './night.ts';
import type { Stage } from './people.ts';
import { Shops } from './shops.ts';
import { TraysRoom } from './trays.ts';
import { Luggage } from './trolley.ts';

/** Which step opens the way out of which room. */
const DOORS: ReadonlyArray<{ room: RoomId; step: Step }> = [{ room: 'kerb', step: 'kerb' }, { room: 'desk', step: 'desk' }, { room: 'border', step: 'border' }, { room: 'trays', step: 'trays' }];

/** Where he stands when he comes back to a journey that he had left in the middle. */
export const STANDS: Partial<Record<Step, { x: number; y: number }>> = {
  kerb: { x: 118, y: 214 }, desk: { x: 244, y: 214 }, border: { x: 662, y: 226 }, trays: { x: 886, y: 214 }, gate: { x: 1040, y: 214 },
};

const TASKS: Partial<Record<Step, { title: string; detail: string; at: Point; icon: string }>> = {
  kerb: { title: 'Get into the airport', detail: 'Ticket and passport to the man at the door', at: { x: 196, y: 206 }, icon: 'fly-pass' },
  desk: { title: 'Hand in the suitcase', detail: 'Bag drop, the only counter that is open', at: { x: OPEN_DESK, y: 166 }, icon: 'fly-case' },
  border: { title: 'Passport control', detail: 'Pick a queue and stay close', at: { x: 782, y: 208 }, icon: 'papers-passport' },
  trays: { title: 'Security', detail: 'Everything into a tray', at: { x: 892, y: 184 }, icon: 'fly-scale' },
  gate: { title: 'Find the gate', detail: 'Down the hall, past the prices', at: { x: GATE.desk, y: GATE.y + 22 }, icon: 'fly-gate' },
};

export interface Ways { home: () => void; dash: () => void; board: (early: boolean) => void }

/** From the road to the door of the plane, one long hall in which every door opens only once. */
export class Departures implements Stage {
  private readonly clutter: Clutter;
  private readonly crowd: Travellers;
  private readonly rooms: Stage[];
  private readonly barriers = new Map<Step, Phaser.Physics.Arcade.StaticBody>();
  private readonly night: Night;
  private luggage: Luggage | null = null;
  private shown = '';

  constructor(private readonly world: World, ways: Ways) {
    this.clutter = new Clutter(world);
    const { x, y } = place({ x: 0, y: 0 });
    const gate = gateNow(world);
    this.clutter.image(world.scene.add.image(x, y, canvas(world.scene, 'airport-hall', paintDepartures(gate))).setOrigin(0).setDepth(1));
    this.walls();
    this.night = new Night(world, [0, 0, ROOMS.kerb.to, HALL.h]);
    this.crowd = new Travellers(world, DEPARTING);
    this.rooms = [
      new Kerb(world, () => this.load(true)), new DeskRoom(world, () => this.unload(), ways.home), new Border(world), new TraysRoom(world), new Shops(world),
      new GateRoom(world, () => this.crowd.groan(), ways.dash, ways.board),
    ];
    if (paidFor(world.state, 'bag') && !past(world.state, 'desk')) this.load(false);
    world.audio.bed('crowd', 0.03);
  }

  private walls(): void {
    const { to } = ROOMS.gate;
    const edges: Rect[] = [[0, 0, to, HALL.wall + 6], [-12, 0, 24, HALL.h], [to - 4, 0, 20, HALL.h], [0, HALL.foot, to, 20], [0, HALL.wall, 100, HALL.h]];
    const inner = DOORS.flatMap(({ room }): Rect[] => [[ROOMS[room].to - 3, HALL.wall, 6, DOOR.top - 12 - HALL.wall], [ROOMS[room].to - 3, DOOR.bottom + 2, 6, HALL.foot - DOOR.bottom]]);
    for (const rect of [...edges, ...inner]) this.clutter.wall(...placeRect(rect) as [number, number, number, number]);
    for (const { room, step } of DOORS) if (!past(this.world.state, step)) this.barriers.set(step, this.world.addWall(placeRect([ROOMS[room].to - 3, DOOR.top - 14, 6, DOOR.bottom - DOOR.top + 18])));
  }

  private load(wheels: boolean): void {
    this.luggage?.destroy();
    this.luggage = new Luggage(this.world, wheels, flightsOf(this.world.state).tag, () => this.world.apply(state => applyEffects(state, { fun: -1 })));
    if (wheels) this.world.audio.cue('clank', { volume: 0.08 });
  }

  private unload(): void {
    this.luggage?.destroy();
    this.luggage = null;
  }

  light(day: number): void {
    this.night.light(day);
  }

  update(dt: number): void {
    this.crowd.update(dt);
    this.luggage?.update(dt, this.crowd.walkers);
    for (const room of this.rooms) room.update(dt);
    this.unlock();
    this.guide();
  }

  private unlock(): void {
    for (const [step, body] of this.barriers) {
      if (!past(this.world.state, step)) continue;
      this.world.removeWall(body);
      this.barriers.delete(step);
      this.world.audio.play('doorOpen');
    }
  }

  /** What comes next, and how long it can wait. */
  private guide(): void {
    const { state } = this.world;
    const { step } = flightsOf(state);
    const task = TASKS[step];
    if (!task) return;
    const until = past(state, 'desk') ? gateShuts(state) : lastEntry(state);
    const left = until - state.minuteOfDay;
    const key = `${step}:${left}:${gateNow(this.world)}`;
    if (key === this.shown) return;
    this.shown = key;
    this.world.track('fly', {
      title: step === 'gate' ? `Gate ${gateNow(this.world)}` : task.title, detail: `${task.detail}. ${until === gateShuts(state) ? 'Gate' : 'Bags'} until ${formatClock(until)}`,
      progress: Math.max(0, Math.min(1, left / 90)), tone: left < 15 ? 'bad' : left < 35 ? 'gold' : 'info', icon: task.icon, order: 0, target: place(task.at),
    });
  }

  destroy(): void {
    this.unload();
    this.night.destroy();
    this.world.track('fly', null);
    this.world.audio.bed('crowd', 0);
    for (const body of this.barriers.values()) this.world.removeWall(body);
    this.barriers.clear();
    for (const room of this.rooms) room.destroy();
    this.crowd.destroy();
    this.clutter.clear();
  }
}
