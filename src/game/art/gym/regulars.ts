import type { BuildId, Figure } from '../../life/body.ts';
import { initialLook, type Look } from '../../life/look.ts';
import { sitterOf } from '../figure/portrait.ts';
import { clothesOf } from '../hero.ts';
import type { Kit, Lifter } from './body.ts';

/** People of the three gyms as they look from close by. */
export type RegularId = 'hari' | 'tanvi' | 'harish' | 'vicky' | 'meenakshi' | 'bunty' | 'farah' | 'leela' | 'joseph';

const kit = (top: string, low: string, shoe: string, change: Partial<Kit> = {}): Kit => ({ top, low, shoe, sleeve: 0, leg: 0.95, ...change });

const LOOKS: Record<RegularId, { look: Partial<Look>; build: BuildId; kit: Kit }> = {
  hari: { look: { skin: 2, hair: 'receding', hairColor: 5, face: 'handlebar', height: 1 }, build: 'sturdy', kit: kit('#d8cfbd', '#4a4038', '#2a2326', { sleeve: 0.3 }) },
  tanvi: { look: { skin: 4, hair: 'tied', hairColor: 0, height: 1 }, build: 'fit', kit: kit('#e2701f', '#2b2e3a', '#f2ece4', { sleeve: 0.3 }) },
  harish: { look: { skin: 1, hair: 'crop', face: 'moustache', height: 2 }, build: 'regular', kit: kit('#33506e', '#232a36', '#17131a', { sleeve: 0.4 }) },
  vicky: { look: { skin: 5, hair: 'quiff', hairColor: 2, face: 'stubble', height: 2 }, build: 'athletic', kit: kit('#1d1b22', '#7a7f8a', '#f2ece4', { leg: 0.6 }) },
  meenakshi: { look: { skin: 3, hair: 'tied', hairColor: 5, glasses: 'round', height: 0 }, build: 'soft', kit: kit('#e9e2d2', '#7a3f6a', '#f2ece4', { sleeve: 0.45 }) },
  bunty: { look: { skin: 4, hair: 'crop', face: 'full', height: 2 }, build: 'big', kit: kit('#c9503c', '#33333c', '#2a2326', { sleeve: 0.3 }) },
  farah: { look: { skin: 5, hair: 'tied', hairColor: 1, height: 1 }, build: 'fit', kit: kit('#3f8f8a', '#26303f', '#f2ece4', { sleeve: 0.95 }) },
  leela: { look: { skin: 2, hair: 'long', height: 1 }, build: 'lean', kit: kit('#7fb8a8', '#33506e', '#f2ece4', { sleeve: 0.45 }) },
  joseph: { look: { skin: 0, hair: 'crop', height: 2 }, build: 'sturdy', kit: kit('#f4efe4', '#5a5f66', '#2a2326', { sleeve: 0.3 }) },
};

export function regular(id: RegularId): Lifter {
  const { look, build, kit: worn } = LOOKS[id];
  return { sitter: sitterOf({ look: { ...initialLook(), ...look }, build, outfit: 'casual', tight: false }), kit: worn };
}

/** Himself, in the vest he wears under everything. */
export const inVest = (figure: Figure): Lifter => ({ sitter: sitterOf(figure), kit: kit(clothesOf({ ...figure, outfit: 'casual' }).shirt, '#2b2e3a', '#c9503c') });
