import { initialLook, type Look } from '../../life/look.ts';
import type { BuildId } from '../../life/body.ts';
import { sitterOf } from '../figure/portrait.ts';
import type { Kit, Lifter } from '../gym/body.ts';

interface Person { look: Partial<Look>; build: BuildId; kit: Kit; /** Standing on a crate, at nine years old. */ small?: number }

const kit = (top: string, low: string, change: Partial<Kit> = {}): Kit => ({ top, low, shoe: '#2a2326', sleeve: 0.35, leg: 0.95, ...change });
/** What people wrestle in: skin, and as little else as possible. */
const bare = (skin: string, low: string): Kit => ({ top: skin, low, sleeve: 0, leg: 0.3, shoe: skin });

/** People he meets from close by, at the water puffs and in the wrestling pit. */
const PEOPLE = {
  professor: { look: { skin: 3, hair: 'receding', hairColor: 5, face: 'moustache', glasses: 'round', height: 1 }, build: 'regular', kit: kit('#efe6d0', '#4a4038', { sleeve: 0.45 }) },
  golu: { look: { skin: 5, hair: 'crop', height: 0 }, build: 'soft', kit: kit('#e8482f', '#2f4a7a'), small: 14 },
  ritu: { look: { skin: 6, hair: 'tied', height: 0 }, build: 'lean', kit: kit('#f1f1ec', '#2f4a7a', { leg: 0.5 }), small: 20 },
  kulkarni: { look: { skin: 4, hair: 'tied', hairColor: 5, glasses: 'square', height: 0 }, build: 'soft', kit: kit('#2f7a5a', '#d9a02c', { sleeve: 0.3 }) },
  rathi: { look: { skin: 2, hair: 'crop', face: 'moustache', height: 2 }, build: 'big', kit: kit('#b59a62', '#8a713f', { sleeve: 0.4 }) },
  colonel: { look: { skin: 6, hair: 'side', hairColor: 5, face: 'handlebar', height: 2 }, build: 'regular', kit: kit('#33506e', '#6d6a62', { sleeve: 1 }) },
  rani: { look: { skin: 3, hair: 'long', height: 1 }, build: 'fit', kit: kit('#c4311f', '#26242a', { sleeve: 0.3 }) },
  shanti: { look: { skin: 5, hair: 'tied', hairColor: 5, glasses: 'round', height: 0 }, build: 'lean', kit: kit('#f1ecdc', '#c9b48a', { sleeve: 0.6 }) },
  chotu: { look: { skin: 5, hair: 'crop', height: 0 }, build: 'lean', kit: bare('#b97f56', '#3f8f5a') },
  deepak: { look: { skin: 2, hair: 'curls', face: 'stubble', height: 1 }, build: 'sturdy', kit: bare('#7d4e33', '#d9a432') },
  jaspreet: { look: { skin: 6, hair: 'tied', height: 1 }, build: 'athletic', kit: { top: '#3f6fb0', low: '#26304a', sleeve: 0.3, leg: 0.6, shoe: '#cb9a72' } },
  salim: { look: { skin: 4, hair: 'receding', hairColor: 0, face: 'beard', height: 2 }, build: 'athletic', kit: bare('#a87048', '#7a2f3a') },
  somu: { look: { skin: 1, hair: 'crop', face: 'handlebar', height: 3 }, build: 'big', kit: bare('#643d29', '#efe6d0') },
  kartar: { look: { skin: 5, hair: 'turban', shirt: 3, face: 'full', height: 3 }, build: 'powerful', kit: bare('#b97f56', '#2f5ab0') },
  coach: { look: { skin: 3, hair: 'turban', shirt: 0, face: 'full', hairColor: 5, height: 2 }, build: 'sturdy', kit: kit('#f1ecdc', '#d9d0b8', { sleeve: 0.5 }) },
  lion: { look: { skin: 3, hair: 'long', hairColor: 2, face: 'full', height: 3 }, build: 'powerful', kit: bare('#96623e', '#2b2a3a') },
} as const satisfies Record<string, Person>;
export type FaceKey = keyof typeof PEOPLE;

export function someone(id: FaceKey): Lifter {
  const { look, build, kit: worn, small = 0 }: Person = PEOPLE[id];
  const sitter = sitterOf({ look: { ...initialLook(), ...look }, build, outfit: 'casual', tight: false });
  return { sitter: { ...sitter, height: sitter.height - small }, kit: worn };
}
