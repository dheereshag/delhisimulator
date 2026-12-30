import type { CastId } from '../../art/gig/cast.ts';
import type { IconId } from '../../art/icons.ts';
import type { Point } from './roads.ts';

export interface Dish {
  label: string;
  /** For the narrow line on the street. */
  short: string;
  icon: IconId;
  /** 0 to 2.2: how much a pothole costs. A roll shrugs, a tiered cake does not. */
  fragile: number;
  /** What the weather does to it. */
  keep: 'hot' | 'cold' | 'any';
  /** Extra on the fare for handling something difficult. */
  care?: number;
  /** What Aman thinks when it takes a knock. */
  ouch: readonly string[];
}

export const DISHES = {
  jalebi: { label: 'Hot syrup spirals', short: 'Syrup spirals', icon: 'gig-jalebi', fragile: 0.6, keep: 'hot', ouch: ['The spirals have formed a union.', 'Syrup on the seat. That is a problem for ants, and later me.'] },
  samosa: { label: 'Samosas', short: 'Samosas', icon: 'samosa', fragile: 0.5, keep: 'hot', ouch: ['One samosa is now a snack mix.', 'Samosas are tough. Like my landlady. Mostly.'] },
  cake: { label: 'Three-tier cake', short: 'Tiered cake', icon: 'gig-cake', fragile: 2.1, keep: 'cold', care: 35, ouch: ['The top tier has moved in with the middle one.', 'It says Happy Birthd. The ay is on the lid.', 'Two and a half tiers.'] },
  chai: { label: 'Flask of chai', short: 'Chai', icon: 'tea', fragile: 0.8, keep: 'hot', ouch: ['That gurgle was not the engine.', 'The lid holds. The lid is a good lid.'] },
  momos: { label: 'Momo dumplings', short: 'Dumplings', icon: 'gig-momos', fragile: 0.7, keep: 'hot', ouch: ['The momos are hugging. Tightly.', 'Red chutney has left its cup. It has plans.'] },
  soup: { label: 'Hot and sour soup', short: 'Hot soup', icon: 'gig-soup', fragile: 1.7, keep: 'hot', care: 20, ouch: ['The soup is now also the bag.', 'I can hear it. Soup should not have a sound.', 'More sour than hot now.'] },
  golgappa: { label: 'Water puffs, 60 shells', short: 'Water puffs', icon: 'gig-golgappa', fragile: 1.9, keep: 'any', care: 30, ouch: ['That was a crunch. Fifty-nine.', 'Fifty-four. I am not counting. I am counting.', 'Crisps. I will say they ordered crisps.'] },
  chole: { label: 'Chickpeas and fried bread', short: 'Chickpeas', icon: 'gig-chole', fragile: 0.8, keep: 'hot', ouch: ['The fried bread has let out a long sigh.', 'The chickpeas have explored the lid.'] },
  rolls: { label: 'Paneer rolls', short: 'Paneer rolls', icon: 'gig-rolls', fragile: 0.4, keep: 'hot', ouch: ['A roll can roll. It is in the name.', 'Rolls don’t mind. Rolls are the scooters of food.'] },
  biryani: { label: 'A pot of biryani', short: 'Biryani', icon: 'gig-biryani', fragile: 0.6, keep: 'hot', ouch: ['The bottom layer is the top layer now.', 'The yoghurt has made friends with everyone.'] },
  kulfi: { label: 'Kulfi ice cream', short: 'Ice cream', icon: 'gig-kulfi', fragile: 0.8, keep: 'cold', ouch: ['Something in the bag has given up being solid.', 'The clay pots are fine. The ice cream has feelings.'] },
  goldfish: { label: 'A goldfish', short: 'Goldfish', icon: 'gig-goldfish', fragile: 1.8, keep: 'any', care: 40, ouch: ['The goldfish looked at me. We both know.', 'Sorry, sir. Sorry. Nearly there, sir.', 'He has forgotten it already. I haven’t.'] },
  eggs: { label: 'Three dozen eggs', short: 'Eggs', icon: 'gig-eggs', fragile: 2, keep: 'any', care: 25, ouch: ['I heard one. Maybe two.', 'Two dozen and some confidence.', 'If they ask, it’s a new recipe.'] },
  medicine: { label: 'Medicines', short: 'Medicines', icon: 'medicine', fragile: 0.2, keep: 'any', ouch: ['Strips, not bottles. Good.', 'This one I don’t joke about. Go.'] },
  sherwani: { label: 'A wedding coat', short: 'Wedding coat', icon: 'gig-sherwani', fragile: 1.2, keep: 'any', care: 25, ouch: ['A crease. Where there was no crease.', 'It’s a wedding. Nobody looks at the groom’s knees.'] },
  mobile: { label: 'A repaired phone', short: 'Phone', icon: 'screen', fragile: 1.1, keep: 'any', care: 15, ouch: ['Please be the cover and not the glass.', 'It buzzed. Alive, then.'] },
} as const satisfies Record<string, Dish>;

