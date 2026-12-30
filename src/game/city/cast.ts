import { STALLS } from './layout.ts';
import { SEATS } from './motion.ts';
import { awayOn } from '../life/treats/away.ts';
import type { ActId, Member } from './acts.ts';
import type { FolkId } from '../art/landmarks/folk.ts';

export type Hours = readonly [from: number, to: number];

/** A small scene that plays itself for as long as its hours last. */
export interface Scene {
  id: string;
  hours: readonly Hours[];
  /** Other hours on a Sunday. */
  sundays?: readonly Hours[];
  on?: 'sunday' | 'weekdays';
  /** They stay when it rains. */
  roof?: boolean;
  cast: readonly Member[];
  /** Called out now and then, in small letters over the first of them. */
  calls?: readonly string[];
}

function circle(who: readonly FolkId[], x: number, y: number, rx: number, ry: number, act: ActId): Member[] {
  return who.map((id, i) => {
    const angle = i / who.length * Math.PI * 2 + 0.3;
    return [id, Math.round(x + Math.cos(angle) * rx), Math.round(y + Math.sin(angle) * ry), act];
  });
}

function eaters(stall: keyof typeof STALLS, who: readonly FolkId[]): Member[] {
  const { x, y } = STALLS[stall];
  return who.map((id, i) => [id, x + (i - (who.length - 1) / 2) * 15, y + 3 + i % 2 * 6, i === 0 ? 'queue' : 'eat']);
}

const LUNCH: Hours = [12.5, 14.5];
const EVENING: Hours = [17, 23];
/** After school, or all day when there is none. */
const PLAY = { hours: [[15.5, 19.75]], sundays: [[8.5, 19.75]] } as const;

