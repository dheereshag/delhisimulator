import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { eat, type DishId, type Plate } from '../body.ts';
import { affords, applyEffects, type Effects } from '../effects.ts';
import type { HouseId } from '../gym.ts';
import { hasRead } from './membership.ts';

export interface Dish { id: string; name: string; price: number; minutes: number; hp: number; fun?: number; plate?: DishId | Plate; word: string }

const FOOD: Record<HouseId, readonly Dish[]> = {
  popular: [
    { id: 'eggs', name: 'Two boiled eggs', price: 20, minutes: 5, hp: 5, plate: 'eggs', word: 'Salt, black pepper, and a page of Tuesday’s newspaper.' },
    { id: 'tea', name: 'Tea', price: 10, minutes: 5, hp: 1, fun: 5, plate: 'tea', word: 'Hari counts the sugar. Ten.' },
  ],
  fittown: [
    { id: 'banana', name: 'Banana', price: 15, minutes: 3, hp: 3, plate: 'fruit', word: 'Tanvi nods from the other side of the room.' },
    { id: 'tub', name: 'A scoop from the big tub', price: 120, minutes: 5, hp: 1, plate: { rich: 1, protein: 0 }, word: 'It tastes of vanilla and envelopes.' },
  ],
  twentyfour: [
    { id: 'shake', name: 'Protein shake', price: 260, minutes: 5, hp: 9, plate: 'shake', word: 'Cold enough to count as exercise.' },
    { id: 'orange', name: 'An orange, squeezed', price: 140, minutes: 5, hp: 5, fun: 4, plate: 'fruit', word: 'They show you the orange first.' },
    { id: 'leaf', name: 'Water with a leaf in it', price: 90, minutes: 2, hp: 1, fun: 2, word: 'You drink round the leaf.' },
  ],
};

/** After Tanvi's kitchen experiment, the tub has a different name on the menu. */
export const foodAt = (state: SimState, house: HouseId): Dish[] =>
  FOOD[house].map(dish => dish.id === 'tub' && hasRead(state, 'flour') ? { ...dish, name: 'A scoop of flour, with a bull on it' } : dish);

const costOf = ({ price, hp, fun = 2 }: Dish): Effects => ({ cash: -price, hp, fun });
export const canEat = (state: SimState, dish: Dish): boolean => affords(state, costOf(dish));

export function eatAt(state: SimState, dish: Dish): SimState {
  if (!canEat(state, dish)) return state;
  const next = applyEffects(advanceMinutes(state, dish.minutes), costOf(dish));
  return dish.plate ? eat(next, dish.plate) : next;
}
