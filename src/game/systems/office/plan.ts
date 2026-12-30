import type { BuildingId, CompanyId } from '../../companies.ts';
import { campuses, deskFor } from '../../district.ts';
import { STAGES } from '../../places.ts';
import type { Point } from '../world.ts';

/** Where everything stands in one company's room, on the map. */
export interface Plan {
  /** He sits here, seen from behind. */
  seat: Point;
  /** Bottom middle of each colleague's desk. */
  desks: readonly Point[];
  boss: Point | null;
  table: Point;
  printer: Point;
  /** Start of the chair race, which goes to the right and comes back. */
  race: Point;
  length: number;
  /** Where somebody from outside comes in. */
  door: Point;
}

const [LEFT, TOP] = STAGES.hall.rect;
export const hall = ({ x, y }: Point): Point => ({ x: LEFT + x, y: TOP + y });

const UPSTAIRS: Plan = {
  seat: hall({ x: 341, y: 224 }),
  desks: [{ x: 251, y: 144 }, { x: 341, y: 144 }, { x: 431, y: 144 }].map(hall),
  boss: hall({ x: 600, y: 156 }),
  table: hall({ x: 560, y: 262 }),
  printer: hall({ x: 480, y: 92 }),
  race: hall({ x: 180, y: 262 }),
  length: 190,
  door: hall({ x: 56, y: 90 }),
};

const SKYLINE: Plan = {
  seat: deskFor('base'), desks: [], boss: null, table: { x: 2110, y: 232 }, printer: { x: 1930, y: 190 }, race: { x: 1942, y: 246 }, length: 180, door: { x: 1896, y: 262 },
};

function campusPlan(id: BuildingId): Plan {
  const { x, y } = campuses.find((one) => one.id === id)!;
  const at = (dx: number, dy: number): Point => ({ x: x + dx, y: y + dy });
  return {
    seat: deskFor(id), desks: [at(196, 138), at(240, 138), at(284, 138)], boss: at(46, 124), table: at(114, 142), printer: at(136, 80),
    race: at(150, 118), length: 140, door: at(160, 132),
  };
}

const BUILDINGS: Record<BuildingId, Plan> = {
  base: SKYLINE, chai: campusPlan('chai'), metro: campusPlan('metro'), sector: campusPlan('sector'), bharat: campusPlan('bharat'),
};

export const planOf = (id: CompanyId): Plan => Object.hasOwn(BUILDINGS, id) ? BUILDINGS[id as BuildingId] : UPSTAIRS;

/** Bottom middle of the lift doors in each lobby, and upstairs. */
export const LIFTS: Record<BuildingId, Point> = Object.fromEntries([
  ['base', { x: 1884, y: 117 }], ...campuses.map(({ id, x, y }) => [id, { x: x + 270, y: y + 65 }]),
]);
export const LIFT_UP = hall({ x: 56, y: 76 });

/** On the pavement, in front of each building. */
export const OUTSIDE: Record<BuildingId, Point> = Object.fromEntries([
  ['base', { x: 1896, y: 334 }], ...campuses.map(({ id, x, y }) => [id, { x: x + 160, y: y + 186 }]),
]);
/** Just inside its door. An arrow to the pavement would stop short of that. */
export const throughTheDoor = (id: BuildingId): Point => ({ x: OUTSIDE[id].x, y: OUTSIDE[id].y - 64 });
export const CAREER_CENTRE: Point = { x: 1104, y: 72 };
