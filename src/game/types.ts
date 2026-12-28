export type GamePhase = 'alarm' | 'napping' | 'exploring';

export type ZoneId = 'room' | 'corridor' | 'gully';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export interface RoomDevices {
  fanOn: boolean;
  lightOn: boolean;
  roomDoorOpen: boolean;
  mainGateOpen: boolean;
}

export interface SimState {
  areaLabel: string;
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
  alarmRinging: boolean;
  devices: RoomDevices;
  muted: boolean;
  audioUnlocked: boolean;
  prompt: string | null;
  subtitle: string | null;
}

export interface AqiMeta {
  label: string;
  color: string;
}

export interface SimSnapshot {
  state: SimState;
  clockText: string;
  zoneLabel: string;
  aqiMeta: AqiMeta;
  outdoorExposure: boolean;
}

export interface GameCommands {
  stopAlarm: () => void;
  snoozeAlarm: () => void;
  toggleMute: () => void;
  newGame: () => void;
}
