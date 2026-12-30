/**
 * Everything on wheels that can be his. Nothing here knows about the rest of the game, so that the rules, the art
 * and the riding can all read it.
 */
export type Fuel = 'petrol' | 'diesel' | 'electric' | 'hybrid';
export type ShopId = 'wheels' | 'electric' | 'used' | 'family' | 'marble';

export interface Paint { name: string; color: string }

/** What the government and the insurer add, in percent of the price before tax and in rupees. */
export interface Levies {
  /** The price of the machine itself. */
  base: number;
  gst: number;
  /** Percent of the price with GST. */
  road: number;
  plate: number;
  insurance: number;
  /** Green levy on cars. */
  green?: number;
  /** Collected at source on dear cars, in percent. */
  source?: number;
}

export interface VehicleModel {
  name: string;
  wheels: 2 | 4;
  fuel: Fuel;
  shop: ShopId | null;
  price: Levies;
  /** km/h, pixels a second squared, and a share of an ordinary tyre. */
  top: number;
  pull: number;
  grip: number;
  /** Litres, or units of electricity, for a hundred kilometres, and how many it holds. */
  per100: number;
  tank: number;
  comfort: number;
  status: number;
  seats: number;
  /** Share of its price a used one fetches on the day after it was new. */
  resale: number;
  /** Engine note: pitch against his old scooter, and how rough it is, 0 to 1. */
  pitch: number;
  rough: number;
  size: readonly [length: number, width: number];
  /** What a rider notices first, and what he notices in the second week. */
  character: string;
  flaw: string;
  paints: readonly Paint[];
}

const two = { wheels: 2, seats: 2 } as const;
const four = { wheels: 4, seats: 5 } as const;

const WHITE = { name: 'Honest white', color: '#e9e5da' };
const SILVER = { name: 'Sensible silver', color: '#a3a9ae' };
const BLACK = { name: 'Black, shows everything', color: '#2f3038' };
const RED = { name: 'Red', color: '#c03a34' };
const BLUE = { name: 'Evening blue', color: '#33588f' };

