import type Phaser from 'phaser';
import { DESK_FRAMES } from '../../art/officeLife.ts';
import { companies, companyFor, isTenant, type CompanyId } from '../../companies.ts';
import { birthdayOn } from '../../life/office/day.ts';
import { dayOff } from '../../life/office/leave.ts';
import { BOSSES, colleaguesAt } from '../../life/office/people.ts';
import type { Rect } from '../../map.ts';
import type { Point, Spot, World } from '../world.ts';
import { planOf, type Plan } from './plan.ts';
import { Staff } from './staff.ts';

export interface RoomTalk {
  boss(): void;
  colleague(id: string): void;
  printer(): void;
  table(): void;
  desk(): void;
  coffee(): void;
}

/** One company's room: the desks, the people at them, the boss, the table and the printer. */
export class Room {
  readonly plan: Plan;
  readonly company: CompanyId;
  boss: Staff | null = null;
  readonly people: Staff[] = [];
  readonly printer: Phaser.GameObjects.Image;
  private readonly world: World;
  private readonly talk: RoomTalk;
  private readonly things: Phaser.GameObjects.Image[] = [];
  private readonly walls: Phaser.Physics.Arcade.StaticBody[] = [];
  private readonly spots: Spot[] = [];
  private readonly cake: Phaser.GameObjects.Image;

  constructor(world: World, company: CompanyId, talk: RoomTalk) {
    this.world = world;
    this.company = company;
    this.talk = talk;
    this.plan = planOf(company);
    const { table, printer } = this.plan;
    this.printer = this.thing('office-printer', printer, [-14, -9, 28, 9]);
    this.cake = this.thing('office-cake', { x: table.x + 1, y: table.y - 12 }).setDepth(table.y + 1);
    this.spot('printer', printer, 'Printer', () => talk.printer(), 24);
    if (company !== 'base') this.furnish();
    this.refresh();
  }

  /** He works here. */
  get his(): boolean {
    return companyFor(this.world.state).id === this.company;
  }

  thing(key: string, { x, y }: Point, wall?: Rect, frame = 0): Phaser.GameObjects.Image {
    const image = this.world.scene.add.image(x, y, key, frame).setOrigin(0.5, 1).setDepth(y);
    this.things.push(image);
    this.world.shadow(image, true);
    if (wall) this.wall([x + wall[0], y + wall[1], wall[2], wall[3]]);
    return image;
  }

  wall(rect: Rect): void {
    this.walls.push(this.world.addWall(rect));
  }

  spot(id: string, at: Point, prompt: Spot['prompt'], use: () => void, radius = 26, speaker?: string): void {
    const shown = typeof prompt === 'function' ? prompt : () => prompt;
    this.spots.push(this.world.addSpot({ id: 'office-' + id, at, radius, speaker, use, prompt: () => this.his ? shown() : null }));
  }

  private furnish(): void {
    const { company, plan: { desks, boss, table } } = this;
    this.thing('meeting-table', table, [-20, -18, 40, 16]);
    this.spot('table', { x: table.x, y: table.y - 8 }, () => this.open ? 'Meeting table' : null, () => this.talk.table(), 38);
    colleaguesAt(company).forEach((one, i) => this.seat(one, desks[i], i));
    if (!boss) return;
    const { name, look } = BOSSES[company];
    this.thing('boss-desk', { x: boss.x, y: boss.y + 16 }, [-14, -10, 28, 8]);
    const staff = this.boss = new Staff(this.world, { id: 'boss-' + company, name, look }, boss);
    this.spot('boss', staff.at, () => staff.image.visible ? `Talk to ${name}` : null, () => this.talk.boss(), 32, name);
  }

  private seat(one: ReturnType<typeof colleaguesAt>[number], desk: Point, i: number): void {
    const bag = this.company === 'limitless';
    if (bag) this.thing('bean-bag', desk, [-11, -9, 22, 8], i);
    else this.thing('firm-desk', desk, [-14, -10, 28, 10], DESK_FRAMES.indexOf(this.company));
    const at = { x: desk.x, y: bag ? desk.y - 1 : desk.y + 8 };
    const staff = new Staff(this.world, one, at, !bag);
    if (!bag) this.thing('chair', { x: at.x, y: at.y + 5 });
    else staff.image.setDepth(desk.y + 1);
    this.people.push(staff);
    this.spot(one.id, staff.at, () => staff.image.visible ? `Talk to ${one.name}` : null, () => this.talk.colleague(one.id), 24, one.name);
  }

  get open(): boolean {
    const { day, minuteOfDay } = this.world.state;
    const { startMinute, endMinute } = isTenant(this.company) ? companyFor(this.world.state) : companies[this.company];
    return !dayOff(this.world.state, day) && minuteOfDay >= startMinute - 10 && minuteOfDay < endMinute + 15;
  }

  /** Who is in today, and whether there is cake. */
  refresh(): void {
    const { state } = this.world;
    const { open, his } = this;
    for (const staff of this.people) staff.image.setVisible(open && !(his && state.life.office.gone.includes(staff.id)));
    this.boss?.image.setVisible(open);
    this.cake.setVisible(open && his && birthdayOn(state) !== null);
  }

  find(id: string): Staff | undefined {
    return this.people.find((one) => one.id === id);
  }

  update(dt: number): void {
    const { player } = this.world;
    if (Math.hypot(player.x - this.plan.seat.x, player.y - this.plan.seat.y) > 420) return;
    for (const staff of this.people) staff.update(dt);
    if (!this.boss) return;
    this.boss.update(dt);
    if (Math.hypot(player.x - this.boss.at.x, player.y - this.boss.at.y) < 60) this.boss.lookAt(player);
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
    for (const wall of this.walls) this.world.removeWall(wall);
    for (const one of [...this.things, ...this.people, ...(this.boss ? [this.boss] : [])]) one.destroy();
  }
}
