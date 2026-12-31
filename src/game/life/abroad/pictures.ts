import type { Subject } from '../outings/album.ts';
import type { Land } from './places.ts';

const DUSK = [16, 18.5] as const;
const DAWN = [5.5, 8] as const;
const LIT = [[18, 24], [0, 5]] as const;

/** What a person photographs over there, and what everybody at home will have to look at. */
export const PICTURES: readonly (Subject & { page: Land })[] = [
  { id: 'signs', name: 'The street of signs', page: 'tokyo', box: [404, 26, 144, 124], best: LIT, hint: 'From the middle of the crossing, after dark, in the rain if you have paid for it.' },
  { id: 'loopline', name: 'The loop line', page: 'tokyo', look: /^abroad-tokyo\/loopTrain/, best: [DUSK, [18, 23]], hint: 'On the bridge above the crossing. It comes when it says it comes.' },
  { id: 'redgate', name: 'A gate between two buildings', page: 'tokyo', box: [1108, 146, 64, 58], best: [DAWN, DUSK], hint: 'At the end of the side street, where the noise has to wait outside.' },
  { id: 'noodlelight', name: 'The noodle counter', page: 'tokyo', box: [838, 92, 96, 74], best: LIT, hint: 'Steam, red lanterns, three backs in a row.' },

  { id: 'bamboo', name: 'Bamboo', page: 'kyoto', box: [30, 24, 110, 136], best: [DAWN], hint: 'Early. By nine it is a photograph of other photographers.' },
  { id: 'bigtree', name: 'The old tree by the stream', page: 'kyoto', box: [508, 96, 76, 80], best: [DAWN, DUSK], hint: 'Pink, green, red or bare. It has never had a bad week.' },
  { id: 'oldstreet', name: 'Lanterns in the old street', page: 'kyoto', box: [176, 94, 114, 76], best: LIT, hint: 'When the shops close, and the street remembers what it was.' },
  { id: 'gravel', name: 'Gravel, raked', page: 'kyoto', box: [806, 172, 130, 74], best: [[7, 10], DUSK], hint: 'The garden, with low light in the lines.' },

  { id: 'steamer', name: 'The paddle steamer', page: 'alps', look: /^abroad-alps\/steamer/, best: [DAWN, DUSK], hint: 'On the lake, on time, with a flag.' },
  { id: 'cabin', name: 'The cable car', page: 'alps', look: /^abroad-alps\/cabin/, best: [[8, 11], DUSK], hint: 'Half way up. It looks as if somebody had forgotten a shoebox in the sky.' },
  { id: 'firs', name: 'Snow on a hut', page: 'alps', box: [776, 78, 92, 94], best: [[8, 10], DUSK], hint: 'At the top. The soup is inside.' },

  { id: 'steeltrees', name: 'Trees made of steel', page: 'singapore', box: [806, 84, 226, 126], best: LIT, hint: 'In the gardens, once somebody has switched them on.' },
  { id: 'otters', name: 'A family of otters', page: 'singapore', look: /^abroad-singapore\/otters/, best: [DAWN, DUSK], hint: 'They cross the harbour in a line, like people with a reservation.' },
  { id: 'bumboat', name: 'A bumboat', page: 'singapore', look: /^abroad-singapore\/bumboat/, best: [DUSK, [18, 22]], hint: 'With painted eyes at the front. It is looking at you too.' },

  { id: 'needle', name: 'The very tall one', page: 'dubai', box: [500, 4, 42, 134], far: true, best: [DUSK, [18, 22]], hint: 'From the creek, with something old in front of it.' },
  { id: 'abra', name: 'A one-coin boat', page: 'dubai', look: /^abroad-dubai\/abra/, best: [DAWN, DUSK], hint: 'On the creek, with twenty people on it who are going home.' },
  { id: 'camel', name: 'A camel, thinking', page: 'dubai', box: [976, 182, 52, 46], best: [DUSK], hint: 'At the desert edge. She knows her good side. Both of them.' },

  { id: 'redbus', name: 'The red bus', page: 'london', look: /^abroad-london\/doubleDecker/, best: [[7, 18], DUSK], hint: 'Wait for ten minutes. Then choose one of three.' },
  { id: 'glasstower', name: 'A tower like a splinter', page: 'london', box: [452, 30, 38, 110], far: true, best: [DAWN, DUSK], hint: 'Across the river, best when the river has it as well.' },
  { id: 'telephone', name: 'A telephone box', page: 'london', box: [104, 126, 28, 47], best: LIT, hint: 'By the station. Nobody has rung from it since the spring of 2011.' },
];
