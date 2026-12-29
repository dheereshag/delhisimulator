export const TILE_SIZE = 16;
export const MAP_COLS = 138;
export const MAP_ROWS = 30;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = 2208;

export const MS_PER_GAME_MINUTE = 1000;

/** Pixels a second for every km/h, so that everything that moves keeps its real speed next to a person walking. */
export const KMH = 11;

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
  streetAqi: 414,
  corridorAqi: 392,
  officeAqi: 85,
  roomDirtyAqi: 380,
  roomPurifiedAqi: 70,
  /** Share of the gap to the target the room's air closes each minute. */
  roomMixPerMin: 0.04,
} as const;

export const HEALTH = {
  drainBasePerMin: 0.025,
  drainPerAqiPerMin: 0.0002,
  sleepGainPerMin: 0.06,
  collapseRecovery: 45,
  collapseMinutes: 360,
  collapseFeeInr: 300,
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
  wageInrPerMin: 2,
  outsidePenaltyInr: 1,
  reviewDays: 7,
  targetMinutes: 480,
  requiredDays: 5,
  bonusInr: 700,
} as const;

export const OFFICE_HOURS = { open: 8 * 60, close: 20 * 60 } as const;
export const SHOP_HOURS = { open: 8 * 60, close: 21 * 60 } as const;

export const SCOOTER = {
  tankL: 5,
  dailySupply: { Regular: 8, XP95: 3 },
  litresPerPx: 0.00016,
  petrolInrPerL: 95,
  xp95InrPerL: 103,
  serviceInr: 220,
  serviceMinutes: 45,
  serviceIntervalPx: 24000,
  firstKickChance: 0.3,
  maxKicks: 5,
} as const;

export const POLICE = {
  bribeInr: 200,
  challanInr: 1000,
  redLightInr: 500,
  cameraChance: 0.7,
  deliveryMinutes: 30,
} as const;

export const MONTH = 30;

export const RENT = {
  amountInr: 4500,
  everyDays: MONTH,
  lateFeePerDayInr: 200,
  /** The landlady switches his power off once the rent is later than this. */
  graceDays: 2,
} as const;

export const GAS_REFILL_INR = 450;

export const MEALS = {
  tea: { label: 'Tea', minutes: 5, gas: 2, groceries: 0, hp: 2 },
  noodles: { label: 'Two-minute noodles', minutes: 10, gas: 2, groceries: 1, hp: 14 },
  dal_rice: { label: 'Dal and rice', minutes: 30, gas: 5, groceries: 1, hp: 30 },
} as const;

export const SHOP_ITEMS = {
  tea: { icon: 'tea', minutes: 3, label: 'Tea', priceInr: 10, hp: 4, groceries: 0 },
  samosa: { icon: 'samosa', minutes: 3, label: 'Samosa', priceInr: 15, hp: 5, groceries: 0 },
  medicine: { icon: 'medicine', minutes: 5, label: 'Medication', priceInr: 65, hp: 18, groceries: 0 },
  cast: { icon: 'cast', minutes: 90, label: 'Fracture care · Credit OK', priceInr: 600, hp: 25, groceries: 0 },
  belt: { icon: 'belt', minutes: 50, label: 'Fit drive belt', priceInr: 650, hp: 0, groceries: 0 },
  lamp: { icon: 'lamp', minutes: 25, label: 'Replace headlamp', priceInr: 260, hp: 0, groceries: 0 },
  mirror: { icon: 'mirror', minutes: 20, label: 'Replace mirror', priceInr: 180, hp: 0, groceries: 0 },
  screen: { icon: 'screen', minutes: 40, label: 'Replace screen', priceInr: 450, hp: 0, groceries: 0 },
  checkup: { icon: 'checkup', minutes: 25, label: 'Clinic visit', priceInr: 150, hp: 35, groceries: 0 },
  haircut: { icon: 'hair', minutes: 15, label: 'Haircut · Happy', priceInr: 50, hp: 0, groceries: 0 },
  pressing: { icon: 'formal', minutes: 10, label: 'Press & wear formals', priceInr: 40, hp: 0, groceries: 0 },
  delivery: { icon: 'groceries', minutes: 20, label: 'Order 2 meals of groceries', priceInr: 105, hp: 0, groceries: 2 },
  groceries: { icon: 'groceries', minutes: 3, label: 'Groceries for 2 meals', priceInr: 70, hp: 0, groceries: 2 },
} as const;

export const SHOPS = {
  general_store: { name: 'General store', items: ['groceries', 'samosa'] },
  chai_tapri: { name: 'Chai tapri', items: ['tea', 'samosa'] },
  sweet_shop: { name: 'Shree Sweets', items: ['samosa'] },
  salon: { name: 'Modern Salon', items: ['haircut'] },
  clinic: { name: 'Life Care Hospital', items: ['cast', 'medicine', 'checkup'] },
  mechanic: { name: 'Motor Works', items: ['belt', 'lamp', 'mirror'] },
  tailor: { name: 'Tailor', items: ['pressing'] },
  mobile_shop: { name: 'Raju Mobile · Phone orders', items: ['screen', 'delivery'] },
  sabzi: { name: 'Sabzi cart', items: ['groceries'] },
} as const;

export const OUTFITS = {
  casual: { label: 'Blue T-shirt and jeans', shirt: '#6f97b5', pants: '#3b4252' },
  formal: { label: 'White shirt and trousers', shirt: '#e8e6df', pants: '#2c2f3a' },
  kurta: { label: 'Mustard kurta', shirt: '#d09a3a', pants: '#e4dcc8' },
  hoodie: { label: 'Maroon hoodie', shirt: '#8a3540', pants: '#2f3540' },
} as const;

export const ZONE_LABELS = {
  room: 'Room 101, Uttam Nagar',
  corridor: 'PG corridor, Uttam Nagar',
  street: 'Uttam Nagar, West Delhi',
  office: 'Skyline Tower',
} as const;
