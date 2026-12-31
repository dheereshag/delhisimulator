import type { SeasonId } from '../../calendar.ts';

/** What belongings change. Numbers are added up over everything he owns; 0 means no difference. */
export interface Perks {
  /** Shares added to the scooter's tyre grip, top speed, pull, and litres saved. */
  grip: number;
  speed: number;
  pull: number;
  mileage: number;
  /** Share taken off crash damage, and off what a parcel suffers from bumps. */
  armour: number;
  cushion: number;
  /** Shares added to sleep, study XP, and what a home meal restores. */
  sleep: number;
  study: number;
  meal: number;
  /** Degrees taken off the room in summer, and share of smog kept out of it. */
  cooling: number;
  air: number;
  /** Fun gained per night at home, just from how the room looks. */
  cosy: number;
}

/** Things that take each other's place: he may own many, and one of them is in use. */
export type SlotId = 'wall' | 'curtains' | 'sheet' | 'body' | 'sticker';

export const SECTIONS = {
  walls: 'Walls and windows',
  rest: 'Bed and floor',
  light: 'Light',
  kitchen: 'Kitchen',
  plug: 'Things with a plug',
  hands: 'For idle hands',
  scooter: 'Scooter parts',
  paint: 'Scooter paint',
} as const;
export type SectionId = keyof typeof SECTIONS;

export type Review = readonly [stars: number, who: string, words: string];

export interface Item {
  label: string;
  blurb: string;
  price: number;
  part: 'room' | 'scooter';
  section: SectionId;
  /** Days until it is at the door. 0 comes within the hour. */
  days: number;
  perks?: Partial<Perks>;
  /** What it does that is not a number in `perks`. */
  does?: string;
  slot?: SlotId;
  /** Price changes with the season, as a share. */
  seasons?: Partial<Record<SeasonId, number>>;
  reviews: readonly Review[];
}

const PAINT = { part: 'room', section: 'walls', price: 650, days: 1, slot: 'wall', perks: { cosy: 1 } } as const;
const BODY = { part: 'scooter', section: 'paint', price: 450, days: 0, slot: 'body', does: 'New colour, old scooter' } as const;
const STICKER = { part: 'scooter', section: 'paint', price: 120, days: 0, slot: 'sticker', does: 'Goes on the front and both sides' } as const;

