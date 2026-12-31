/** Eleven spoons, and what one would have to say about each to somebody who is not allowed to point. */
export const BOWLS = { round: 'round, like a coin', long: 'long and narrow', square: 'with corners', pierced: 'with holes in it', tiny: 'hardly there at all', forked: 'which is also a fork', deep: 'deep, like a small bucket' } as const;
export const METALS = { silver: 'silver', gold: 'golden', wood: 'wooden', pearl: 'mother of pearl' } as const;
export type Bowl = keyof typeof BOWLS;
export type Metal = keyof typeof METALS;
export interface Spoon { bowl: Bowl; metal: Metal }

/** From the outside in, which is the first thing everybody is told and no help whatsoever. */
export const SPOONS: readonly Spoon[] = [
  { bowl: 'round', metal: 'silver' }, { bowl: 'long', metal: 'silver' }, { bowl: 'round', metal: 'gold' }, { bowl: 'pierced', metal: 'silver' }, { bowl: 'square', metal: 'wood' }, { bowl: 'tiny', metal: 'pearl' },
  { bowl: 'forked', metal: 'gold' }, { bowl: 'deep', metal: 'silver' }, { bowl: 'long', metal: 'gold' }, { bowl: 'tiny', metal: 'gold' }, { bowl: 'deep', metal: 'wood' },
];

export interface Course { name: string; dish: Dish; spoon: number; say: string }
export type Dish = 'soup' | 'pea' | 'foam' | 'egg' | 'fish' | 'ice' | 'cube' | 'broth' | 'jelly' | 'cake';

export const COURSES: readonly Course[] = [
  { name: 'Soup, remembered', dish: 'soup', spoon: 0, say: 'The chef made a soup once, sir, and this is how he felt.' },
  { name: 'A pea', dish: 'pea', spoon: 9, say: 'The pea is from Provence. It came alone.' },
  { name: 'Foam of something', dish: 'foam', spoon: 3, say: 'Please hurry, sir. It is mostly time.' },
  { name: 'An egg that was an onion', dish: 'egg', spoon: 5, say: 'It looks like an egg. That was the difficult part.' },
  { name: 'Fish, twice', dish: 'fish', spoon: 6, say: 'Once by the cook, and once by the light.' },
  { name: 'Warm ice', dish: 'ice', spoon: 8, say: 'We do not know how either, sir.' },
  { name: 'One cube', dish: 'cube', spoon: 4, say: 'It is a stew. All of it.' },
  { name: 'Broth of forty hours', dish: 'broth', spoon: 7, say: 'It has worked longer than any of us today.' },
  { name: 'Jelly with a secret', dish: 'jelly', spoon: 2, say: 'The secret is a smaller jelly.' },
  { name: 'Cake, explained', dish: 'cake', spoon: 1, say: 'The explanation is underneath.' },
];
export const SERVED = 6;

/** Percival gives one hint for free and the other when it begins to hurt. Which one comes first changes with the day. */
export function hints({ spoon }: Course, flip: boolean): readonly [string, string] {
  const { bowl, metal } = SPOONS[spoon];
  const both = [`something ${BOWLS[bowl]}`, `the ${METALS[metal]} one of those`] as const;
  return flip ? [`something ${METALS[metal]}`, BOWLS[bowl].replace(/^with /, 'the one with ').replace(/^which /, 'the one which ').replace(/^(?!the one)/, 'the one that is ')] : both;
}
