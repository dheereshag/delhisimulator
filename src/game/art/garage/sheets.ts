import { currentOwned, inCar, wheelsOf } from '../../life/garage.ts';
import { paintOf } from '../../life/garage/catalogue.ts';
import { SITTERS } from '../../life/garage/company.ts';
import { figureOf, type Figure } from '../../life/body.ts';
import { HAIR_COLORS, SKINS } from '../../life/look.ts';
import type { SimState } from '../../types.ts';
import { clothesOf, signature } from '../hero.ts';
import { mountedSheet, RIDE_POSES, RIDER_HEADINGS, shovedSheet, standingSheet, type Gear, type RidePose } from '../rider.ts';
import { headingFrame, type Turntable } from '../voxel.ts';
import { MOUNTS } from './bikes.ts';
import { CAR_HEADINGS, CAR_POSES, carSheet, type CarLook, type CarPose, type Sitter } from './cars.ts';

export type Use = 'parked' | 'riding' | 'pushing';

/** A car leans on its springs and nothing else. */
const IN_CAR: Partial<Record<RidePose, CarPose>> = { left: 'left', 'hard-left': 'left', right: 'right', 'hard-right': 'right', dive: 'dive', wheelie: 'squat' };

/** How many ways round the picture of what he uses now is drawn. */
export const headingsOf = (state: SimState): number => inCar(state) ? CAR_HEADINGS : RIDER_HEADINGS;

export function poseFrame(state: SimState, pose: RidePose, heading: number): number {
  const row = inCar(state) ? CAR_POSES.indexOf(IN_CAR[pose] ?? 'level') : RIDE_POSES.indexOf(pose);
  return row * headingsOf(state) + headingFrame(heading, headingsOf(state));
}

export function sitterOf(figure: Figure): Sitter {
  const { look } = figure;
  return { skin: SKINS[look.skin], hair: HAIR_COLORS[look.hairColor].color, shirt: clothesOf(figure).shirt };
}

function lookOf(state: SimState, use: Use): CarLook {
  const { id, paint } = wheelsOf(state);
  const { trial, company } = state.life.garage;
  const one = currentOwned(state);
  return {
    paint: paintOf(id, paint).color, brokenLamp: state.brokenLamp, brokenMirror: state.brokenMirror,
    scratched: !trial && one.scratches > 0, garland: !trial && one.from === 'new' && one.day === state.day,
    ...(use === 'riding' && { driver: sitterOf(figureOf(state)), passengers: company.map(id => SITTERS[id]) }),
  };
}

/** The picture of anything newer than the old scooter: a name for it, and how to draw it. */
export function boughtSheet(state: SimState, use: Use, gear: Gear): { key: string; draw: () => Turntable } {
  const { id, paint } = wheelsOf(state);
  const figure = figureOf(state);
  if (inCar(state)) {
    const look = lookOf(state, use);
    const key = `car-${id}-${Object.values(look).map(part => typeof part === 'object' ? JSON.stringify(part) : String(part)).join('-')}`;
    return { key, draw: () => carSheet(id, look) };
  }
  const mount = MOUNTS[id]!;
  const { color } = paintOf(id, paint);
  if (use === 'parked') return { key: `bike-${id}-${paint}`, draw: () => standingSheet(mount, color) };
  const who = `${id}-${paint}-${figure.outfit}-${signature(figure)}`;
  if (use === 'pushing') return { key: `shove-${who}`, draw: () => shovedSheet(mount, color, figure) };
  const worn = [gear.helmet, gear.fullFace, gear.raincoat].map(Number).join('');
  // The box, the horn and the lights were bolted on to the old one.
  return { key: `mount-${who}-${worn}`, draw: () => mountedSheet(mount, color, figure, { helmet: gear.helmet, fullFace: gear.fullFace, raincoat: gear.raincoat }) };
}
