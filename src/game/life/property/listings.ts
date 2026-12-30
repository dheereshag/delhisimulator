import { HOMES, type MarketId } from './homes.ts';

/** Where he looks for each thing that can be wrong, and what it costs whoever finds out first. */
export const CHECKS = {
  wall: { label: 'Press the wall behind the calendar', fault: 'damp', work: { verb: 'hold', seconds: 1.4 }, fine: 'Dry. The calendar was only hiding the year.' },
  tap: { label: 'Open the tap and count', fault: 'water', work: { verb: 'catch', times: 2 }, fine: 'Hot and cold, and in that order. I washed my face in it to be sure.' },
  window: { label: 'Open the window and listen', fault: 'noise', work: { verb: 'hold', seconds: 1.8 }, fine: 'A pigeon, a pressure cooker, somebody’s homework. This is as quiet as it gets.' },
  floor: { label: 'Measure the room with your steps', fault: 'pillar', work: { verb: 'turns', count: 8 }, fine: 'Eleven steps, as it says on the paper. The paper is as surprised as I am.' },
  switches: { label: 'Switch everything on at once', fault: 'wiring', work: { verb: 'calls', count: 4 }, fine: 'Everything is on and nothing has gone off. Somebody did this properly.' },
  ceiling: { label: 'Tap the ceiling with the broom', fault: 'roof', work: { verb: 'catch', times: 2 }, fine: 'Solid. The people upstairs tapped back.' },
} as const;
export type CheckId = keyof typeof CHECKS;
/** Things he may try on one visit, before the next buyer is on the stairs. */
export const TRIES = 4;
export const CHECK_IDS = Object.keys(CHECKS) as CheckId[];
export type FaultId = (typeof CHECKS)[CheckId]['fault'];

interface Fault {
  name: string;
  /** What he sees when he looks properly. */
  found: string;
  /** Share of the price that it is worth in an argument. */
  worth: number;
  /** What he says about it across the table, and what comes back. */
  says: string; reply: string;
  /** What putting it right costs, or 0 when nobody can. */
  mend: number;
  /** When it shows itself to an owner who never looked. */
  trouble: string;
  work: string;
}

export const FAULTS: Record<FaultId, Fault> = {
  damp: {
    name: 'Damp', found: 'My thumb has gone in. The wall is a biscuit, and somebody has dipped it.', worth: 0.06, mend: 2500,
    says: 'The wall behind the calendar is wet.', reply: 'It is cool. In summer you will thank me.',
    trouble: 'The wall has a map on it. Yesterday it was an island. Today it has a coast.', work: 'Scrape, seal and paint the wall',
  },
  water: {
    name: 'No water pressure', found: 'I counted to nine before the first drop, and it was not a confident drop.', worth: 0.05, mend: 1800,
    says: 'A glass of water takes four minutes.', reply: 'You are always in such a hurry, you young people.',
    trouble: 'The shower has given up in the middle. I am clean down to the elbows.', work: 'Fit a small pump',
  },
  noise: {
    name: 'Noise', found: 'Below the window there is a wedding hall, a drill, and a rooster who works shifts.', worth: 0.04, mend: 1400,
    says: 'There is a wedding hall under the bedroom.', reply: 'You will never be lonely. And you will never have to buy music.',
    trouble: 'They played the same song until two. I know what the bride is called, and her uncle’s views.', work: 'Seal the window and hang thick curtains',
  },
  pillar: {
    name: 'A hidden pillar', found: 'Behind the curtain there is no window. There is a pillar, and it is holding up everything.', worth: 0.05, mend: 0,
    says: 'There is a pillar behind that curtain.', reply: 'A feature. In Rome people pay to see them.',
    trouble: '', work: '',
  },
  wiring: {
    name: 'Tired wiring', found: 'The bulb went blue, the switch went brown, and the agent went to the balcony.', worth: 0.05, mend: 3000,
    says: 'The switchboard smells of toast.', reply: 'It is only warm because it is happy.',
    trouble: 'A bang, a smell, and then a very quiet fridge.', work: 'Change the fuse box and the worst of the wire',
  },
  roof: {
    name: 'A leaking roof', found: 'A piece of the ceiling has come down to meet me. It was wet, and in no hurry.', worth: 0.06, mend: 3500,
    says: 'The ceiling is coming down in instalments.', reply: 'Fresh air. The last people never once had a headache.',
    trouble: 'It is raining, and most of it is outside.', work: 'Seal the roof before the next rain',
  },
};