export const SCENES: readonly Scene[] = [
  // Baradari Bagh
  {
    id: 'laughing-club', hours: [[5.75, 7.75]], calls: ['Ha ha ha!', 'Ho ho ho!', 'HA.', 'Again. Louder.'],
    cast: circle(['uncleSweater', 'uncle', 'sardarElder', 'sareeCardigan', 'uncle', 'kurta', 'uncleSweater'], 1254, 1304, 27, 14, 'laugh'),
  },
  {
    id: 'yoga', hours: [[6, 8]],
    cast: [['joggerWoman', 1516, 1262, 'stretch'], ['sareeCardigan', 1540, 1268, 'stretch'], ['jogger', 1564, 1262, 'stretch'], ['salwar', 1528, 1284, 'stretch'], ['uncle', 1554, 1284, 'stretch']],
  },
  { id: 'bagh-paper', hours: [[7, 11], [16.5, 19]], cast: [['uncle', 1218, 1265, 'sit'], ['sardarElder', 1231, 1265, 'sit']] },
  { id: 'bagh-family', hours: [[17, 20]], cast: [['sareeRed', 1510, 1391, 'sit'], ['uncleSweater', 1523, 1391, 'sit'], ['girl', 1550, 1375, 'chase'], ['boy', 1550, 1375, 'chase']] },
  { id: 'bagh-gardener', hours: [[7, 11.5]], cast: [['gardener', 1390, 1398, 'garden']] },
  { id: 'bench-story', on: 'sunday', hours: [[17.5, 19.5]], cast: [['coder', 1219, 1347, 'sit'], ['salwarPink', 1232, 1347, 'sit']] },
  // Bajrang Akhada
  {
    id: 'wrestlers', hours: [[5.5, 9], [16.5, 19.5]], calls: ['Hup!', 'Grip! Not hug!', 'Leg! His leg!', 'Again!'],
    cast: [['wrestler', 1682, 1342, 'grapple'], ['wrestlerBlue', 1682, 1342, 'grapple'], ['sardarElder', 1736, 1336, 'stand'], ['wrestler', 1648, 1296, 'squat'], ['wrestlerBlue', 1664, 1290, 'squat']],
  },
  // Children's park
  { id: 'swings', ...PLAY, cast: SEATS.map((x, i): Member => [i ? 'boy' : 'girl', x, 747, 'swing']) },
  { id: 'seesaw', ...PLAY, cast: [['schoolgirl', 912, 786, 'seesaw'], ['boy', 948, 786, 'seesaw']] },
  { id: 'roundabout', ...PLAY, cast: [['patkaBoy', 1006, 791, 'ride'], ['girl', 1006, 791, 'ride'], ['boy', 1006, 791, 'ride']] },
  { id: 'slide', ...PLAY, calls: ['My turn!', 'I was first!', 'Watch me!'], cast: [['boy', 1004, 757, 'slide'], ['schoolgirl', 1004, 757, 'slide'], ['patkaBoy', 1004, 757, 'slide']] },
  { id: 'parents', ...PLAY, calls: ['Five more minutes.', 'Rohan, slowly.', 'We are leaving. Really.'], cast: [['sareeGreen', 976, 780, 'talk'], ['salwar', 990, 780, 'talk']] },
  // Khau Gali
  { id: 'chole', hours: [LUNCH, EVENING], cast: eaters('chole', ['clerk', 'student', 'sardar']), calls: ['Two plates, extra onion!', 'Fresh bread! Hot, hot!'] },
  { id: 'momo', hours: [[12, 23]], cast: eaters('momo', ['student', 'coder', 'salwarPink']), calls: ['Less chutney. LESS.', 'Steam or fried?', 'Dumplings finished! No, not finished!'] },
  { id: 'golgappa', hours: [[16, 22]], cast: eaters('golgappa', ['sareeRed', 'salwar', 'student']), calls: ['One more. Last one. One more.', 'More chilli!', 'And the free one?'] },
  { id: 'jalebi', hours: [[16.5, 23]], cast: eaters('jalebi', ['uncle', 'sareeGreen', 'schoolboy']), calls: ['Hot sweets! Straight from the pan!'] },
  { id: 'kulfi', hours: [[13, 23]], cast: eaters('kulfi', ['girl', 'boy']) },
  { id: 'paan', hours: [[18, 23.4]], cast: eaters('paan', ['kurta', 'uncleSweater']), calls: ['Government will fall by Friday.', 'Sweet or strong?'] },
  { id: 'stools', hours: [LUNCH, EVENING], cast: [['coder', 848, 1308, 'stool'], ['student', 884, 1308, 'stool'], ['clerk', 980, 1323, 'stool'], ['salwar', 1016, 1323, 'stool']] },
  // The maidan. The pitch belongs to whoever is playing.
  { id: 'spectators', hours: [[15.5, 18.75]], calls: ['In my time that was out.', 'Bat straight!', 'Mr Khanna is at home. Careful.'], cast: [['uncle', 762, 1320, 'sit'], ['sardarElder', 775, 1320, 'sit'], ['schoolboy', 540, 1394, 'sit'], ['patkaBoy', 562, 1398, 'sit']] },
  // Gurudwara
  { id: 'steps', hours: [[5, 21.5]], roof: true, cast: [['visitorWoman', 1336, 1862, 'ground'], ['sardarElder', 1350, 1863, 'ground']] },
  { id: 'langar', hours: [[12, 15], [19, 21]], roof: true, cast: [['visitor', 1404, 1868, 'eat'], ['sardar', 1418, 1870, 'queue'], ['visitorWoman', 1432, 1872, 'queue'], ['patkaBoy', 1444, 1874, 'queue']] },
  { id: 'shoe-seva', hours: [[6, 21]], roof: true, cast: [['sardar', 1248, 1872, 'garden']] },
  { id: 'sarovar', hours: [[6, 9], [17, 20]], cast: [['visitor', 1292, 1926, 'stand'], ['visitorWoman', 1292, 1942, 'stand']] },
  // Yamuna Apartments and its next phase
  { id: 'colony-aunties', hours: [[10, 12], [17.5, 21]], calls: ['Third floor has a new sofa.', 'Water came at five. Five.', 'Whose scooter is that?'], cast: [['sareeRed', 870, 1896, 'talk'], ['sareeCardigan', 884, 1896, 'talk'], ['sareeGreen', 877, 1888, 'stand']] },
  { id: 'colony-kids', hours: [[16, 19.5]], cast: [['girl', 932, 1912, 'chase'], ['schoolboy', 932, 1912, 'chase']] },
  { id: 'phase-two', on: 'weekdays', hours: [[9, 17.5]], cast: [['mason', 700, 1874, 'carry'], ['mason', 700, 1880, 'carry'], ['mason', 750, 1872, 'stand']], calls: ['Coming soon!', 'Hold this. No, higher.'] },
  // Banyan
  { id: 'cards', hours: [[10.5, 19.5]], roof: true, calls: ['Show.', 'You are looking at my cards.', 'Seventeen years. Same trick.'], cast: [['uncleSweater', 1474, 1843, 'platform'], ['kurta', 1490, 1845, 'platform'], ['sardarElder', 1508, 1845, 'platform'], ['uncle', 1524, 1843, 'platform']] },
  // Water
  { id: 'pump', hours: [[6, 9], [16.5, 18.5]], cast: [['salwar', 634, 1590, 'pump'], ['porter', 604, 1602, 'stand'], ['sareeGreen', 588, 1604, 'talk'], ['girl', 572, 1604, 'talk']] },
  { id: 'tanker', on: 'weekdays', hours: [[6.5, 9]], roof: true, calls: ['One family, two buckets!', 'I was here since six!'], cast: [['sareeRed', 772, 834, 'talk'], ['porter', 786, 834, 'talk'], ['kurta', 826, 834, 'queue'], ['sareeCardigan', 842, 834, 'queue']] },
  // Auto stand and nursery
  { id: 'autos', hours: [[8, 22]], calls: ['Meter? What meter?', 'Sector 18? Too near.', 'Sector 18? Too far.'], cast: [['porter', 1709, 1562, 'sit'], ['uncleSweater', 1723, 1562, 'sit'], ['kurta', 1660, 1612, 'stand']] },
  { id: 'nursery', hours: [[8, 18.5]], cast: [['gardener', 1650, 1008, 'garden'], ['sareeGreen', 1674, 1022, 'browse']], calls: ['Money plant. Works for some people.'] },
  // Bus shelters, benches and the metro
  { id: 'bus-north', hours: [[7, 11], [16, 22]], roof: true, cast: [['clerk', 988, 914, 'sit'], ['student', 1002, 914, 'sit'], ['sareeRed', 1028, 920, 'stand']], calls: ['Two came together. Before lunch.'] },
  { id: 'bus-south', hours: [[7, 10.5], [17, 21.5]], roof: true, cast: [['coder', 988, 1598, 'sit'], ['hijab', 1002, 1598, 'sit'], ['uncle', 1030, 1604, 'stand']] },
  { id: 'avenue-bench', hours: [[9, 12], [16, 19]], cast: [['sardarElder', 1194, 1027, 'sit'], ['uncle', 1207, 1027, 'sit']] },
  { id: 'tickets', hours: [[7, 11], [16, 22]], roof: true, calls: ['Token or card?', 'Stand on the left!'], cast: [['clerk', 862, 556, 'queue'], ['student', 874, 558, 'queue'], ['porter', 886, 560, 'queue']] },
  // Sundays only
  {
    id: 'bazaar-sellers', on: 'sunday', hours: [[9.5, 20.5]], roof: true, calls: ['200! 200! 200!', 'Looking is free!', 'For you, 180.', 'Wash once, wear twice!'],
    cast: [['kurta', 1174, 762, 'sell'], ['uncleSweater', 1322, 764, 'sell'], ['porter', 1202, 798, 'ground'], ['sardar', 1314, 796, 'ground']],
  },
  {
    id: 'bazaar-crowd', on: 'sunday', hours: [[10, 20]], cast: [
      ['sareeRed', 1190, 764, 'browse'], ['salwar', 1206, 766, 'browse'], ['boy', 1240, 764, 'browse'], ['girl', 1254, 766, 'browse'],
      ['salwarPink', 1290, 764, 'browse'], ['hijab', 1304, 766, 'browse'], ['sareeCardigan', 1342, 764, 'browse'], ['student', 1282, 800, 'browse'], ['coder', 1214, 802, 'eat'],
    ],
  },
  { id: 'balloons', hours: [[16.5, 21.5]], sundays: [[10, 21.5]], calls: ['Ten rupees! They float for free.'], cast: [['porter', 1286, 1164, 'balloons'], ['girl', 1306, 1168, 'talk']] },
  // Late, and early
  { id: 'watchman-khau', hours: [[22.5, 24], [0, 4.5]], roof: true, calls: ['Stay awake!', 'All is well. Mostly.'], cast: [['guard', 980, 1160, 'patrol']] },
  { id: 'watchman-colony', hours: [[22, 24], [0, 5]], roof: true, calls: ['Stay awake!', 'Who is it? Oh. You.'], cast: [['guard', 890, 1908, 'patrol']] },
  { id: 'watchman-market', hours: [[22, 24], [0, 5]], roof: true, calls: ['Stay awake!', 'All is well!'], cast: [['guard', 1250, 1048, 'patrol']] },
  { id: 'sweepers', hours: [[5, 8.5]], cast: [['sweeper', 1000, 1404, 'sweep']] },
  { id: 'sweeper-bagh', hours: [[5, 8]], cast: [['sweeper', 1400, 1374, 'sweep']] },
  { id: 'sweeper-road', hours: [[5, 8.5]], cast: [['sweeper', 760, 1152, 'sweep'], ['sweeper', 1520, 1152, 'sweep'], ['sweeper', 900, 1740, 'sweep']] },
];

const RAIN_STOPS = 0.12;

/** Whether a scene is playing on a day, at an hour, in this much rain. */
export function playing({ id, hours, sundays, on, roof }: Scene, day: number, hour: number, rain: number): boolean {
  const sunday = day % 7 === 0;
  if (on && (on === 'sunday') !== sunday) return false;
  // Nobody queues at a stall whose owner is not there today.
  if ((!roof && rain > RAIN_STOPS) || id === awayOn(day)) return false;
  return (sunday && sundays || hours).some(([from, to]) => hour >= from && hour < to);
}