export const MODELS = {
  step: {
    ...two, name: 'Teal scooter, 2012', fuel: 'petrol', shop: null, price: { base: 6000, gst: 28, road: 4, plate: 150, insurance: 500 },
    top: 36, pull: 500, grip: 1, per100: 2.24, tank: 5, comfort: 1, status: 0, resale: 0.2, pitch: 1, rough: 0.5, size: [23, 9],
    character: 'Kick, apologise, kick.', flaw: 'Starts when it has made its point.', paints: [{ name: 'Teal', color: '#139a99' }],
  },

  // --- Two wheels and an engine ---
  milkman: {
    ...two, name: 'Milkman 100', fuel: 'petrol', shop: 'wheels', price: { base: 7800, gst: 18, road: 8, plate: 150, insurance: 700 },
    top: 42, pull: 560, grip: 1, per100: 1.54, tank: 6, comfort: 1, status: 1, resale: 1, pitch: 0.9, rough: 0.55, size: [27, 9],
    character: 'Sixty-five kilometres to a litre, and it will tell you.', flaw: 'Every other one on this road looks exactly like it.',
    paints: [{ name: 'Black with a red line', color: '#33343d' }, RED, BLUE],
  },
  button: {
    ...two, name: 'Button 110', fuel: 'petrol', shop: 'wheels', price: { base: 8000, gst: 18, road: 8, plate: 150, insurance: 700 },
    top: 40, pull: 560, grip: 1.05, per100: 2, tank: 5, comfort: 2, status: 1, resale: 0.95, pitch: 1.05, rough: 0.25, size: [23, 9],
    character: 'You press a button and it starts. He pressed it twice, for joy.', flaw: 'The whole family will want to borrow it.',
    paints: [{ name: 'Pistachio', color: '#8fb98a' }, WHITE, { name: 'Maroon', color: '#7d2f3a' }],
  },
  duffel: {
    ...two, name: 'Duffel 125', fuel: 'petrol', shop: 'wheels', price: { base: 9600, gst: 18, road: 8, plate: 150, insurance: 800 },
    top: 42, pull: 600, grip: 1.05, per100: 2.13, tank: 5.5, comfort: 2, status: 1, resale: 0.95, pitch: 0.95, rough: 0.25, size: [25, 10],
    character: 'Swallows a week of shopping and still shuts.', flaw: 'Nobody has ever found the bottom of the boot.',
    paints: [{ name: 'Mustard', color: '#d8a13a' }, SILVER, { name: 'Bottle green', color: '#2f6a4c' }],
  },
  mosquito: {
    ...two, name: 'Mosquito 160', fuel: 'petrol', shop: 'wheels', price: { base: 14600, gst: 18, road: 8, plate: 150, insurance: 1000 },
    top: 52, pull: 820, grip: 1.2, per100: 2.38, tank: 7, comfort: 1, status: 2, resale: 0.85, pitch: 1.35, rough: 0.6, size: [27, 10],
    character: 'Always sounds late for something.', flaw: 'The seat is a suggestion, and the back seat is a dare.',
    paints: [{ name: 'Matchstick orange', color: '#e0662c' }, BLACK, { name: 'Acid lime', color: '#a8c832' }],
  },
  colonel: {
    ...two, name: 'Colonel 349', fuel: 'petrol', shop: 'wheels', price: { base: 24500, gst: 18, road: 8, plate: 150, insurance: 1500 },
    top: 48, pull: 700, grip: 1.05, per100: 2.94, tank: 8, comfort: 3, status: 3, resale: 1, pitch: 0.5, rough: 1, size: [29, 11],
    character: 'Thumps. Rattles windows and uncles.', flaw: 'Weighs as much as the opinions of the people who own one.',
    paints: [{ name: 'Parade green', color: '#41573f' }, { name: 'Deep maroon', color: '#5f2730' }, BLACK],
  },
  foothill: {
    ...two, name: 'Foothill 411', fuel: 'petrol', shop: 'wheels', price: { base: 32500, gst: 40, road: 8, plate: 150, insurance: 1900 },
    top: 50, pull: 720, grip: 1.15, per100: 3.45, tank: 9, comfort: 3, status: 3, resale: 0.85, pitch: 0.62, rough: 0.8, size: [30, 12],
    character: 'Shrugs at potholes. Looks for them.', flaw: 'Built for mountains. Lives in Uttam Nagar.',
    paints: [{ name: 'Glacier', color: '#c9d2d4' }, { name: 'Riverbed', color: '#8d7a5c' }, { name: 'Pine', color: '#365a4a' }],
  },

  // --- Two wheels and a plug ---
  hush: {
    ...two, name: 'Hush 25', fuel: 'electric', shop: 'electric', price: { base: 7200, gst: 5, road: 0, plate: 0, insurance: 0 },
    top: 25, pull: 380, grip: 0.95, per100: 1.63, tank: 0.65, comfort: 1, status: 0, resale: 0.6, pitch: 2, rough: 0, size: [22, 8],
    character: 'No plate, no licence, no hurry.', flaw: 'Bicycles overtake it, and wave.',
    paints: [{ name: 'Mint', color: '#a9d8c4' }, { name: 'Bubblegum', color: '#e79ab4' }],
  },
  lunchbox: {
    ...two, name: 'Lunchbox', fuel: 'electric', shop: 'electric', price: { base: 13900, gst: 5, road: 0, plate: 100, insurance: 650 },
    top: 40, pull: 680, grip: 1.1, per100: 2.75, tank: 1.65, comfort: 2, status: 1, resale: 0.75, pitch: 1.7, rough: 0, size: [24, 9],
    character: 'The battery lifts out like a lunchbox. A lunchbox full of bricks.', flaw: 'Sixty kilometres, says the brochure. The brochure lives downhill.',
    paints: [{ name: 'Lunch tin steel', color: '#b8bfc2' }, { name: 'Tomato', color: '#cf4a36' }, { name: 'Lime pickle', color: '#93ad3a' }],
  },
  kettle: {
    ...two, name: 'Kettle S', fuel: 'electric', shop: 'electric', price: { base: 19000, gst: 5, road: 0, plate: 100, insurance: 900 },
    top: 48, pull: 860, grip: 1.2, per100: 3.38, tank: 3.4, comfort: 2, status: 2, resale: 0.75, pitch: 1.55, rough: 0, size: [25, 10],
    character: 'On before you are. Gone before the light has finished turning green.', flaw: 'Updates itself at breakfast.',
    paints: [{ name: 'Cloud', color: '#e6ebee' }, { name: 'Graphite', color: '#454b55' }, { name: 'Coral', color: '#ea7a5e' }],
  },
  monsoon: {
    ...two, name: 'Quiet Storm', fuel: 'electric', shop: 'electric', price: { base: 27500, gst: 5, road: 0, plate: 100, insurance: 1200 },
    top: 54, pull: 950, grip: 1.25, per100: 4, tank: 4.4, comfort: 1, status: 3, resale: 0.7, pitch: 1.4, rough: 0.05, size: [28, 10],
    character: 'Overtakes before you decide to.', flaw: 'Nobody hears you being magnificent.',
    paints: [{ name: 'Storm grey', color: '#5b6877' }, { name: 'Lightning', color: '#e8d23c' }],
  },

  // --- Four wheels ---
  sparrow18: {
    ...four, name: 'Sparrow, 2018', fuel: 'petrol', shop: 'used', price: { base: 88000, gst: 18, road: 4, plate: 400, insurance: 3600, green: 700 },
    top: 44, pull: 330, grip: 1.05, per100: 6.66, tank: 12, comfort: 2, status: 1, resale: 0.9, pitch: 0.7, rough: 0.6, size: [46, 19],
    character: 'One window obeys.', flaw: 'The other three have formed a union.',
    paints: [{ name: 'White, once', color: '#dcd6c6' }, { name: 'Faded red', color: '#b0574c' }, { name: 'Dusty blue', color: '#7c93a6' }],
  },
  sparrow: {
    ...four, name: 'Sparrow', fuel: 'petrol', shop: 'family', price: { base: 105000, gst: 18, road: 4, plate: 400, insurance: 5200, green: 700 },
    top: 48, pull: 380, grip: 1.1, per100: 5.26, tank: 12, comfort: 3, status: 2, resale: 1, pitch: 0.75, rough: 0.35, size: [46, 20],
    character: 'Eager, and light enough to be blown into the next lane.', flaw: 'The doors close with the sound of a biscuit tin.',
    paints: [WHITE, RED, { name: 'Sky', color: '#6f9fc0' }, SILVER],
  },
  banker: {
    ...four, name: 'Banker', fuel: 'petrol', shop: 'family', price: { base: 142000, gst: 18, road: 7, plate: 400, insurance: 7000, green: 700 },
    top: 48, pull: 400, grip: 1.15, per100: 5.88, tank: 13, comfort: 3, status: 2, resale: 0.95, pitch: 0.65, rough: 0.3, size: [52, 22],
    character: 'A boot, a tie, a future.', flaw: 'The boot was cut off at 3,995 millimetres, for tax.',
    paints: [SILVER, WHITE, { name: 'Boardroom brown', color: '#5a4438' }],
  },
  tiptoe: {
    ...four, name: 'Tiptoe', fuel: 'petrol', shop: 'family', price: { base: 186000, gst: 18, road: 7, plate: 400, insurance: 8800, green: 700 },
    top: 50, pull: 460, grip: 1.15, per100: 7.15, tank: 14, comfort: 3, status: 3, resale: 1, pitch: 0.6, rough: 0.4, size: [52, 23],
    character: 'A small car standing on tiptoe to look over the others.', flaw: 'The only mountain it has climbed is the kerb outside the bakery.',
    paints: [{ name: 'Brick', color: '#a8452f' }, WHITE, { name: 'Army surplus', color: '#6b7350' }],
  },
  hum: {
    ...four, name: 'Hum', fuel: 'electric', shop: 'family', price: { base: 215000, gst: 5, road: 0, plate: 100, insurance: 8600, green: 700 },
    top: 50, pull: 620, grip: 1.2, per100: 13, tank: 26, comfort: 4, status: 3, resale: 0.75, pitch: 1.1, rough: 0, size: [51, 22],
    character: 'So quiet that you hear every rattle it was born with.', flaw: 'Asks you to agree to new terms at red lights.',
    paints: [{ name: 'Teal pearl', color: '#4f9a9a' }, WHITE, { name: 'Mulberry', color: '#6b3a5c' }],
  },
  diplomat: {
    ...four, name: 'Diplomat', fuel: 'hybrid', shop: 'family', price: { base: 285000, gst: 40, road: 10, plate: 400, insurance: 15000, green: 1000, source: 1 },
    top: 50, pull: 480, grip: 1.15, per100: 4.55, tank: 14, comfort: 4, status: 3, resale: 0.95, pitch: 0.7, rough: 0.1, size: [58, 23],
    character: 'Two engines. They consult.', flaw: 'Forty percent tax all the same. The rule book counts engines, not intentions.',
    paints: [{ name: 'Pearl', color: '#eceae4' }, { name: 'Midnight', color: '#27324a' }, SILVER],
  },
  chairman: {
    ...four, seats: 7, name: 'Chairman', fuel: 'diesel', shop: 'family', price: { base: 320000, gst: 40, road: 12.5, plate: 400, insurance: 17500, green: 1000, source: 1 },
    top: 50, pull: 420, grip: 1.05, per100: 9.1, tank: 18, comfort: 4, status: 4, resale: 1, pitch: 0.42, rough: 0.8, size: [60, 24],
    character: 'Presides over traffic.', flaw: 'Fits nowhere, and has never noticed.',
    paints: [WHITE, BLACK, { name: 'Gunmetal', color: '#565d66' }],
  },
  envoy: {
    ...four, name: 'Envoy', fuel: 'petrol', shop: 'marble', price: { base: 440000, gst: 40, road: 10, plate: 600, insurance: 22000, green: 1000, source: 1 },
    top: 56, pull: 640, grip: 1.35, per100: 10, tank: 16, comfort: 5, status: 5, resale: 0.7, pitch: 0.55, rough: 0.12, size: [66, 24],
    character: 'Closes its doors for you, disapprovingly.', flaw: 'One tyre costs what the old scooter did.',
    paints: [{ name: 'Obsidian', color: '#1f2128' }, { name: 'Champagne', color: '#b9a78a' }, { name: 'Ocean', color: '#2b4a66' }],
  },
  salon: {
    ...four, name: 'Salon E', fuel: 'electric', shop: 'marble', price: { base: 520000, gst: 5, road: 10, plate: 600, insurance: 20000, green: 1000, source: 1 },
    top: 56, pull: 820, grip: 1.35, per100: 18, tank: 40, comfort: 5, status: 5, resale: 0.6, pitch: 0.95, rough: 0, size: [64, 25],
    character: 'A lounge that has decided to move.', flaw: 'The massage seat has views on your posture.',
    paints: [{ name: 'Moonstone', color: '#cfd3d6' }, { name: 'Forest', color: '#24443a' }],
  },
  comet: {
    ...four, seats: 2, name: 'Comet', fuel: 'petrol', shop: 'marble', price: { base: 1700000, gst: 40, road: 10, plate: 1200, insurance: 80000, green: 1000, source: 1 },
    top: 60, pull: 1050, grip: 1.5, per100: 21.7, tank: 18, comfort: 2, status: 5, resale: 0.8, pitch: 0.85, rough: 0.9, size: [60, 25],
    character: 'Averages fourteen kilometres an hour, magnificently.', flaw: 'Speed breakers are a legal matter between it and the city.',
    paints: [{ name: 'Signal red', color: '#d3202a' }, { name: 'Saffron', color: '#ee9a22' }, { name: 'Comet white', color: '#f2f3f5' }],
  },
} as const satisfies Record<string, VehicleModel>;

export type ModelId = keyof typeof MODELS;
export const MODEL_IDS = Object.keys(MODELS) as ModelId[];

export const LARGEST_TANK = Math.max(...Object.values(MODELS).map(({ tank }) => tank));

export const modelOf = (id: ModelId): VehicleModel => MODELS[id];
export const paintOf = (id: ModelId, paint: number): Paint => modelOf(id).paints[paint] ?? modelOf(id).paints[0];
export const isElectric = (id: ModelId): boolean => modelOf(id).fuel === 'electric';

/** A city map is smaller than a city: this many pixels wear out tyres like a hundred kilometres. */
export const PX_PER_100KM = 20000;

const FUEL_PRICE: Record<Fuel, number> = { petrol: 95, hybrid: 95, diesel: 88, electric: 8 };
export const energyPrice = (id: ModelId): number => FUEL_PRICE[modelOf(id).fuel];