/** Everything the Furniture app sells, cheapest things first within each section. */
export const ITEMS = {
  // --- Walls and windows ---
  photos: { label: 'String and ten pegs', blurb: 'For the places you are going to have been.', price: 60, part: 'room', section: 'walls', days: 0, does: 'Shows your postcards on the wall', perks: { cosy: 1 },
    reviews: [[5, 'Kavya', 'It is string. I have thought about it all week.'], [2, 'Colonel (retd)', 'Eleven pegs were expected.']] },
  almanac: { label: 'Wall calendar', blurb: 'Five seasons, eight festivals, one painting of a cow.', price: 80, part: 'room', section: 'walls', days: 0, does: 'Tells you the season and the next festival', perks: { cosy: 1 },
    reviews: [[4, 'Mr Tripathi', 'All the dates are correct. I have checked them.'], [3, 'S.', 'The cow looks at me in March.']] },
  cricketer: { label: 'Poster of the last-ball six', blurb: 'Everybody in Delhi was in the stadium that night. Ask them.', price: 90, part: 'room', section: 'walls', days: 0, perks: { cosy: 1 },
    reviews: [[5, 'Rohit', 'That is my shot. Same shot. Ask anybody.'], [4, 'Anonymous', 'My wife asks when he is moving out.']] },
  poster: { label: 'Film poster', blurb: 'The hero also lives in a rented room. In Switzerland.', price: 150, part: 'room', section: 'walls', days: 0, perks: { cosy: 1 },
    reviews: [[5, 'Imran', 'Seen it nine times. The poster is better.'], [1, 'Not a fan', 'Corners arrived bent. So did the plot.']] },
  mirror: { label: 'Small mirror', blurb: 'Honest, but hung a little high.', price: 180, part: 'room', section: 'walls', days: 0, does: 'Comb your hair once a day, for charm', perks: { cosy: 1 },
    reviews: [[4, 'Tanvi', 'Works. I had hoped it would not.'], [2, 'Vicky', 'Too small for my shoulders.']] },
  'curtains-indigo': { label: 'Indigo curtains', blurb: 'Block-printed by hand. One hand, you can tell.', price: 260, part: 'room', section: 'walls', days: 0, slot: 'curtains', perks: { cosy: 1 },
    reviews: [[5, 'Mrs Kulkarni', 'The wall behind them has never looked better.'], [3, 'P.', 'My shirts are indigo now also.']] },
  'curtains-mustard': { label: 'Mustard curtains', blurb: 'Every morning looks like a good idea.', price: 260, part: 'room', section: 'walls', days: 0, slot: 'curtains', perks: { cosy: 1 },
    reviews: [[4, 'Zoya', 'Room now has a personality. I have to live up to it.'], [4, 'Harbans', 'Hides stains, if the stain is mustard.']] },
  plant: { label: 'Money plant in a pickle jar', blurb: 'Needs water and somebody to believe in it.', price: 290, part: 'room', section: 'walls', days: 0, does: 'Water it, and in weeks it climbs round the window', perks: { cosy: 1, air: 0.08 },
    reviews: [[5, 'Somebody’s grandma', 'Mine is older than my son-in-law, and more use.'], [1, 'Bunty', 'No money yet.']] },
  'paint-sun': { ...PAINT, label: 'Wall paint, morning yellow', blurb: 'The tin says “Lemon Prosperity”. It is yellow.',
    reviews: [[5, 'Kanta', 'You can see it from the tap. We all voted, we like it.'], [4, 'Gopal', 'Two coats. One for the wall, one for me.']] },
  'paint-sky': { ...PAINT, label: 'Wall paint, evening blue', blurb: 'More sky than the window has.',
    reviews: [[5, 'Raghavan', 'I looked for Orion on it for an hour. My own fault.'], [3, 'S.', 'Damp came back on Tuesday. Blue damp now.']] },
  'paint-rose': { ...PAINT, label: 'Wall paint, old rose', blurb: 'The colour of a house in a song.',
    reviews: [[5, 'Sushma', 'I did not give permission. I would like the number of the shade.'], [4, 'Dev', 'She said yes in this room.']] },
  'paint-lime': { ...PAINT, label: 'Whitewash, honest white', blurb: 'Shows everything. That is the honest part.',
    reviews: [[4, 'Qadir', 'Now I can see what I was living with.'], [2, 'The lizard', 'Nowhere to hide.']] },

  // --- Bed and floor ---
  broom: { label: 'Grass broom', blurb: 'The city comes in under the door. This sends it back.', price: 60, part: 'room', section: 'rest', days: 0, does: 'Sweep the dust, and keep what you find in it',
    reviews: [[5, 'Kanta', 'Bend the knees, not the broom.'], [3, 'Mithun', 'Loses more grass than my cow found.']] },
  'sheet-elephants': { label: 'Bed sheet with elephants', blurb: 'Forty elephants. None of them snores.', price: 220, part: 'room', section: 'rest', days: 0, slot: 'sheet', perks: { cosy: 1 },
    reviews: [[5, 'Golu, 7', 'I counted. There are 39.'], [4, 'Golu’s father', 'We have ordered another one because of this.']] },
  'sheet-check': { label: 'Checked bed sheet', blurb: 'Red and white, like a tablecloth that made something of itself.', price: 220, part: 'room', section: 'rest', days: 0, slot: 'sheet', perks: { cosy: 1 },
    reviews: [[4, 'Joseph', 'Woke up feeling like lunch.'], [4, 'Dolma', 'Washes well. Dries never, but that is July.']] },
  rug: { label: 'Handloom rug', blurb: 'Covers the crack that looks like a map of Portugal.', price: 900, part: 'room', section: 'rest', days: 1, perks: { cosy: 2 },
    reviews: [[5, 'Zareena', 'My aunt wove it. She says stand on it, that is what it is for.'], [3, 'P.', 'Dog has moved in.']] },
  beanbag: { label: 'Bean bag', blurb: 'Easy to get into. Bring a rope for the other direction.', price: 950, part: 'room', section: 'rest', days: 1, does: 'Somewhere to sit and do nothing, properly', perks: { cosy: 1 },
    reviews: [[5, 'Vikram', 'I joined a stand-up call from it. Lying down.'], [2, 'Mr Khanna', 'Neighbours helped me out of it. We are friends now.']] },
  lino: { label: 'Floor sheet, wood pattern', blurb: 'Teak, up to a depth of two millimetres.', price: 1500, part: 'room', section: 'rest', days: 1, perks: { cosy: 2 },
    reviews: [[4, 'Faizan', 'My uncle is a carpenter. He knelt down and then he left.'], [5, 'S.', 'Slippers now make a rich sound.']] },
  mattress: { label: 'Foam mattress and a real bed', blurb: 'Your back sends its thanks, in writing.', price: 3500, part: 'room', section: 'rest', days: 1, perks: { sleep: 0.3 },
    reviews: [[5, 'Colonel (retd)', 'Overslept for the first time since 1971.'], [4, 'Meher', 'My old string cot has been demoted to the roof. It is happier.']] },
  wardrobe: { label: 'Steel wardrobe', blurb: 'The lock works. The key has been told nothing.', price: 5200, part: 'room', section: 'rest', days: 2, perks: { cosy: 2 },
    reviews: [[5, 'Mum', 'At last. No more shirts on a rope like a fish market.'], [4, 'Gupta', 'Four men carried it up. Three are speaking to me.']] },

  // --- Light ---
  shade: { label: 'Paper lampshade', blurb: 'The bulb is still a bulb. Now it is shy.', price: 90, part: 'room', section: 'light', days: 0, perks: { cosy: 1 },
    reviews: [[5, 'Ira', 'My whole flat went from “police station” to “novel”.'], [3, 'Moth', 'Improved.']] },
  lamp: { label: 'Desk lamp', blurb: 'A small sun for one page at a time.', price: 280, part: 'room', section: 'light', days: 0, perks: { study: 0.1 },
    reviews: [[4, 'Tanvi', 'Passed. The lamp takes some credit.'], [3, 'V.', 'Neck bends. Only one way, and then it stays bent.']] },
  fairylights: { label: 'Fairy lights', blurb: 'Hides the damp. Romantically.', price: 350, part: 'room', section: 'light', days: 0, does: 'Lights the wall after dark', perks: { cosy: 2 }, seasons: { smog: 0.7 },
    reviews: [[5, 'Sahil', 'Left over from the wedding. So am I, some days.'], [4, 'Priya', 'One went out. I respect it.']] },

  // --- Kitchen ---
  kettle: { label: 'Electric kettle', blurb: 'Tea in two minutes, and none of them is the gas man’s.', price: 550, part: 'room', section: 'kitchen', days: 1, does: 'Tea in 2 min without gas, every 3 hours',
    reviews: [[5, 'Raghu', 'A machine cannot make tea. It can make hot. Fine, it makes hot.'], [4, 'Coder', 'I have not left this chair since Thursday.']] },
  cooker: { label: 'Pressure cooker', blurb: 'Three whistles for lentils, four for your nerves.', price: 750, part: 'room', section: 'kitchen', days: 1, perks: { meal: 0.1 },
    reviews: [[5, 'Mum', 'Count the whistles. COUNT them.'], [3, 'The room below', 'We also count them.']] },
  stove: { label: 'Two-burner stove', blurb: 'Rice and lentils at the same time, like a restaurant.', price: 1900, part: 'room', section: 'kitchen', days: 1, perks: { meal: 0.15 },
    reviews: [[4, 'Asif', 'Second burner is for the second thing. That is the whole idea.'], [5, 'Savita', 'Breakfast and an argument, same time.']] },
  fridge: { label: 'Fridge', blurb: 'Yesterday’s lentils, today’s hope.', price: 11000, part: 'room', section: 'kitchen', days: 2, does: 'Cook lentils and rice, and it keeps a second plate. Cold water, once a day', perks: { meal: 0.2 }, seasons: { summer: 1.1, winter: 0.85, smog: 0.95 },
    reviews: [[5, 'Lovely', 'I open it just to stand there.'], [4, 'Mr Tripathi', 'The light goes off when it is shut. I have a method for checking.']] },

  // --- Things with a plug ---
  geyser: { label: 'Water heater', blurb: 'Hot water that belongs to you.', price: 4200, part: 'room', section: 'plug', days: 2, does: 'Showers feel good all year and last 2 hours longer', perks: { sleep: 0.1 }, seasons: { winter: 1.15, summer: 0.75, monsoon: 0.85 },
    reviews: [[5, 'Everybody on this floor', 'We would like to be friends.'], [2, 'Sushma', 'The meter is in YOUR name.']] },
  cooler: { label: 'Desert cooler', blurb: 'A small storm in a tin box.', price: 6500, part: 'room', section: 'plug', days: 2, perks: { cooling: 8, sleep: 0.1 }, seasons: { summer: 1.15, winter: 0.7, smog: 0.75 },
    reviews: [[5, 'Bhim', 'It is 44 outside and my moustache is moving.'], [3, 'Joseph', 'Smells of wet grass and Sunday. I will allow it.']] },
  tv: { label: 'Television', blurb: 'Seven channels, one of them on purpose.', price: 7500, part: 'room', section: 'plug', days: 2, does: 'Seven channels, new every day. One of them knows tomorrow’s weather', perks: { cosy: 2 },
    reviews: [[4, 'Uncle', 'Too many buttons. I have taped over eleven of them.'], [5, 'Somebody’s grandma', 'She did NOT slap him. It was a dream. I knew it.']] },
  inverter: { label: 'Inverter and battery', blurb: 'Laughs at power cuts.', price: 8500, part: 'room', section: 'plug', days: 2, does: 'Your light and fan stay on through power cuts', seasons: { summer: 1.1, winter: 0.85 },
    reviews: [[5, 'Mr Sharma', 'Seven neighbours came to watch the match. I counted eleven cups.'], [4, 'Raju', 'Water it like a plant. Do not talk to it like a plant.']] },

  // --- For idle hands ---
  bookshelf: { label: 'Bookshelf', blurb: 'Comes with someone else’s exam notes.', price: 1800, part: 'room', section: 'hands', days: 1, does: 'Twelve things to read, one a day', perks: { cosy: 1, study: 0.2 },
    reviews: [[5, 'Professor', 'The books hold it up, not the other way round.'], [4, 'Harish', 'Notes were for the wrong exam. Fascinating anyway.']] },
  guitar: { label: 'Second-hand guitar', blurb: 'Knows one song. So will you.', price: 2800, part: 'room', section: 'hands', days: 1, does: 'Four songs to learn. Practice shows, and carries through walls', perks: { cosy: 1 },
    reviews: [[5, 'The previous owner', 'I have a real job now. Be good to her.'], [1, 'His neighbour', 'Please keep it.']] },
  desk: { label: 'Study desk', blurb: 'With a drawer, for things you will deal with later.', price: 4000, part: 'room', section: 'hands', days: 2, perks: { study: 0.3 },
    reviews: [[4, 'Ritu', 'Assembled it in an evening. There is one screw left. It knows something.'], [5, 'Tripathi', 'A desk is a promise. Mine is oak-effect.']] },
  pc: { label: 'Assembled computer', blurb: 'For study. And for things that are not study.', price: 14000, part: 'room', section: 'hands', days: 3, does: 'Two small typing jobs a day, paid by the word', perks: { study: 0.3 },
    reviews: [[5, 'Vikram', 'Raju built it. It has lights inside for no reason. Ten out of ten.'], [3, 'Coder', 'Fan sounds like the 7:40 to Meerut.']] },

  // --- Scooter parts ---
  horn: { label: 'Musical horn', blurb: 'Seven notes, zero friends.', price: 250, part: 'scooter', section: 'scooter', days: 0, does: 'You will be heard',
    reviews: [[5, 'Mithun', 'The bull moved. He was moved.'], [1, 'Lane No. 9', 'We know where you live.']] },
  leds: { label: 'White headlamp', blurb: 'See the pothole before it sees you.', price: 900, part: 'scooter', section: 'scooter', days: 0, does: 'Lights more road at night',
    reviews: [[5, 'Night rider', 'Found two potholes and an uncle.'], [4, 'Uncle', 'Found me.']] },
  box: { label: 'Insulated delivery box', blurb: 'Keeps the soup in the soup.', price: 1200, part: 'scooter', section: 'scooter', days: 0, does: 'Carries one more order', perks: { cushion: 0.5 },
    reviews: [[5, 'Sonu', 'Momos arrive as momos.'], [4, 'Sahil', 'Slept in it once. Long story.']] },
  selfstart: { label: 'Self starter', blurb: 'Retire your right leg.', price: 1400, part: 'scooter', section: 'scooter', days: 0, does: 'No more kicking it awake',
    reviews: [[5, 'My knee', 'Thank you.'], [4, 'Harbans', 'In my day we ran beside it.']] },
  helmet: { label: 'Full-face helmet', blurb: 'Your mother chose the model.', price: 1600, part: 'scooter', section: 'scooter', days: 1, perks: { armour: 0.5 },
    reviews: [[5, 'Mum', 'Wear it. I will know.'], [4, 'Barber', 'I can always tell who wears one. Come and see me.']] },
  tyres: { label: 'New tyres', blurb: 'With actual grooves in them.', price: 1800, part: 'scooter', section: 'scooter', days: 0, perks: { grip: 0.35 }, seasons: { monsoon: 0.85 },
    reviews: [[5, 'S.', 'The road and I are on speaking terms.'], [4, 'Motor Works', 'The old ones were tubes with a memory.']] },
  carburettor: { label: 'Tuned carburettor', blurb: 'More kilometres, less smoke.', price: 2200, part: 'scooter', section: 'scooter', days: 0, perks: { mileage: 0.3 },
    reviews: [[4, 'Petrol pump man', 'I miss you.'], [5, 'Bhim', 'It purrs. It never purred for me.']] },
  engine: { label: 'Engine kit', blurb: 'They call it “the rocket” at Motor Works. Quietly.', price: 9000, part: 'scooter', section: 'scooter', days: 1, perks: { speed: 0.2, pull: 0.35 },
    reviews: [[5, 'Speed breaker', 'We have met.'], [4, 'Colonel (retd)', 'Fast. State your business.']] },

  // --- Scooter paint ---
  'body-red': { ...BODY, label: 'Post-box red', blurb: 'Letters may be put into it by mistake.', reviews: [[5, 'Bunty', 'Goes faster. This is science.'], [3, 'Postman', 'I tried.']] },
  'body-taxi': { ...BODY, label: 'Taxi yellow', blurb: 'People will wave. Wave back.', reviews: [[4, 'Gopal', 'Three strangers asked me the fare.'], [5, 'Meher', 'I can find it in fog.']] },
  'body-cream': { ...BODY, label: 'Coffee cream', blurb: 'An old film, in the scene before the song.', reviews: [[5, 'Pillai', 'My husband courted me on one. Also cream.'], [3, 'The road', 'Give me a week.']] },
  'body-midnight': { ...BODY, label: 'Midnight', blurb: 'Very elegant until you look for it at night.', reviews: [[4, 'Kabir', 'Parked it. Still looking.'], [5, 'Zoya', 'It has a mysterious past now.']] },
  'sticker-flames': { ...STICKER, label: 'Flame stickers', blurb: 'For a scooter with a top speed of a determined goat.', reviews: [[5, 'Golu, 7', 'FIRE.'], [4, 'Traffic police', 'Not illegal. I looked it up.']] },
  'sticker-eyes': { ...STICKER, label: 'A pair of eyes', blurb: 'Lorry drivers swear by them. Now it can look both ways.', reviews: [[4, 'Lorry driver', 'Welcome to the family.'], [5, 'S.', 'I say good morning to it.']] },
} as const satisfies Record<string, Item>;

