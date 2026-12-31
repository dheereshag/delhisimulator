import type { Backdrop, Season } from './kit.ts';
import { alps } from './alps.ts';
import { dubai } from './dubai.ts';
import { kyoto } from './kyoto.ts';
import { london } from './london.ts';
import { singapore } from './singapore.ts';
import { tokyo } from './tokyo.ts';

const BACKDROPS: Record<string, (season: Season) => Backdrop> = { tokyo, kyoto, alps, singapore, dubai, london };

export const backdropOf = (land: string, season: Season): Backdrop => BACKDROPS[land](season);
