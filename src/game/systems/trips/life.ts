import type { Point } from '../world.ts';
import type { Figure, Stance } from '../crowd/figure.ts';
import { LIFE_ATLAS } from '../crowd/figure.ts';
import type { Street } from '../crowd/street.ts';
import type { TripId } from '../../life/outings/places.ts';
import type { View } from './view.ts';

/** What everything alive on a stage can see. */
export interface Surroundings {
  street: Street;
  view: View;
  /** The corner of the picture on the map. */
  origin: Point;
  /** Small bubbles over people who are not talking to him. */
  chat(words: string, at: Point): void;
}
export interface Air extends Surroundings { place: TripId }

/** Anything that moves by itself on a stage. */
export interface Living {
  update(dt: number): void;
  /** Gives back whatever it borrowed. */
  leave(): void;
}

/** Puts a borrowed figure into other clothes and shows it at a place on the picture. */
export function show({ origin }: Surroundings, figure: Figure, atlas: string, { x, y, depth, ...rest }: Stance): void {
  const { body } = figure;
  if (body.texture.key !== atlas) body.setTexture(atlas, rest.frame).setOrigin(0.5, 1);
  figure.show({ ...rest, x: Math.round(origin.x + x), y: Math.round(origin.y + y), depth: depth ?? origin.y + y });
}

/** The wardrobe is shared, so figures go back in the clothes they came in. When the scene shuts down, they are gone already. */
export function giveBack({ street }: Surroundings, figures: Figure[]): void {
  if (figures.some(({ body }) => !body.scene)) return;
  for (const { body } of figures) if (body.texture.key !== LIFE_ATLAS) body.setTexture(LIFE_ATLAS, 'uncle:0');
  street.wardrobe.give(figures);
}
