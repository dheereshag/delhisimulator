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

export function getDayPhase(minuteOfDay: number): string {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  if (m < 300) return 'Raat';
  if (m < 660) return 'Subah';
  if (m < 960) return 'Dopahar';
  if (m < 1170) return 'Shaam';
  return 'Raat';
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

export function createInitialState(initialLogText: string): SimState {
  const env = computeZoneEnvironment('room', false);
  return {
    characterName: INITIAL_CONFIG.characterName,
    areaLabel: INITIAL_CONFIG.areaLabel,
    roomLabel: INITIAL_CONFIG.roomLabel,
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
    snoozeCount: 0,
    alarmRinging: true,
    devices: {
      fanOn: false,
      lightOn: false,
      roomDoorOpen: false,
      mainGateOpen: false,
    },
    muted: false,
    audioUnlocked: false,
    nearbyPrompt: null,
    log: [
      {
        id: 1,
        timeText: formatClock(INITIAL_CONFIG.minuteOfDay),
        text: initialLogText,
      },
    ],
    nextLogId: 2,
  };
}

export function appendLog(state: SimState, text: string): SimState {
  const entry = {
    id: state.nextLogId,
    timeText: formatClock(state.minuteOfDay),
    text,
  };
  return {
    ...state,
    nextLogId: state.nextLogId + 1,
    log: [entry, ...state.log].slice(0, 3),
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

export function applySnooze(state: SimState, line: string): SimState {
  const advanced = advanceMinutes(state, SIM_RATES.snoozeMinutes);
  const updated: SimState = {
    ...advanced,
    energy: clamp(state.energy + SIM_RATES.snoozeEnergyGain),
    mood: clamp(state.mood + SIM_RATES.snoozeMoodDelta),
    snoozeCount: state.snoozeCount + 1,
    alarmRinging: false,
  };
  return appendLog(updated, line);
}

export function applyNap(state: SimState, wakeLine: string): SimState {
  const totalMinutes = state.minuteOfDay + SIM_RATES.napMinutes;
  const dayDelta = Math.floor(totalMinutes / 1440);
  const updated: SimState = syncEnvironment({
    ...state,
    phase: 'exploring',
    day: state.day + dayDelta,
    minuteOfDay: totalMinutes % 1440,
    energy: clamp(state.energy + SIM_RATES.napEnergyGain),
    hunger: clamp(state.hunger + SIM_RATES.napHungerDelta),
    mood: clamp(state.mood + SIM_RATES.napMoodGain),
  });
  return appendLog(updated, wakeLine);
}

export function buildSnapshot(state: SimState): SimSnapshot {
  return {
    state,
    clockText: formatClock(state.minuteOfDay),
    dayPhaseText: getDayPhase(state.minuteOfDay),
    zoneLabel: ZONE_LABELS[state.zone],
    aqiMeta: getAqiMeta(state.aqi),
    outdoorExposure: state.zone === 'gully',
  };
}
