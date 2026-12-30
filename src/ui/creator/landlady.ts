import { SHIRTS, type FaceId, type GlassesId, type HairId } from '../../game/life/look.ts';
import type { Draft, PastId, StartId } from '../../game/life/body.ts';

/** What is asked for on the form. */
export type Field = 'name' | 'skin' | 'height' | 'hair' | 'hairColor' | 'face' | 'glasses' | 'build' | 'shirt' | 'past';

export interface Remark { who: 'Landlady' | 'You'; words: string }

/** While she sharpens the pencil. */
export const OPENING: readonly Remark[] = [
  { who: 'Landlady', words: 'Stand straight. Everybody gets a line on the door.' },
  { who: 'Landlady', words: 'Any marks to identify you?' },
  { who: 'You', words: 'Optimism.' },
  { who: 'Landlady', words: 'I will write mole.' },
];

const HEIGHTS = [
  'You will never hit your head on my stairs. Everybody else has.',
  'Same as Suresh. He left a chair. You can have the chair.',
  'On the phone you said five ten.',
  'Mind the fan.',
];
const HAIR: Record<HairId, string> = {
  crop: 'Neat. I like neat.',
  side: 'Like your passport photo.',
  curls: 'Curls. The drain and I will be watching.',
  waves: 'Nice. Who irons it?',
  quiff: 'How long does that take? The bathroom is shared.',
  long: 'Mine was like that. Three tenants ago.',
  tied: 'There is no box for a bun. I have made a box.',
  receding: 'A thinking man’s forehead.',
  bald: 'Sensible. The water only comes for an hour.',
  turban: 'Six metres of cloth. It dries on the roof, not on my stairs.',
};
const COLORS = ['Black. The ink matches.', 'Dark brown. I will write black.', 'Brown. I will write brown.', 'Henna. My colour. Good.', 'Did it hurt?', 'Grey. So you pay on time.'];
const FACES: Record<FaceId, string> = {
  clean: 'Good. I can see who is lying to me.',
  stubble: 'Were you in a hurry?',
  moustache: 'My husband had one. It had opinions.',
  handlebar: 'Does that one pay rent separately?',
  beard: 'Warm in winter. You will save on the heater.',
  full: 'I will write: beard, see attached.',
};
const GLASSES: Record<GlassesId, string> = {
  none: 'Good eyes. Then you can read me the meter.',
  round: 'You read books. Quietly?',
  square: 'An accountant. No? Pity.',
  dark: 'It is evening.',
};
const BUILDS: Record<StartId, string> = {
  lean: 'The last one rattled when it was windy. I will send up food.',
  regular: 'Regular. I did not print the form.',
  soft: 'Good. My cooking will not be wasted.',
  sturdy: 'You can carry up my gas cylinder.',
  big: 'Good. The stairs will finally know somebody lives here.',
};
const SHIRT_WORDS = ['Blue. Like the last three.', 'Red. The bull at the corner has also moved in.', 'Green. Wash it alone.', 'Yellow. I will see you coming.', 'Purple. Your mother chose that.', 'Charcoal. It will not show the city.'];
const PASTS: Record<PastId, string> = {
  wrestler: 'No wrestling after ten.',
  walker: 'Six kilometres. And today you are late.',
  cook: 'For forty? Then you can manage one.',
  scorer: 'So you will know when the rent is due.',
};

/** What she says about a choice. His name she just writes down, and his skin is no business of hers. */
const REMARKS: Partial<Record<Field, (draft: Draft) => string>> = {
  height: ({ look }) => HEIGHTS[look.height],
  hair: ({ look }) => HAIR[look.hair],
  hairColor: ({ look }) => look.hair === 'bald' ? 'Which hair?' : look.hair === 'turban' ? 'I will take your word for it.' : COLORS[look.hairColor],
  face: ({ look }) => FACES[look.face],
  glasses: ({ look }) => GLASSES[look.glasses],
  build: ({ build }) => BUILDS[build],
  shirt: ({ look }) => SHIRT_WORDS[look.shirt % SHIRTS.length],
  past: ({ past }) => PASTS[past],
};

export function remarkOn(field: Field, draft: Draft): Remark | null {
  const words = REMARKS[field]?.(draft);
  return words ? { who: 'Landlady', words } : null;
}
