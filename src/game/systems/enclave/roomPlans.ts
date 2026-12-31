import { POSE } from '../../art/landmarks/folk.ts';
import type { FrontId } from '../../art/enclave/plan.ts';
import { didIt, during, isAuctionDay, isCharityDay, isOpenDay, type RoomId } from '../../life/enclave.ts';
import { rested, stage } from '../../life/enclave/stories.ts';
import type { SimState } from '../../types.ts';
import type { Facing } from './figure.ts';
import type { Who } from './stories/types.ts';

type Placed = readonly [thing: string, x: number, y: number, solid?: boolean];
interface Seated { who: Who; x: number; y: number; pose?: number; face?: Facing; when?: (state: SimState) => boolean }

export interface RoomPlan {
  name: string;
  /** Whose door on the avenue it is. Rooms without one are reached from another. */
  front?: FrontId;
  up?: RoomId;
  hours: readonly [from: number, to: number];
  /** Open outside those hours as well, now and then. */
  when?: (state: SimState) => boolean;
  /** Said to the door. */
  closed: string;
  /** Why this door does not open for him today. */
  bars?: (state: SimState) => string | null;
  things: readonly Placed[];
  people: readonly Seated[];
}

const { sit } = POSE;
const open = (state: SimState): boolean => isOpenDay(state.day) && during(state.minuteOfDay, 'open');
/** On its night, and for as long as anybody remembers it that evening. */
const garden = (state: SimState): boolean => open(state) && (stage(state, 'orchids') === 4 || (stage(state, 'orchids') === 5 && !rested(state, 'orchids')));
export const charityNow = (state: SimState): boolean => isCharityDay(state.day) && during(state.minuteOfDay, 'charity');
export const auctionNow = (state: SimState): boolean => isAuctionDay(state.day) && during(state.minuteOfDay, 'auction');

export const INSIDE: Record<RoomId, RoomPlan> = {
  valerian: {
    name: 'Valerian', front: 'valerian', hours: [600, 1260], closed: 'A card in the window says: later. It does not say what is later.',
    things: [
      ['counter-cloth', 200, 136], ['dummy-suit', 268, 124], ['dummy-evening', 296, 124], ['dummy-linen', 384, 124], ['dummy-tracksuit', 412, 124],
      ['podium', 340, 180, false], ['mirror', 470, 128], ['screen', 524, 134], ['sofa-plum', 500, 210], ['rail', 164, 204], ['topiary-cone', 536, 172],
    ],
    people: [{ who: 'ambika', x: 200, y: 118 }, { who: 'qadir', x: 372, y: 200, when: state => stage(state, 'label') === 5 }],
  },
  bakery: {
    name: 'Crumb and Daughter', front: 'bakery', hours: [480, 1200], closed: 'The bread has gone home.',
    things: [['counter-bread', 340, 140], ['cafe', 190, 200], ['cafe', 490, 200], ['topiary-ball', 144, 132], ['topiary-ball', 536, 132]],
    people: [{ who: 'nandini', x: 340, y: 120 }],
  },
  arcade: {
    name: 'Meridian Arcade', front: 'arcade', hours: [600, 1320], closed: 'Even the air conditioning has gone to bed.',
    things: [
      ['counter-shoes', 172, 140], ['counter-watch', 264, 140], ['counter-scent', 430, 140], ['bench', 340, 190], ['topiary-spiral', 300, 194], ['topiary-spiral', 380, 194],
      ['sofa-cream', 510, 206], ['blossom', 510, 150], ['topiary-ball', 144, 212],
    ],
    people: [{ who: 'shopgirl', x: 172, y: 120 }, { who: 'watchman', x: 264, y: 120 }],
  },
  gallery: {
    name: 'Gavel and Daughters', front: 'gallery', hours: [660, 1200], closed: 'Sales on Thursdays and Saturdays, from three. The door is only a lot number today.',
    things: [
      ['lectern', 340, 142], ['seats', 260, 190], ['seats', 420, 190], ['seats', 260, 222], ['seats', 420, 222], ['plinth-duck', 172, 140], ['plinth-vase', 508, 140], ['topiary-cone', 144, 212],
    ],
    people: [
      { who: 'gavel', x: 340, y: 128, when: ({ day }) => isAuctionDay(day) }, { who: 'nina', x: 460, y: 136 }, { who: 'pearls', x: 239, y: 184, face: 'up', when: auctionNow }, { who: 'rebello', x: 440, y: 216, face: 'up', when: auctionNow },
    ],
  },
  palmyra: {
    name: 'The Palmyra', front: 'palmyra', hours: [420, 1410], closed: 'The night porter shakes his head, very slowly, like a curtain.',
    things: [
      ['dining', 170, 150], ['dining', 246, 180], ['dining', 170, 214], ['counter-reception', 428, 128], ['lounger', 510, 160], ['lounger', 510, 200], ['screen', 444, 196], ['topiary-spiral', 296, 122], ['topiary-spiral', 384, 122],
    ],
    people: [{ who: 'percival', x: 240, y: 126 }, { who: 'ines', x: 516, y: 128 }],
  },
  rooftop: {
    name: 'The roof', up: 'palmyra', hours: [1020, 1410], closed: '', things: [['bar', 220, 160], ['stool', 176, 180], ['stool', 208, 180], ['stool', 240, 180], ['cafe', 400, 190], ['cafe', 490, 214], ['topiary-ball', 136, 212], ['topiary-ball', 544, 160]],
    people: [{ who: 'sol', x: 220, y: 138 }],
  },
  club: {
    name: 'The Verandah Club', front: 'club', hours: [540, 1320], closed: 'The club is closed for the members’ rest.',
    things: [
      ['counter-desk', 230, 140], ['armchair', 420, 164], ['armchair', 504, 164], ['armchair', 462, 208], ['topiary-dog', 330, 124], ['sofa-plum', 170, 206], ['topiary-ball', 540, 124],
    ],
    people: [
      { who: 'rebello', x: 230, y: 120 }, { who: 'gavel', x: 420, y: 165, pose: sit, when: charityNow }, { who: 'pearls', x: 504, y: 165, pose: sit, when: charityNow }, { who: 'sen', x: 330, y: 180, when: charityNow }, { who: 'rohan', x: 300, y: 212, when: charityNow },
      { who: 'shirin', x: 372, y: 206, when: state => charityNow(state) && stage(state, 'orchids') >= 5 }, { who: 'kanta', x: 462, y: 209, pose: sit, when: state => charityNow(state) && didIt(state, 'spoke') },
    ],
  },
  glasshouse: {
    name: 'The glasshouse', front: 'orchids', hours: [600, 1050], when: open, closed: 'The curtains are drawn. In the glasshouse, somebody is saying good night to somebody.',
    bars: state => stage(state, 'orchids') > 0 ? null : 'It is somebody’s house. She would have to ask you in.',
    things: [['benches-a', 186, 144], ['benches-b', 300, 144], ['benches-c', 448, 144], ['benches-b', 186, 200], ['benches-c', 494, 200], ['armchair', 520, 142]],
    people: [{ who: 'shirin', x: 374, y: 160 }, { who: 'kanta', x: 330, y: 176, when: garden }, { who: 'pinky', x: 420, y: 178, when: garden }],
  },
};
