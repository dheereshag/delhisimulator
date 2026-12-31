export const TILE_SIZE = 16;
export const MAP_COLS = 138;
export const MAP_ROWS = 30;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = 2208;

export const MS_PER_GAME_MINUTE = 1000;

/** Pixels a second for every km/h on foot. */
export const KMH = 11;
/** And on wheels. At its real speed next to a person walking, a scooter is past a thing before anybody has seen it. */
export const WHEELS_KMH = 6.4;

/** Everyday Delhi speeds in km/h. */
export const SPEED = {
  stroll: 4,
  walk: 5,
  pushScooter: 3.5,
  scooter: 36,
  auto: [20, 27],
  car: [28, 38],
} as const;

export const AIR = {
  /** Share of the outdoor smog that gets into each place. */
  corridorShare: 0.95,
  roomShare: 0.918,
  officeAqi: 85,
  roomDirtyAqi: 380,
  roomPurifiedAqi: 70,
  /** Share of the gap to the target the room's air closes each minute. */
  roomMixPerMin: 0.04,
} as const;

export const HEALTH = {
  /** Smog goes easy on him until he has found his feet. */
  gentleDays: 2,
  gentleShare: 0.55,
  drainBasePerMin: 0.043,
  drainPerAqiPerMin: 0.00016,
  sleepGainPerMin: 0.06,
  /** Below this a body begins to save itself, and at nothing it loses only this share of what a healthy one does. */
  savesBelow: 60,
  savedShare: 0.3,
  collapseRecovery: 60,
  collapseMinutes: 360,
  collapseFeeInr: 200,
} as const;

export const POWER = {
  fanW: 75,
  lightW: 36,
  purifierW: 50,
  tariffInrPerUnit: 8,
  /** Supply is cut once the unpaid bill passes this. */
  cutoffInr: 150,
} as const;

export const JOB = {
  startMinute: 9 * 60,
  lateMinute: 9 * 60 + 30,
  endMinute: 18 * 60,
  wageInrPerMin: 0.65,
  outsidePenaltyInr: 0.5,
  targetMinutes: 480,
  /** Less than this is not a day at work as far as HR is concerned. */
  shiftMinutes: 240,
  requiredDays: 5,
  bonusInr: 300,
} as const;

export const OFFICE_HOURS = { open: 8 * 60, close: 20 * 60 } as const;
export const SHOP_HOURS = { open: 8 * 60, close: 21 * 60 } as const;

export const SCOOTER = {
  tankL: 5,
  dailySupply: { Regular: 8, XP95: 3 },
  litresPerPx: 0.000112,
  petrolInrPerL: 95,
  xp95InrPerL: 103,
  serviceInr: 160,
  serviceMinutes: 45,
  serviceIntervalPx: 150000,
  firstKickChance: 0.45,
  maxKicks: 3,
  /** A parked engine stays warm, and easy, for this long. */
  warmMinutes: 180,
} as const;

export const POLICE = {
  bribeInr: 150,
  challanInr: 600,
  redLightInr: 250,
  cameraChance: 0.7,
  deliveryMinutes: 30,
} as const;

/** Rent and loans run by the month, wages by the week. */
export const MONTH = 30;

export const RENT = {
  amountInr: 4500,
  everyDays: MONTH,
  /** How long before the day she takes it. Two quick presses must never pay for two months. */
  earlyDays: 14,
  lateFeePerDayInr: 100,
  /** After this many days she has stopped counting, so that nobody falls so far behind that he never catches up. */
  lateDaysMost: 10,
  /** What the bank charges for sending it by phone instead of handing it over. */
  byPhoneInr: 50,
  /** The landlady switches his power off once the rent is later than this. */
  graceDays: 2,
  /** Later than this and she keeps the scooter key as well. */
  keyDays: 6,
} as const;

export const GAS_REFILL_INR = 300;

