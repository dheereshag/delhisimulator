import { did, everDid } from '../../life/farm.ts';
import { roadStep } from '../../life/farm/road.ts';
import type { Land, Part } from './land.ts';
import { Book } from './road/book.ts';
import { Building } from './road/building.ts';
import { Count } from './road/count.ts';
import { Sweets } from './road/sweets.ts';
import { Votes } from './road/votes.ts';

/** One road, paid for three times, and the people who would like to see it once. */
export function roadCase(land: Land): Part {
  const { world } = land;
  for (const Chapter of [Count, Book, Votes, Building, Sweets]) new Chapter(land);
  return {
    refresh() {
      const { state } = world;
      if (roadStep(state) === 'tar' && !everDid(state, 'saw-tar')) {
        world.apply(next => did(next, 'saw-tar'));
        world.toast('There is tar on the village road', { text: 'It was not there yesterday. Munni will know, after school.' });
      }
    },
  };
}
