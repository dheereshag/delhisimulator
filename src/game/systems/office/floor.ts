import type Phaser from 'phaser';
import { FLOOR_IDS } from '../../art/officeLife.ts';
import { FLOOR, paintFloor } from '../../art/officeFloors.ts';
import { buildingOf, companyFor, floorOf, isTenant, jobOn, tenants, type BuildingId, type CompanyId, type TenantId } from '../../companies.ts';
import { dayOff } from '../../life/office/leave.ts';
import { patchOffice } from '../../life/office/state.ts';
import { stageAt, STAGES } from '../../places.ts';
import { advanceMinutes } from '../../simulation.ts';
import { registerSprite } from '../../textures.ts';
import type { World } from '../world.ts';
import { Errands } from './errands.ts';
import { hall, LIFT_UP, LIFTS, OUTSIDE } from './plan.ts';
import { Room, type RoomTalk } from './room.ts';
import { pass } from './script.ts';

const RIDE_MINUTES = 1;

/** The thing in the middle of the floor, and what he thinks of it. */
const PRIDE: Record<TenantId, { name: string; line: string }> = {
  kettle: { name: 'The first umbrella', line: 'The first umbrella they ever insured. It was never stolen, so nobody has read the policy.' },
  northgate: { name: 'The brass bull', line: 'You rub the nose for luck. The nose is gone. So it works, for somebody.' },
  limitless: { name: 'The rocket', line: 'Cardboard. The plaque says it is a way of thinking.' },
  papaya: { name: 'The papaya', line: 'It is fibreglass. There are tooth marks.' },
  atlas: { name: 'The globe', line: 'Delhi has a red pin in it. The pin is where Bhopal is.' },
  sunrise: { name: 'The windmill', line: 'It charges one phone. There is a list for whose.' },
  evening: { name: 'The moon', line: 'They leave it on all day too. Somewhere it is always their shift.' },
};
const BUILDING_IDS = Object.keys(LIFTS) as BuildingId[];

/** The lifts in the lobbies and the one floor above them that he has a badge for. */
export class Floors {
  room: Room | null = null;
  private backdrop: Phaser.GameObjects.Image | null = null;
  private errands: Errands | null = null;
  private readonly lifts = new Map<BuildingId, Phaser.GameObjects.Image>();
  private readonly world: World;
  private readonly talk: RoomTalk;

  constructor(world: World, talk: RoomTalk) {
    this.world = world;
    this.talk = talk;
    for (const id of BUILDING_IDS) this.addLift(id);
  }

  /** Standing on that floor right now. */
  get upstairs(): boolean {
    const { player, state } = this.world;
    return state.life.office.room === 'floor' && stageAt(player.x, player.y) === 'hall' && isTenant(companyFor(state).id);
  }

  private addLift(id: BuildingId): void {
    const at = LIFTS[id];
    this.lifts.set(id, this.world.scene.add.image(at.x, at.y, 'office-lift', 0).setOrigin(0.5, 1).setDepth(at.y - 40));
    this.world.addSpot({
      id: 'office-lift-' + id, at: { x: at.x, y: at.y + 6 }, radius: 20, use: () => this.ride(id),
      prompt: () => this.mayRide(id) ? `Lift · Floor ${floorOf(companyFor(this.world.state).id as TenantId)}, ${companyFor(this.world.state).name}` : 'Lift',
    });
  }

  private mayRide(id: BuildingId): boolean {
    const { state } = this.world;
    const { company } = jobOn(state);
    if (!company || !isTenant(company) || buildingOf(company) !== id || dayOff(state)) return false;
    const { startMinute, endMinute } = companyFor(state);
    return state.minuteOfDay >= startMinute - 60 && state.minuteOfDay < endMinute + 60;
  }

  private ride(id: BuildingId): void {
    if (!this.mayRide(id)) return this.world.speak(this.directory(id), 3400);
    this.doors(this.lifts.get(id)!, () => this.arrive());
  }

  private directory(id: BuildingId): string {
    const above = Object.values(tenants).filter(({ building }) => building === id).map(({ name, floor }) => `Floor ${floor}, ${name}`).join('. ');
    return `${above}. The buttons want a badge.`;
  }

  /** Doors slide, a minute goes by, somebody looks at the ceiling. */
  private doors(lift: Phaser.GameObjects.Image, then: () => void): void {
    this.world.occupy(true);
    this.world.audio.cue('bell', { volume: 0.05 });
    this.world.scene.time.addEvent({ delay: 140, repeat: 1, callback: () => { if (lift.active) lift.setFrame(Number(lift.frame.name) + 1); } });
    this.world.scene.time.delayedCall(420, () => pass(this.world, (state) => advanceMinutes(state, RIDE_MINUTES), () => {
      this.world.occupy(false);
      if (lift.active) lift.setFrame(0);
      then();
    }));
  }