export type DishId = keyof typeof DISHES;

export interface Kitchen {
  name: string;
  /** Where the packet is handed over. */
  at: Point;
  /** Minutes of the day. Past 1440 means after midnight. */
  hours: readonly [open: number, close: number];
  dishes: readonly DishId[];
  /** Whoever brings it out. */
  face: CastId;
  staff: string;
  says: readonly string[];
  /** Only once this regular's story is over. */
  after?: string;
}

const h = (hour: number): number => hour * 60;

export const KITCHENS = {
  sweets: {
    name: 'Shree Sweets', at: { x: 722, y: 329 }, hours: [h(6), h(22)], dishes: ['jalebi', 'samosa', 'cake'], face: 'sonu', staff: 'Sonu',
    says: ['"Order for Zaldi! Hold it flat. No, flatter."', '"The owner says smile at the customer. I say reach on time."', '"I packed one extra. If anyone asks, it was already in the box."'],
  },
  tapri: {
    name: 'Raghu’s tea stall', at: { x: 806, y: 330 }, hours: [h(5), h(22)], dishes: ['chai'], face: 'raghu', staff: 'Raghu',
    says: ['"Flask is older than the app. Bring it back."', '"Two sugars, one opinion. Go."', '"Don’t shake it. It’s chai, not medicine. Well. Both."'],
  },
  store: {
    name: 'Gupta General Store', at: { x: 416, y: 329 }, hours: [h(7), h(22)], dishes: ['eggs', 'goldfish'], face: 'gupta', staff: 'Mr. Gupta',
    says: ['"I sell everything. Now I also sell your time."', '"No returns. Especially not the living ones."', '"Sign here. And here. This one is for my scrapbook."'],
  },
  mobile: {
    name: 'Raju Mobile', at: { x: 640, y: 329 }, hours: [h(9), h(21)], dishes: ['mobile'], face: 'raju', staff: 'Raju',
    says: ['"Screen changed, battery changed, cover free. Basically a new phone with old problems."', '"One percent. Ride like it’s one percent."'],
  },
  chemist: {
    name: 'Life Care Chemist', at: { x: 1250, y: 329 }, hours: [0, h(24)], dishes: ['medicine'], face: 'chemist', staff: 'Chemist',
    says: ['"Twice a day after food. That’s for them. You just drive."', '"She’s waiting for this. Go carefully, but go."'],
  },
  tailor: {
    name: 'Style Tailors', at: { x: 1520, y: 329 }, hours: [h(9), h(21)], dishes: ['sherwani'], face: 'tailor', staff: 'The tailor',
    says: ['"Forty-one buttons. If one is missing I’ll know which."', '"The groom has grown since Tuesday. Don’t mention it."'],
  },
  momo: {
    name: 'Momo King', at: { x: 1052, y: 1234 }, hours: [h(10), h(25)], dishes: ['momos', 'soup'], face: 'dolma', staff: 'Dolma',
    says: ['"Eight pieces, two chutneys. The red one is honest."', '"Soup goes at the bottom. Then you go slowly."', '"You again. Good. The last boy brought back the lid."'],
  },
  chole: {
    name: 'Sethi Chickpeas', at: { x: 1052, y: 1258 }, hours: [h(8), h(23)], dishes: ['chole'], face: 'sethi', staff: 'Mr. Sethi',
    says: ['"They must reach puffed. A flat one is just a sad naan."', '"Since 1984. The recipe, not this batch."'],
  },
  rolls: {
    name: 'Roll Model', at: { x: 1052, y: 1282 }, hours: [h(11), h(25)], dishes: ['rolls'], face: 'asif', staff: 'Asif',
    says: ['"Two paneer, extra onion, no regrets."', '"Tell them the name is a joke. Nobody gets it."'],
  },
  golgappa: {
    name: 'The Ninth Puff', at: { x: 1052, y: 1306 }, hours: [h(12), h(23)], dishes: ['golgappa'], face: 'chandan', staff: 'Chandan',
    says: ['"Sixty shells. They crack if you think loudly."', '"Water separate, courage included."'],
  },
  handi: {
    name: 'Biryani Express', at: { x: 1052, y: 1330 }, hours: [h(11), h(25)], dishes: ['biryani', 'kulfi'], face: 'zareena', staff: 'Zareena',
    says: ['"Don’t open the lid. The smell is half the bill."', '"If they add ketchup, bring it back."', '"Slow over the bumps. It’s layered."'],
  },
  lovely: {
    name: 'Lovely’s Cakes', at: { x: 300, y: 329 }, hours: [h(9), h(22)], dishes: ['cake'], face: 'lovely', staff: 'Lovely', after: 'lovely',
    says: ['"This one is mine. Not research. Mine. Go gently."', '"Three tiers. I charged what it’s worth. My hand shook."'],
  },
} as const satisfies Record<string, Kitchen>;

