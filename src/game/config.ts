export const TILE_SIZE = 16;
export const VIEW_WIDTH = 320;
export const VIEW_HEIGHT = 240;
export const MAP_COLS = 32;
export const MAP_ROWS = 23;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

export const INITIAL_CONFIG = {
  areaLabel: 'Uttam Nagar, West Delhi',
  rentNote: 'Rent ₹4,500 · due in 5 days',
  day: 1,
  minuteOfDay: 7 * 60, // 7:00 AM
  balanceInr: 340,
  health: 82,
  energy: 54,
  hunger: 68,
  mood: 48,
  aqiBase: 380,
  temperatureC: 36,
} as const;

export const SIM_RATES = {
  msPerGameMinute: 1000,
  hungerDrainPerMin: 0.14,
  energyDrainRoomPerMin: 0.08,
  energyDrainCorridorPerMin: 0.1,
  energyDrainGullyPerMin: 0.14,
  moodDrainRoomNoFanPerMin: 0.06,
  moodDrainRoomFanPerMin: 0.015,
  moodDrainCorridorPerMin: 0.04,
  moodDrainGullyPerMin: 0.09,
  healthDrainGullyPerMin: 0.04,
  snoozeMinutes: 10,
  snoozeEnergyGain: 4,
  snoozeMoodDelta: -3,
  napMinutes: 25,
  napEnergyGain: 18,
  napHungerDelta: -4,
  napMoodGain: 4,
  gullyAqiBonus: 34,
  gullyTempBonus: 2,
  corridorAqiBonus: 12,
  corridorTempBonus: 1,
  fanTempRelief: 2,
} as const;

export const ZONE_LABELS = {
  room: 'Room 101',
  corridor: 'PG Corridor',
  gully: 'Street',
} as const;
