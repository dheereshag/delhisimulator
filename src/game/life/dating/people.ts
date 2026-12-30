import { anjali } from './people/anjali.ts';
import { ishita } from './people/ishita.ts';
import { kavya } from './people/kavya.ts';
import { noor } from './people/noor.ts';
import { priya } from './people/priya.ts';
import { samira } from './people/samira.ts';
import type { WomanId } from './state.ts';
import type { Woman } from './types.ts';

export const WOMEN: Readonly<Record<WomanId, Woman>> = { anjali, samira, ishita, noor, priya, kavya };
export const womanOf = (id: WomanId): Woman => WOMEN[id];
export const nameOf = (id: WomanId): string => WOMEN[id].name;
