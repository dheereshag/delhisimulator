import type { CallerId } from '../life/missions.ts';
import { carried, keepsakes } from './missions/carried.ts';
import { papers } from './missions/papers.ts';
import { missionPeople, type MissionLook } from './missions/people.ts';
import { staged } from './missions/staged.ts';
import type { PieceSet } from './landmarks/kit.ts';

/** Traffic brakes for any picture whose texture is called `person-` something, and it should brake for these. */
export const MISSION_PEOPLE = 'person-missions';
export const MISSION_PROPS = 'mission-props';
export { missionPeople, type MissionLook };
export { STAIRWELL } from './missions/staged.ts';

export const missionProps = { ...carried, ...keepsakes, ...papers, ...staged } as PieceSet;

/** What each caller looks like when they stand in the street. */
export const CALLER_LOOKS: Record<CallerId, MissionLook> = {
  raghu: 'm-raghu', imran: 'm-imran', savitri: 'savitri', bittu: 'm-bittu', farida: 'farida', dharampal: 'm-dharampal', priya: 'm-priya', guddi: 'm-guddi', aunty: 'm-aunty', leela: 'leela', dsouza: 'dsouza',
};
