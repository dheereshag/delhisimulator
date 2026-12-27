export type GamePhase = 'alarm' | 'napping' | 'exploring';

export type ZoneId = 'room' | 'corridor' | 'gully';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export interface LogEntry {
  id: number;
  timeText: string;
  text: string;
}

export interface RoomDevices {
  fanOn: boolean;
  lightOn: boolean;
  roomDoorOpen: boolean;
  mainGateOpen: boolean;
}

export interface SimState {
  characterName: string;
  areaLabel: string;
  roomLabel: string;
  rentNote: string;
  phase: GamePhase;
  zone: ZoneId;
  day: number;
  minuteOfDay: number;
  balanceInr: number;
  health: number;
  energy: number;
  hunger: number;
  mood: number;
  aqi: number;
  temperatureC: number;
  snoozeCount: number;
  alarmRinging: boolean;
  devices: RoomDevices;
  muted: boolean;
  audioUnlocked: boolean;
  nearbyPrompt: string | null;
  log: LogEntry[];
  nextLogId: number;
}

export interface AqiMeta {
  label: string;
  color: string;
}

export interface SimSnapshot {
  state: SimState;
  clockText: string;
  dayPhaseText: string;
  zoneLabel: string;
  aqiMeta: AqiMeta;
  outdoorExposure: boolean;
}

export interface GameCommands {
  stopAlarm: () => void;
  snoozeAlarm: () => void;
  interact: () => void;
  toggleMute: () => void;
}
