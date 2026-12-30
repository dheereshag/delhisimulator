import type { Mouth } from '../gym/head.ts';
import type { Figure } from '../../life/body.ts';
import { initialLook, type Look } from '../../life/look.ts';
import type { BuildId } from '../../life/body.ts';
import type { Face } from '../../life/papers.ts';
import type { OutfitId } from '../../types.ts';

/** How the machine catches him. `tilt` is pixels aside for every pixel up. */
export const LOOK_OF: Record<Face, { yaw: number; nod: number; blink: boolean; mouth: Mouth; tilt: number }> = {
  calm: { yaw: 0, nod: 0, blink: false, mouth: 'shut', tilt: 0 },
  smile: { yaw: 0, nod: 0, blink: false, mouth: 'smile', tilt: 0 },
  blink: { yaw: 0, nod: 1, blink: true, mouth: 'shut', tilt: 0 },
  surprised: { yaw: 0, nod: -1, blink: false, mouth: 'open', tilt: 0 },
  crooked: { yaw: 0.26, nod: 1, blink: false, mouth: 'shut', tilt: 0.22 },
};

const official = (look: Partial<Look>, build: BuildId = 'regular', outfit: OutfitId = 'formal'): Figure => ({ look: { ...initialLook(), ...look }, build, outfit, tight: false });

/** The people who have a price, from as close as their window allows. */
export const OFFICIALS = {
  tuteja: official({ skin: 5, hair: 'receding', hairColor: 5, face: 'moustache', glasses: 'square', height: 1 }, 'soft'),
  dahiya: official({ skin: 4, hair: 'crop', hairColor: 5, face: 'handlebar', height: 2 }, 'sturdy', 'kurta'),
  vohra: official({ skin: 5, hair: 'receding', hairColor: 5, height: 0 }, 'lean'),
  yadunath: official({ skin: 4, hair: 'long', hairColor: 5, face: 'full', glasses: 'round', height: 1 }, 'lean', 'kurta'),
} satisfies Record<string, Figure>;
export type OfficialId = keyof typeof OFFICIALS;
