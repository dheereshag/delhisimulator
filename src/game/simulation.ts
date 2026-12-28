import { INITIAL_CONFIG, SIM_RATES, ZONE_LABELS } from './config.ts';
import type { AqiMeta, SimSnapshot, SimState, ZoneId } from './types.ts';

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

export function formatClock(minuteOfDay: number): string {
  const normalized = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const hour24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function getAqiMeta(aqi: number): AqiMeta {
  if (aqi >= 401) return { label: 'Severe', color: '#c43e3b' };
  if (aqi >= 301) return { label: 'Very Poor', color: '#de6a3a' };
  if (aqi >= 201) return { label: 'Poor', color: '#e09a3a' };
  if (aqi >= 101) return { label: 'Moderate', color: '#d6be45' };
  return { label: 'Satisfactory', color: '#6db878' };
}

export function computeZoneEnvironment(
  zone: ZoneId,
  fanOn: boolean
): { aqi: number; temperatureC: number } {
  if (zone === 'gully') {
    return {
      aqi: INITIAL_CONFIG.aqiBase + SIM_RATES.gullyAqiBonus,
      temperatureC: INITIAL_CONFIG.temperatureC + SIM_RATES.gullyTempBonus,
    };
  }
  if (zone === 'corridor') {
    return {
      aqi: INITIAL_CONFIG.aqiBase + SIM_RATES.corridorAqiBonus,
      temperatureC: INITIAL_CONFIG.temperatureC + SIM_RATES.corridorTempBonus,
    };
  }
  return {
    aqi: INITIAL_CONFIG.aqiBase,
    temperatureC: INITIAL_CONFIG.temperatureC - (fanOn ? SIM_RATES.fanTempRelief : 0),
  };
}

export function createInitialState(): SimState {
  const env = computeZoneEnvironment('room', false);
  return {
    areaLabel: INITIAL_CONFIG.areaLabel,
    rentNote: INITIAL_CONFIG.rentNote,
    phase: 'alarm',
    zone: 'room',
    day: INITIAL_CONFIG.day,
    minuteOfDay: INITIAL_CONFIG.minuteOfDay,
    balanceInr: INITIAL_CONFIG.balanceInr,
    health: INITIAL_CONFIG.health,
    energy: INITIAL_CONFIG.energy,
    hunger: INITIAL_CONFIG.hunger,
    mood: INITIAL_CONFIG.mood,
    aqi: env.aqi,
    temperatureC: env.temperatureC,
    alarmRinging: true,
    devices: {
      fanOn: false,
      lightOn: false,
      roomDoorOpen: false,
      mainGateOpen: false,
    },
    muted: false,
    audioUnlocked: false,
    prompt: null,
    subtitle: null,
  };
}

export function syncEnvironment(state: SimState): SimState {
  const env = computeZoneEnvironment(state.zone, state.devices.fanOn);
  return {
    ...state,
    aqi: env.aqi,
    temperatureC: env.temperatureC,
  };
}

export function advanceMinutes(state: SimState, minutes: number): SimState {
  if (minutes <= 0) return state;

  const totalMinutes = state.minuteOfDay + minutes;
  const dayDelta = Math.floor(totalMinutes / 1440);
  const minuteOfDay = totalMinutes % 1440;

  let energyDrain: number = SIM_RATES.energyDrainRoomPerMin;
  let moodDrain: number = state.devices.fanOn
    ? SIM_RATES.moodDrainRoomFanPerMin
    : SIM_RATES.moodDrainRoomNoFanPerMin;
  let healthDrain = 0;

  if (state.zone === 'corridor') {
    energyDrain = SIM_RATES.energyDrainCorridorPerMin;
    moodDrain = SIM_RATES.moodDrainCorridorPerMin;
  } else if (state.zone === 'gully') {
    energyDrain = SIM_RATES.energyDrainGullyPerMin;
    moodDrain = SIM_RATES.moodDrainGullyPerMin;
    healthDrain = SIM_RATES.healthDrainGullyPerMin;
  }

  return syncEnvironment({
    ...state,
    day: state.day + dayDelta,
    minuteOfDay,
    hunger: clamp(state.hunger - SIM_RATES.hungerDrainPerMin * minutes),
    energy: clamp(state.energy - energyDrain * minutes),
    mood: clamp(state.mood - moodDrain * minutes),
    health: clamp(state.health - healthDrain * minutes),
  });
}

export function applySnooze(state: SimState): SimState {
  const advanced = advanceMinutes(state, SIM_RATES.snoozeMinutes);
  return {
    ...advanced,
    energy: clamp(state.energy + SIM_RATES.snoozeEnergyGain),
    mood: clamp(state.mood + SIM_RATES.snoozeMoodDelta),
    alarmRinging: false,
  };
}

export function applyNap(state: SimState): SimState {
  const totalMinutes = state.minuteOfDay + SIM_RATES.napMinutes;
  const dayDelta = Math.floor(totalMinutes / 1440);
  return syncEnvironment({
    ...state,
    phase: 'exploring',
    day: state.day + dayDelta,
    minuteOfDay: totalMinutes % 1440,
    energy: clamp(state.energy + SIM_RATES.napEnergyGain),
    hunger: clamp(state.hunger + SIM_RATES.napHungerDelta),
    mood: clamp(state.mood + SIM_RATES.napMoodGain),
  });
}

export function buildSnapshot(state: SimState): SimSnapshot {
  return {
    state,
    clockText: formatClock(state.minuteOfDay),
    zoneLabel: ZONE_LABELS[state.zone],
    aqiMeta: getAqiMeta(state.aqi),
    outdoorExposure: state.zone === 'gully',
  };
}