export const MEALS = {
  tea: { label: 'Tea', minutes: 5, gas: 2, groceries: 0, hp: 2 },
  noodles: { label: 'Two-minute noodles', minutes: 10, gas: 2, groceries: 1, hp: 14 },
  dal_rice: { label: 'Lentils and rice', minutes: 30, gas: 5, groceries: 1, hp: 30 },
} as const;

export const SHOP_ITEMS = {
  tea: { icon: 'tea', minutes: 3, label: 'Tea', priceInr: 10, hp: 4, groceries: 0 },
  samosa: { icon: 'samosa', minutes: 3, label: 'Samosa', priceInr: 15, hp: 5, groceries: 0 },
  medicine: { icon: 'medicine', minutes: 5, label: 'Medication', priceInr: 65, hp: 18, groceries: 0 },
  cast: { icon: 'cast', minutes: 90, label: 'Fracture care · Credit is fine', priceInr: 400, hp: 25, groceries: 0 },
  belt: { icon: 'belt', minutes: 50, label: 'Fit drive belt', priceInr: 380, hp: 0, groceries: 0 },
  lamp: { icon: 'lamp', minutes: 25, label: 'Replace headlamp', priceInr: 160, hp: 0, groceries: 0 },
  mirror: { icon: 'mirror', minutes: 20, label: 'Replace mirror', priceInr: 110, hp: 0, groceries: 0 },
  screen: { icon: 'screen', minutes: 40, label: 'Replace screen', priceInr: 280, hp: 0, groceries: 0 },
  checkup: { icon: 'checkup', minutes: 25, label: 'Clinic visit', priceInr: 150, hp: 35, groceries: 0 },
  haircut: { icon: 'hair', minutes: 15, label: 'Haircut · Happy', priceInr: 50, hp: 0, groceries: 0 },
  pressing: { icon: 'formal', minutes: 10, label: 'Press & wear formals', priceInr: 40, hp: 0, groceries: 0 },
  delivery: { icon: 'groceries', minutes: 20, label: 'Order 2 meals of groceries', priceInr: 105, hp: 0, groceries: 2 },
  groceries: { icon: 'groceries', minutes: 3, label: 'Groceries for 2 meals', priceInr: 70, hp: 0, groceries: 2 },
} as const;

export const SHOPS = {
  general_store: { name: 'General store', items: ['groceries', 'samosa'] },
  chai_tapri: { name: 'Chai stall', items: ['tea', 'samosa'] },
  sweet_shop: { name: 'Shree Sweets', items: ['samosa'] },
  salon: { name: 'Modern Salon', items: ['haircut'] },
  clinic: { name: 'Life Care Hospital', items: ['cast', 'medicine', 'checkup'] },
  mechanic: { name: 'Motor Works', items: ['belt', 'lamp', 'mirror'] },
  tailor: { name: 'Tailor', items: ['pressing'] },
  mobile_shop: { name: 'Raju Mobile · Phone orders', items: ['screen', 'delivery'] },
  sabzi: { name: 'Vegetable cart', items: ['groceries'] },
} as const;

export const OUTFITS = {
  casual: { label: 'Blue T-shirt and jeans', shirt: '#6f97b5', pants: '#3b4252' },
  formal: { label: 'White shirt and trousers', shirt: '#e8e6df', pants: '#2c2f3a' },
  kurta: { label: 'Mustard kurta', shirt: '#d09a3a', pants: '#e4dcc8' },
  hoodie: { label: 'Maroon hoodie', shirt: '#8a3540', pants: '#2f3540' },
  linen: { label: 'Linen jacket', shirt: '#dccba4', pants: '#5b6b7d' },
  tracksuit: { label: 'Designer tracksuit', shirt: '#2f7f74', pants: '#2b6f66' },
  suit: { label: 'The suit', shirt: '#2f3c60', pants: '#29344f' },
  evening: { label: 'Evening coat', shirt: '#5b1f38', pants: '#efe8d8' },
} as const;

export const ZONE_LABELS = {
  room: 'Room 11, Lane No. 9',
  corridor: 'The passage, Lane No. 9',
  street: 'Uttam Nagar, West Delhi',
  office: 'Skyline Tower',
} as const;
