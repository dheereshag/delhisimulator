import type Phaser from 'phaser';
import { AIRPORT_ATLAS, airportSprites } from '../../art/airport.ts';
import { TRAVELLERS, type FlyerId } from '../../art/airport/folk.ts';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { Body, thing } from '../passport/people.ts';
import type { Point, World } from '../world.ts';

export type FlyerLook = FlyerId | `crowd${number}`;
export const traveller = (n: number): FlyerLook => `crowd${Math.abs(Math.floor(n)) % TRAVELLERS}`;

/** A room that is there as long as he is in it. */
export interface Stage {
  /** 1 at noon, 0 at night, for the parts of a building that have weather. */
  light?(day: number): void; update(dt: number): void; destroy(): void }

export const registerAirport = (world: World): void => registerAtlas(world.scene, AIRPORT_ATLAS, airportSprites());

export const prop = (world: World, name: string, at: Point, depth = at.y): Phaser.GameObjects.Image => thing(world, name, at, depth, AIRPORT_ATLAS);

/** Anybody in an airport. */
export class Flyer extends Body {
  constructor(world: World, look: FlyerLook, at: Point, depth: number | null = null) {
    super(world, look, at, depth, AIRPORT_ATLAS);
  }
}

/** Who says a line, for `perform`. */
export const says = (at: Point, name: string) => (text: string) => ({ text, by: { at, name } });