export type ItemId = keyof typeof ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const isItem = (id: string): id is ItemId => Object.hasOwn(ITEMS, id);
/** The same table with every optional field in reach. */
export const itemOf = (id: ItemId): Item => ITEMS[id];

const share = (value: number): string => `${Math.round(value * 100)}%`;
/** What each perk means to somebody who is about to pay for it. */
const PLAIN: Record<keyof Perks, (value: number) => string> = {
  grip: value => `${share(value)} more grip`,
  speed: value => `${share(value)} faster`,
  pull: value => `${share(value)} quicker off the line`,
  mileage: value => `${share(value)} less petrol`,
  armour: value => `Crashes hurt ${share(value)} less`,
  cushion: value => `Bumps harm orders ${share(value)} less`,
  sleep: value => `${share(value)} more energy from sleep`,
  study: value => `${share(value)} more from studying at home`,
  meal: value => `Home meals heal ${share(value)} more`,
  cooling: value => `Room ${value}°C cooler`,
  air: value => `${share(value)} less smog in the room`,
  cosy: value => `+${value} fun every night at home`,
};

/** Honest, and in plain numbers. */
export function benefits(id: ItemId): string[] {
  const { does, perks = {} } = itemOf(id);
  const counted = Object.entries(perks).map(([perk, value]) => PLAIN[perk as keyof Perks](value));
  return does ? [does, ...counted] : counted;
}