export type KitchenId = keyof typeof KITCHENS;

export interface Drop {
  name: string;
  at: Point;
  hours: readonly [open: number, close: number];
  /** Close enough to the shops to walk. */
  market?: boolean;
  /** Things that can go wrong here. */
  has?: readonly ('lift' | 'guard' | 'dog')[];
  /** Where else he might be standing when the address is only a description. */
  about?: readonly Point[];
}

const ALWAYS = [0, 1440] as const;

export const DROPS = {
  station: { name: 'Metro station', at: { x: 1050, y: 541 }, hours: [h(6), h(24)] },
  chai: { name: 'ChaiCart', at: { x: 912, y: 1050 }, hours: [h(8), h(20)], has: ['guard'] },
  metro: { name: 'MetroMetrics', at: { x: 1504, y: 1050 }, hours: [h(9), h(21)], has: ['guard', 'lift'] },
  sector: { name: 'Sector 9', at: { x: 912, y: 1640 }, hours: [h(8), h(20)], has: ['guard'] },
  bharat: { name: 'Bharat Dispatch', at: { x: 1504, y: 1640 }, hours: [h(10), h(22)], has: ['guard', 'lift'] },
  colony: { name: 'Yamuna Flats', at: { x: 895, y: 1744 }, hours: ALWAYS, has: ['lift', 'dog'] },
  garden: { name: 'Garden gate', at: { x: 1380, y: 1152 }, hours: [h(6), h(22)] },
  maidan: { name: 'Cricket ground', at: { x: 640, y: 1152 }, hours: [h(7), h(22)] },
  akhada: { name: 'Wrestling pit', at: { x: 1690, y: 1152 }, hours: [h(5), h(22)] },
  park: { name: 'Children’s park', at: { x: 1052, y: 762 }, hours: [h(6), h(23)] },
  bazaar: { name: 'Bazaar corner', at: { x: 1156, y: 762 }, hours: [h(7), h(22)], has: ['dog'] },
  hospital: { name: 'Hospital', at: { x: 1214, y: 329 }, hours: ALWAYS, market: true },
  skyline: { name: 'Skyline Tower', at: { x: 1866, y: 326 }, hours: ALWAYS, has: ['lift', 'guard'] },
  library: { name: 'Public library', at: { x: 540, y: 57 }, hours: [h(8), h(22)] },
  career: { name: 'Career Centre', at: { x: 1130, y: 57 }, hours: [h(9), h(18)] },
  pg: { name: 'Sunrise Hostel', at: { x: 318, y: 326 }, hours: ALWAYS, market: true, has: ['dog'] },
  flats: { name: 'Gulmohar Flats', at: { x: 1424, y: 326 }, hours: ALWAYS, market: true, has: ['dog'] },
  works: { name: 'Motor Works', at: { x: 912, y: 326 }, hours: [h(8), h(21)], market: true },
  milestone: { name: 'Truck stop', at: { x: 1150, y: 2114 }, hours: ALWAYS },
  tree: {
    name: 'Near the big tree', at: { x: 1586, y: 1882 }, hours: [h(8), h(23)],
    about: [{ x: 1474, y: 2024 }, { x: 1634, y: 1773 }, { x: 1672, y: 1874 }],
  },
} as const satisfies Record<string, Drop>;

export type DropId = keyof typeof DROPS;

/** Is it open at this minute of the day? Closing times past midnight wrap. */
export function openAt([open, close]: readonly [number, number], minute: number): boolean {
  return (minute >= open && minute < close) || minute + 1440 < close;
}
