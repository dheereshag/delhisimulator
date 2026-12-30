import * as z from 'zod';

/** Eight skin tones from the deepest to the lightest. The game numbers them and never names them. */
export const SKINS = ['#4a2d20', '#643d29', '#7d4e33', '#96623e', '#a87048', '#b97f56', '#cb9a72', '#dcb491'] as const;

/** One pixel on the street is three inches. */
export const HEIGHTS = [
  { label: '5′2″', metric: '157 cm', px: 20 },
  { label: '5′5″', metric: '165 cm', px: 21 },
  { label: '5′8″', metric: '173 cm', px: 22 },
  { label: '5′11″', metric: '180 cm', px: 23 },
] as const;

export const HAIR = {
  crop: 'Short crop', side: 'Side part', curls: 'Curls', waves: 'Waves', quiff: 'Quiff',
  long: 'Long', tied: 'Tied up', receding: 'Receding', bald: 'Bald', turban: 'Turban',
} as const;

export const HAIR_COLORS = [
  { label: 'Black', color: '#211b1a' },
  { label: 'Dark brown', color: '#3f281f' },
  { label: 'Brown', color: '#694629' },
  { label: 'Henna', color: '#93401f' },
  { label: 'Bleached', color: '#c79a55' },
  { label: 'Grey', color: '#a19b96' },
] as const;

/** In the order they grow, except for the moustaches. */
export const FACES = {
  clean: 'Clean shaven', stubble: 'Stubble', moustache: 'Moustache', handlebar: 'Grand moustache', beard: 'Short beard', full: 'Full beard',
} as const;

export const GLASSES = { none: 'None', round: 'Round', square: 'Square', dark: 'Dark glasses' } as const;

/** The T-shirt he wears on every day that does not ask for anything better. */
export const SHIRTS = [
  { label: 'Blue', color: '#6f97b5' },
  { label: 'Red', color: '#c04a3c' },
  { label: 'Green', color: '#4b8b5c' },
  { label: 'Yellow', color: '#d9a432' },
  { label: 'Purple', color: '#7f64a8' },
  { label: 'Charcoal', color: '#474a57' },
  // The rest are only sold at the Sunday bazaar.
  { label: 'Mango', color: '#ec8a2c' },
  { label: 'Rose', color: '#df6f92' },
  { label: 'Sea', color: '#2e9a98' },
  { label: 'Cream', color: '#ece0c4' },
] as const;
/** How many of them he may already have in his bag on the first day. */
export const FIRST_SHIRTS = 6;

export type HairId = keyof typeof HAIR;
export type FaceId = keyof typeof FACES;
export type GlassesId = keyof typeof GLASSES;

/** z.enum() wants a list that cannot be empty. */
export const ids = <T extends string>(table: Record<T, unknown>) => Object.keys(table) as [T, ...T[]];
const index = (list: readonly unknown[]) => z.int().min(0).max(list.length - 1);

/** What he was given and what he does with it. The defaults are how he looked before anybody could choose. */
export const lookSchema = z.object({
  skin: index(SKINS).default(5),
  height: index(HEIGHTS).default(1),
  hair: z.enum(ids(HAIR)).default('side'),
  hairColor: index(HAIR_COLORS).default(0),
  face: z.enum(ids(FACES)).default('clean'),
  glasses: z.enum(ids(GLASSES)).default('none'),
  shirt: index(SHIRTS).default(0),
});
export type Look = z.infer<typeof lookSchema>;

export const initialLook = (): Look => lookSchema.parse({});

export const NAME_LENGTH = 12;

/** Letters from any alphabet, with the marks real names have in them. */
export function tidyName(typed: string): string {
  const letters = [...typed.normalize('NFC')].filter(char => /[\p{L}\p{M}'’ -]/u.test(char)).join('');
  return letters.replace(/\s+/g, ' ').trimStart().slice(0, NAME_LENGTH);
}
