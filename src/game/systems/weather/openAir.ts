import { campuses, insideCampus } from '../../district.ts';
import { resolveZone } from '../../map.ts';

/** Nothing but sky above this point of the city. Offices are drawn without their roofs, and belong to the street unless he works there. */
export const openAir = (x: number, y: number): boolean => resolveZone(x, y) === 'street' && !campuses.some(campus => insideCampus(campus, x, y));
