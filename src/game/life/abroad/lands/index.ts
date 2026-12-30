import type { Content } from '../content.ts';
import type { Land } from '../places.ts';
import { alps } from './alps.ts';
import { dubai } from './dubai.ts';
import { kyoto } from './kyoto.ts';
import { london } from './london.ts';
import { singapore } from './singapore.ts';
import { tokyo } from './tokyo.ts';

export const CONTENT: Readonly<Record<Land, Content>> = { tokyo, kyoto, alps, singapore, dubai, london };
