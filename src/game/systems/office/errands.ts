import type { Look } from '../../art/people.ts';
import type { World } from '../world.ts';
import { hall } from './plan.ts';
import type { Room } from './room.ts';
import { Staff } from './staff.ts';

/** From another department. They never sit down, and nobody has asked what they do. */
const PEOPLE: readonly { id: string; name: string; look: Look }[] = [
  { id: 'errand-files', name: 'Somebody from accounts', look: { skin: '#c18a63', hair: '#2a2024', shirt: '#7c93b8', pants: '#3b3c4e' } },
  { id: 'errand-tea', name: 'Somebody from legal', look: { skin: '#a8714e', hair: '#211b1a', shirt: '#b96f5c', pants: '#2f3340', longHair: true } },
];
/** The walk along the wall that has no furniture in it: the lift, the pantry, the cooler, the printer. */
const AISLE = 108;
const STOPS = [84, 384, 410, 470] as const;
const [SHORT, LONG] = [3, 11];

/** People who cross the floor with a cup or a file while it is open. */
export class Errands {
  private readonly people: Staff[];
  private readonly rest: number[];
  private readonly room: Room;

  constructor(world: World, room: Room) {
    this.room = room;
    this.people = PEOPLE.map((one, i) => new Staff(world, one, hall({ x: STOPS[i * 2], y: AISLE + i * 7 })));
    this.rest = PEOPLE.map((_, i) => SHORT + i * 4);
  }

  update(dt: number): void {
    for (const [i, one] of this.people.entries()) {
      one.image.setVisible(this.room.open);
      one.update(dt);
      if ((this.rest[i] -= dt) <= 0) this.send(one, i);
    }
  }

  private send(one: Staff, i: number): void {
    const x = STOPS[Math.floor(Math.random() * STOPS.length)];
    const to = hall({ x, y: AISLE + i * 7 });
    this.rest[i] = SHORT + Math.random() * LONG + Math.abs(to.x - one.at.x) / 52;
    one.go([to], () => one.face(x > 100 ? 'up' : 'down'));
  }

  destroy(): void {
    for (const one of this.people) one.destroy();
  }
}
