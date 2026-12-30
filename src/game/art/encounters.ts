import { happenings } from './encounters/happenings.ts';
import { strangers } from './encounters/people.ts';
import { streetProps } from './encounters/street.ts';
import type { PieceSet } from './landmarks/kit.ts';

/** Traffic brakes for any picture whose texture is called `person-` something, and it should brake for these. */
export const PEOPLE_ATLAS = 'person-encounters';
export const PROPS_ATLAS = 'encounter-props';

const { horse, ...things } = happenings;
export const encounterPeople: PieceSet = { ...strangers, horse };
export const encounterProps: PieceSet = { ...streetProps, ...things };
