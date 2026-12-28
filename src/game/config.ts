export const TILE_SIZE = 16;
export const MAP_COLS = 138;
export const MAP_ROWS = 30;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

export const MS_PER_GAME_MINUTE = 1000;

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
} as const;

export const OFFICE_HOURS = { open: 8 * 60, close: 20 * 60 } as const;
export const SHOP_HOURS = { open: 8 * 60, close: 21 * 60 } as const;

export const SCOOTER = {
  tankL: 5,
  litresPerPx: 0.00016,
  petrolInrPerL: 95,
  firstKickChance: 0.3,
  maxKicks: 10,
} as const;

export const RENT = {
  amountInr: 4500,
  everyDays: 7,
  lateFeePerDayInr: 200,
  /** The landlady switches his power off once the rent is later than this. */
  graceDays: 2,
} as const;

export const GAS_REFILL_INR = 450;

export const MEALS = {
  tea: { label: 'Tea', minutes: 5, gas: 2, groceries: 0, hp: 2 },
  noodles: { label: 'Noodles', minutes: 10, gas: 2, groceries: 1, hp: 14 },
  dal_rice: { label: 'Dal and rice', minutes: 30, gas: 5, groceries: 1, hp: 30 },
} as const;

export const SHOP_ITEMS = {
  tea: { label: 'Tea', priceInr: 10, hp: 4, groceries: 0 },
  samosa: { label: 'Samosa', priceInr: 15, hp: 5, groceries: 0 },
  groceries: { label: 'Groceries for 2 meals', priceInr: 70, hp: 0, groceries: 2 },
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