  private arrive(): void {
    this.world.apply((state) => patchOffice(state, { room: 'floor' }));
    this.build();
    this.world.teleport(this.room!.plan.door.x, this.room!.plan.door.y);
  }

  /** Down again, or out for good. */
  leave(): void {
    const { state } = this.world;
    const at = LIFTS[buildingOf(companyFor(state).id as TenantId)];
    this.world.apply((now) => patchOffice(now, { room: null }));
    this.world.teleport(at.x, at.y + 12);
    this.clear();
  }

  private build(): void {
    this.clear();
    const id = companyFor(this.world.state).id as TenantId;
    const { scene } = this.world;
    const key = 'floor-' + id;
    registerSprite(scene, key, { w: FLOOR.w, h: FLOOR.h, draw: (p) => paintFloor(p, id) });
    const [x, y] = STAGES.hall.rect;
    this.backdrop = scene.add.image(x, y, key, 0).setOrigin(0).setDepth(1);
    this.room = new Room(this.world, id, this.talk);
    this.dress(this.room);
    this.errands = new Errands(this.world, this.room);
  }

  /** What every floor has, wherever the lift stops. */
  private dress(room: Room): void {
    const [x, y, w, h] = [...STAGES.hall.rect];
    const lift = room.thing('office-lift', LIFT_UP);
    room.wall([x, y, w, FLOOR.wall + 6]);
    room.wall([x, y, 9, h]);
    room.wall([x + w - 9, y, 9, h]);
    room.wall([x, y + h - 11, w, 11]);
    room.spot('lift', { x: LIFT_UP.x, y: LIFT_UP.y + 8 }, 'Lift · Down to the lobby', () => this.doors(lift, () => this.leave()), 20);
    const { seat } = room.plan;
    for (const x of [seat.x, seat.x - 90, seat.x + 90]) {
      room.thing('firm-desk', { x, y: seat.y - 8 }, [-14, -10, 28, 10], Object.keys(tenants).indexOf(room.company));
      room.thing('chair', { x, y: seat.y + 5 });
    }
    room.thing('name-plate', { x: seat.x, y: seat.y - 38 });
    room.thing('sofa', hall({ x: 104, y: 186 }), [-14, -9, 28, 9]);
    room.thing('coffee-table', hall({ x: 104, y: 212 }), [-10, -7, 20, 7]);
    room.thing('plant', hall({ x: 142, y: 186 }), [-4, -5, 8, 5]);
    room.spot('desk', seat, 'Your desk', () => this.talk.desk(), 24);
    room.thing('pantry', hall({ x: 384, y: 86 }), [-18, -8, 36, 8]);
    room.thing('water-cooler', hall({ x: 410, y: 86 }), [-4, -5, 8, 5]);
    this.pride(room);
    room.thing('plant', hall({ x: 24, y: 100 }), [-4, -5, 8, 5]);
    room.thing('plant', hall({ x: 656, y: 280 }), [-4, -5, 8, 5]);
    room.spot('coffee', hall({ x: 384, y: 92 }), 'Pantry', () => this.talk.coffee(), 24);
  }

  private pride(room: Room): void {
    const { name, line } = PRIDE[room.company as TenantId];
    const at = hall({ x: 510, y: 188 });
    room.thing('office-pride', at, [-16, -10, 32, 10], FLOOR_IDS.indexOf(room.company as TenantId));
    room.spot('pride', { x: at.x, y: at.y + 6 }, name, () => this.world.speak(line, 3600), 24);
  }

  private clear(): void {
    this.room?.destroy();
    this.backdrop?.destroy();
    this.errands?.destroy();
    this.room = this.backdrop = this.errands = null;
  }

  /** He fainted, was fetched, or the company is not his any more. */
  private forget(): void {
    const { player, state } = this.world;
    const stranded = state.life.office.room === 'floor' && stageAt(player.x, player.y) === 'hall';
    const last = this.room?.company ?? state.career.past[0];
    if (state.life.office.room === 'floor') this.world.apply((now) => patchOffice(now, { room: null }));
    this.clear();
    if (stranded) this.putOut(last);
  }

  /** The floor went away with the company, and he was standing on it. */
  private putOut(company?: CompanyId): void {
    const { x, y } = OUTSIDE[company ? buildingOf(company) : 'base'];
    this.world.teleport(x, y);
    this.world.speak('Two men are carrying the lift buttons out. I took the stairs.', 3600);
  }

  update(dt: number): void {
    if (!this.upstairs) {
      if (this.room || this.world.state.life.office.room === 'floor') this.forget();
      return;
    }
    // A saved game puts him on the floor before the floor is there.
    if (!this.room) this.build();
    this.room?.update(dt);
    this.errands?.update(dt);
  }

  destroy(): void {
    this.clear();
  }
}
