import type { FolkId } from '../../art/landmarks/folk.ts';
import type { Hours } from '../../city/cast.ts';
import type { TripId } from '../../life/outings/places.ts';
import type { StageAct } from './acts.ts';

export type LocalLook = 'naseem' | 'harpal' | 'thapar' | 'arun' | 'meera' | 'busker' | 'drummer' | 'dancer-red' | 'dancer-green' | 'dancer-blue' | 'painter' | 'potter';
export type Member = readonly [who: FolkId | LocalLook, x: number, y: number, act: StageAct];

/** People with something to do, at the hours when they do it. */
export interface Group {
  id: string;
  hours: readonly Hours[];
  /** Only on Sundays, or never on them. */
  on?: 'sunday' | 'weekdays';
  seasons?: readonly string[];
  /** They have a roof, or do not mind. */
  roof?: boolean;
  cast: readonly Member[];
  calls?: readonly string[];
}

const DAY: Hours = [9, 21.5];
const EVENING: Hours = [17, 22.5];

export const GROUPS: Readonly<Record<TripId, readonly Group[]>> = {
  chandni: [
    { id: 'naseem', roof: true, hours: [[9, 20]], cast: [['naseem', 208, 165, 'write']] },
    { id: 'client', roof: true, on: 'weekdays', hours: [[10, 13], [15, 17]], cast: [['porter', 232, 170, 'sit']], calls: ['Write: I am fine.', 'Not so fine. Fine.', 'Tell her it was the goat.'] },
    { id: 'breads', roof: true, hours: [[11, 23]], cast: [['clerk', 268, 168, 'queue'], ['student', 284, 176, 'eat'], ['sardar', 324, 170, 'eat'], ['salwar', 336, 177, 'eat']], calls: ['Two more! With radish!', 'Who is next? You are next.', 'No, uncle, no pizza.', 'Hot! Hot! Mind the hot!'] },
    { id: 'syrup', roof: true, hours: [[8, 22.5]], cast: [['sareeGreen', 364, 171, 'queue'], ['boy', 392, 174, 'eat'], ['uncleSweater', 402, 168, 'eat']], calls: ['One more. For the road.', 'Doctor said no. Two, please.'] },
    { id: 'cloth', roof: true, hours: [[10.5, 20.5]], cast: [['sareeRed', 488, 169, 'browse'], ['sareeCardigan', 506, 170, 'browse'], ['uncle', 528, 172, 'stand']], calls: ['Show me the other red.', 'That is not red. THIS is red.', 'Have we finished? No.'] },
    { id: 'spice', hours: [[8, 19]], on: 'weekdays', cast: [['porter', 742, 176, 'carry'], ['porter', 742, 184, 'carry'], ['clerk', 822, 172, 'sneeze'], ['salwarPink', 838, 176, 'sneeze']], calls: ['Side! Side! Side!', 'Achoo.', 'Bless you. Achoo.', 'Fifty kilos, make way!'] },
    { id: 'sunday-spice', hours: [[10, 18]], on: 'sunday', cast: [['student', 822, 172, 'sneeze'], ['visitorWoman', 838, 176, 'sneeze']], calls: ['Is it always like this?', 'Achoo.'] },
    { id: 'puller-rest', hours: [[7, 22]], cast: [['mason', 610, 180, 'sit'], ['uncle', 600, 190, 'stand']], calls: ['Red fort? Mosque? Life?', 'I know a short way. Nobody else does.'] },
    { id: 'grain', hours: [[6.5, 11], [16, 18.5]], cast: [['kurta', 956, 184, 'garden']] },
    { id: 'quilts', seasons: ['winter', 'smog'], hours: [[18, 23.8]], cast: [['mason', 900, 200, 'ground'], ['porter', 918, 202, 'ground'], ['uncle', 936, 200, 'ground']], calls: ['Move up, the smoke has moved.', 'In Lucknow it is colder.', 'In Lucknow everything is better.'] },
  ],
  indiagate: [
    { id: 'harpal', hours: [[10, 22.75]], cast: [['harpal', 752, 230, 'balloons']], calls: ['Hold it tight. It wants to see the world.', 'One balloon, one string, no refunds.'] },
    { id: 'photo-man', hours: [[10, 21.5]], cast: [['kurta', 432, 224, 'pose']], calls: ['Photo! Hold up the arch!', 'Smile. Less. Good.', 'You were blinking. Everybody blinks.'] },
    { id: 'ice', hours: [[11, 23]], cast: [['girl', 232, 230, 'eat'], ['patkaBoy', 246, 226, 'queue'], ['sareeRed', 262, 230, 'stand']], calls: ['Mama. MAMA. It is running away.', 'One each. ONE.'] },
    { id: 'corn', hours: [[15, 23]], cast: [['student', 640, 230, 'queue'], ['coder', 682, 231, 'eat']], calls: ['More lime.', 'Less lime.', 'What did you do to it?'] },
    { id: 'picnic', on: 'sunday', hours: [[11, 20]], cast: [['uncleSweater', 336, 262, 'ground'], ['sareeGreen', 352, 266, 'ground'], ['salwar', 368, 262, 'ground'], ['boy', 352, 252, 'chase'], ['girl', 352, 252, 'chase']], calls: ['Who has eaten the last one?', 'It was the wind.', 'Sit. SIT. We are relaxing.'] },
    { id: 'lawn-couple', hours: [EVENING], cast: [['coder', 556, 262, 'ground'], ['salwarPink', 568, 262, 'ground']] },
    { id: 'children', hours: [[15.5, 19.5]], cast: [['schoolboy', 640, 272, 'run'], ['girl', 640, 272, 'run'], ['patkaBoy', 640, 272, 'run']], calls: ['It is MINE!', 'Higher!', 'Do not let go! He let go.'] },
    { id: 'toys', hours: [[17.5, 23.5]], cast: [['mason', 826, 246, 'sell']], calls: ['It flies! It shines! It comes down!', 'Hundred! For you, hundred!', 'Not that one. That one is mine.'] },
    { id: 'swan-man', hours: [[10, 19]], cast: [['gardener', 944, 206, 'stand']], calls: ['Swan number four! Your time is up!', 'Pedal, sir, it does not swim by itself.'] },
    { id: 'morning', hours: [[5.5, 8.5]], cast: [['joggerWoman', 560, 256, 'stretch'], ['jogger', 584, 262, 'stretch'], ['uncle', 610, 256, 'laugh'], ['sardarElder', 626, 262, 'laugh']], calls: ['Ha. Ha. Ha.', 'With the stomach, not with the teeth.'] },
    { id: 'guard', hours: [[0, 24]], roof: true, cast: [['guard', 470, 206, 'patrol']] },
  ],
  cp: [
    { id: 'thapar', roof: true, hours: [[9.5, 20]], cast: [['thapar', 206, 182, 'sit']] },
    { id: 'readers', hours: [[10, 19.5]], cast: [['student', 236, 188, 'browse'], ['clerk', 262, 190, 'browse']], calls: ['Is it the one with the ghost?', 'They all have a ghost.', 'By weight? You sell Tolstoy by weight?'] },
    { id: 'milk', roof: true, hours: [[8.5, 22.5]], cast: [['coder', 312, 176, 'queue'], ['student', 344, 178, 'eat'], ['sareeCardigan', 356, 173, 'eat']], calls: ['Bottle back, please. BOTTLE.', 'I came here with my father.', 'Same taste. Same queue.'] },
    { id: 'busker', hours: [[11, 21.5]], cast: [['busker', 684, 188, 'strum'], ['salwarPink', 662, 210, 'applaud'], ['student', 716, 212, 'stand'], ['uncleSweater', 736, 208, 'stand']], calls: ['This one is old.', 'Older than me, younger than my shoes.', 'Louder at the back? There is no back.'] },
    { id: 'cinema', roof: true, hours: [[11.5, 23]], cast: [['clerk', 628, 173, 'queue'], ['salwar', 642, 176, 'talk'], ['sardar', 656, 176, 'talk']], calls: ['It is three hours.', 'With songs?', 'Without the songs it is forty minutes.'] },
    { id: 'market', hours: [[10.5, 20.5]], cast: [['mason', 852, 238, 'sell'], ['coder', 866, 230, 'browse']], calls: ['Original! Almost original!', 'Best price! Second best price!'] },
    { id: 'shine', on: 'weekdays', hours: [[9, 18]], cast: [['porter', 474, 208, 'ground'], ['clerk', 490, 210, 'stand']], calls: ['One shoe or both?'] },
    { id: 'office', on: 'weekdays', hours: [[12.5, 14.25]], cast: [['clerk', 402, 258, 'talk'], ['coder', 416, 258, 'talk'], ['student', 446, 262, 'eat']], calls: ['So I wrote: as I said in my last email.', 'You did not.', 'I did not.'] },
    { id: 'heritage', on: 'sunday', hours: [[7, 10]], cast: [['visitor', 540, 226, 'stand'], ['visitorWoman', 554, 230, 'stand'], ['sardarElder', 526, 230, 'pose'], ['joggerWoman', 568, 226, 'stand']], calls: ['On the left: a column.', 'On the right, by contrast: a column.'] },
  ],
  hauzkhas: [
    { id: 'arun', hours: [[7, 18.75]], cast: [['arun', 694, 224, 'paint']] },
    { id: 'painters', hours: [[9, 18]], cast: [['painter', 756, 230, 'paint'], ['student', 780, 232, 'stand']], calls: ['Is that a tree?', 'It is the feeling of a tree.', 'It needs a duck. Everything needs a duck.'] },
    { id: 'boatman', hours: [[9, 18]], cast: [['gardener', 408, 208, 'stand']], calls: ['One hour! It is always one hour!', 'Both oars, madam. Both.'] },
    { id: 'yams', hours: [[12, 21]], seasons: ['winter', 'smog', 'spring'], cast: [['salwarPink', 630, 230, 'queue'], ['coder', 646, 232, 'eat']] },
    { id: 'ruin', hours: [[10, 19]], cast: [['coder', 612, 192, 'talk'], ['salwarPink', 624, 192, 'talk']], calls: ['So who lived here?', 'Students. It was a college.', 'And who got the lake room?'] },
    { id: 'reader', roof: true, hours: [[8, 18]], cast: [['sareeCardigan', 250, 211, 'sit']] },
    { id: 'ducks', hours: [[7, 18]], cast: [['girl', 452, 208, 'applaud'], ['uncle', 438, 210, 'stand']], calls: ['He took the whole slice!', 'Leave some for the thin one.'] },
    { id: 'yoga', hours: [[5.75, 8]], cast: [['joggerWoman', 540, 250, 'stretch'], ['sareeCardigan', 564, 254, 'stretch'], ['jogger', 588, 250, 'stretch']], calls: ['And breathe out. Slowly. SLOWLY.'] },
    { id: 'band', on: 'sunday', hours: [[15, 18.5]], cast: [['student', 640, 196, 'platform'], ['coder', 656, 196, 'applaud'], ['salwar', 672, 196, 'sit']], calls: ['We only know the first half.', 'Then play it twice.'] },
  ],
  dillihaat: [
    { id: 'dancers', hours: [[12, 21]], roof: true, cast: [['dancer-red', 534, 238, 'dance'], ['dancer-green', 534, 238, 'dance'], ['dancer-blue', 534, 238, 'dance'], ['drummer', 534, 232, 'drum']] },
    { id: 'meera', roof: true, hours: [[11, 20.5]], cast: [['meera', 610, 190, 'applaud']] },
    { id: 'watchers', hours: [[12.5, 21]], cast: [['uncleSweater', 474, 264, 'stand'], ['sareeRed', 494, 270, 'stand'], ['girl', 508, 272, 'laugh'], ['student', 580, 270, 'pose']], calls: ['Papa, dance.', 'Papa does not dance.', 'Papa danced at the wedding.', 'We do not talk about the wedding.'] },
    { id: 'potter', roof: true, hours: [[10.5, 20.5]], cast: [['potter', 262, 194, 'knead']], calls: ['Slowly. It can feel you.', 'Everybody’s first one is an ashtray.'] },
    { id: 'shawls', roof: true, hours: [DAY], cast: [['sareeCardigan', 142, 173, 'browse'], ['hijab', 176, 180, 'sit']], calls: ['Feel. FEEL. That is a mountain.', 'My sister made this one. It took a winter.'] },
    { id: 'eaters', roof: true, hours: [[12, 15], [18, 21.5]], cast: [['clerk', 326, 176, 'queue'], ['student', 412, 178, 'eat'], ['sardar', 438, 180, 'eat'], ['salwar', 652, 178, 'eat'], ['uncle', 734, 176, 'queue'], ['hijab', 752, 180, 'eat']], calls: ['What is in it?', 'Do not ask. Eat.', 'I can feel my ears.'] },
    { id: 'puppets', hours: [[16, 20.5]], cast: [['schoolboy', 892, 226, 'ground'], ['girl', 908, 229, 'ground'], ['patkaBoy', 924, 226, 'ground'], ['sareeGreen', 946, 224, 'stand']], calls: ['Behind you! BEHIND YOU!', 'He always falls for it.'] },
    { id: 'toys', roof: true, hours: [DAY], cast: [['schoolgirl', 820, 173, 'browse'], ['sareeRed', 836, 176, 'stand']], calls: ['You have one.', 'But he is lonely.'] },
    { id: 'gate-man', roof: true, hours: [[10.5, 21.5]], cast: [['guard', 146, 236, 'stand']], calls: ['Thirty. For the whole country.'] },
  ],
};