interface Claim { says: string; truth: string }

export interface Listing {
  id: string;
  home: MarketId;
  title: string;
  /** Where it is exactly. */
  address: string;
  claims: readonly Claim[];
  faults: readonly FaultId[];
  /** What the agent stands in front of. It may be the one thing he is ashamed of for no reason. */
  hides: CheckId;
  /** What is behind him when it is harmless. */
  harmless?: string;
  /** Against the usual price. */
  factor: number;
  seller: { name: string; cast: 'widow' | 'dealer' | 'son' | 'colonel' | 'builder'; why: string };
  /** How far below the asking price the seller would go in the end, and how many silences he can stand. */
  gives: number; patience: number;
  /** A tower that will be ready soon, in the opinion of whoever is building it. */
  promise?: number;
}

export const LISTINGS: readonly Listing[] = [
  {
    id: 'kitchenette-a', home: 'kitchenette', title: 'Cosy, sunlit studio with separate gourmet kitchen', address: 'Blue Gate House, 1B', factor: 1,
    claims: [{ says: 'Park facing', truth: 'The park is a tree. It is a good tree.' }, { says: 'Ample storage', truth: 'There is a shelf. It holds one opinion at a time.' }],
    faults: ['damp'], hides: 'wall', seller: { name: 'Mrs. Lobo', cast: 'widow', why: 'My son wants me in Canada, near the snow. He says I will like the snow.' }, gives: 0.12, patience: 3,
  },
  {
    id: 'kitchenette-b', home: 'kitchenette', title: 'Compact luxury, minutes from everything', address: 'Blue Gate House, 3A', factor: 0.9,
    claims: [{ says: 'Minutes from everything', truth: 'Forty of them.' }, { says: 'Airy', truth: 'One window does not shut.' }],
    faults: ['noise', 'water'], hides: 'tap', seller: { name: 'Mr. Dang', cast: 'dealer', why: 'I own nine of these. I have never slept in one.' }, gives: 0.16, patience: 2,
  },
  {
    id: 'kitchenette-c', home: 'kitchenette', title: 'Heritage charm with a modern kitchen', address: 'Blue Gate House, 2C', factor: 1.06,
    claims: [{ says: 'Heritage charm', truth: 'It is old.' }, { says: 'Modern kitchen', truth: 'The tap turns left.' }],
    faults: [], hides: 'wall', harmless: 'Behind him, in crayon, there is a horse with six legs. “My nephew,” says Bittu, and looks at his shoes.',
    seller: { name: 'Sameer', cast: 'son', why: 'It was my grandfather’s. He measured me on that door until I was taller than he was.' }, gives: 0.06, patience: 4,
  },
  {
    id: 'flat-a', home: 'flat', title: 'Majestic, vastly spacious family residence', address: 'Yamuna Apartments, flat 302', factor: 1,
    claims: [{ says: 'Balcony with a view', truth: 'You can see the ring road, and from the ring road you can see me.' }, { says: 'Vastly spacious', truth: 'There is a pillar in it, so there is room for a pillar.' }],
    faults: ['pillar', 'water'], hides: 'floor', seller: { name: 'Colonel Mathur', cast: 'colonel', why: 'My knees are moving to the ground floor. I am going with them.' }, gives: 0.1, patience: 4,
  },
  {
    id: 'flat-b', home: 'flat', title: 'Silent, park-facing corner flat', address: 'Yamuna Apartments, flat 408', factor: 0.93,
    claims: [{ says: 'Silent', truth: 'Between songs, yes.' }, { says: 'Lift to your door', truth: 'It stops half a step below. You learn to climb out with dignity.' }],
    faults: ['noise', 'damp', 'wiring'], hides: 'window', seller: { name: 'Mr. Dang', cast: 'dealer', why: 'I am sentimental about it. I have not been inside since the monsoon.' }, gives: 0.2, patience: 2,
  },
  {
    id: 'flat-tower', home: 'flat', title: 'Phase 2: the sky is only the beginning', address: 'Yamuna Apartments, phase 2, flat 302', factor: 0.8,
    claims: [{ says: 'Keys in 14 days', truth: 'They have been saying this since the last government, and to the last government.' }, { says: 'Infinity pool', truth: 'There is a hole. After rain it is a pool.' }],
    faults: [], hides: 'floor', harmless: 'Behind him is the model of the building. In the model it is finished, and there are small people in it, laughing.',
    seller: { name: 'Mr. Talwar Junior, builder', cast: 'builder', why: 'I am not selling a flat. I am selling a morning, with a flat around it.' }, gives: 0.03, patience: 3, promise: 14,
  },
  {
    id: 'floor-a', home: 'floor', title: 'Independent luxury floor with private sky', address: 'Gulmohar House, top floor', factor: 1,
    claims: [{ says: 'Private sky', truth: 'Shared with every kite in West Delhi, and with four water tanks.' }, { says: 'No common walls', truth: 'True. The common part is the ceiling.' }],
    faults: ['roof'], hides: 'ceiling', seller: { name: 'Mrs. Lobo’s sister', cast: 'widow', why: 'Eleven people used to eat here. Now I set the table for one, and I still count the spoons.' }, gives: 0.09, patience: 4,
  },
  {
    id: 'floor-b', home: 'floor', title: 'Palatial floor in a prestigious block', address: 'Gulmohar House, second floor', factor: 0.9,
    claims: [{ says: 'Italian marble', truth: 'It has never left Rajasthan. It is still very good marble.' }, { says: 'Designer lighting', truth: 'The designer was in a hurry.' }],
    faults: ['wiring', 'damp', 'pillar'], hides: 'switches', seller: { name: 'Mr. Dang', cast: 'dealer', why: 'A family matter. Not my family.' }, gives: 0.18, patience: 2,
  },
  {
    id: 'plot1', home: 'villa', title: 'Plot 4, with the house its owner never moved into', address: 'Orchid Enclave, plot 4', factor: 0.92,
    claims: [{ says: 'Never lived in', truth: 'The plastic is still on the switches. It is a little sad, like a birthday nobody came to.' }],
    faults: ['damp', 'wiring'], hides: 'wall', seller: { name: 'Mr. Dang', cast: 'dealer', why: 'I am holding it for a friend. The friend is also holding something.' }, gives: 0.12, patience: 2,
  },
  {
    id: 'plot2', home: 'villa', title: 'Plot 8, a residence for the few', address: 'Orchid Enclave, plot 8', factor: 1,
    claims: [{ says: 'For the few', truth: 'I counted the chairs in the brochure. The few are eleven.' }],
    faults: [], hides: 'ceiling', harmless: 'He was only hiding a swallow’s nest. He has been feeding them. “Do not tell the owner,” he says.',
    seller: { name: 'Colonel Mathur’s brother', cast: 'colonel', why: 'I built it for a large family. Then we had one daughter, and she went to sea.' }, gives: 0.08, patience: 4,
  },
  {
    id: 'plot3', home: 'villa', title: 'Plot 10, timeless grandeur', address: 'Orchid Enclave, plot 10', factor: 1.08,
    claims: [{ says: 'Timeless', truth: 'All four clocks have stopped.' }],
    faults: ['water'], hides: 'tap', seller: { name: 'Sameer’s uncle', cast: 'son', why: 'My astrologer says I must face north. The house refuses.' }, gives: 0.14, patience: 3,
  },
];

export const listingOf = (id: string): Listing | undefined => LISTINGS.find(listing => listing.id === id);

const round = (amount: number, step: number): number => Math.round(amount / step) * step;
export const asking = ({ home, factor }: Listing): number => round(HOMES[home].price * factor, 1000);
export const rentOf = ({ home, factor, promise }: Listing): number => promise ? 0 : round(HOMES[home].rent * factor, 100);

/** The most that can come off, faults included. A seller who sells at a loss is a story, and stories are not true. */
export const lowest = (listing: Listing, found: readonly string[]): number =>
  round(asking(listing) * (1 - listing.gives - listing.faults.filter(id => found.includes(id)).reduce((sum, id) => sum + FAULTS[id].worth, 0)), 500);

export const checkFor = (fault: FaultId): CheckId => CHECK_IDS.find(id => CHECKS[id].fault === fault)!;

/** What a check brings to light in this one, or null when that part of it is sound. */
export const reveals = ({ faults }: Listing, check: CheckId): FaultId | null => faults.find(id => id === CHECKS[check].fault) ?? null;
