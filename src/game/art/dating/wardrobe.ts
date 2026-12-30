import { seasonOf } from '../../calendar.ts';
import type { WomanId } from '../../life/dating/state.ts';
import { SKINS, type HairId } from '../../life/look.ts';

/** What the evening asks for. Work is how he met her, and how she looks on the street. */
export type Occasion = 'work' | 'out' | 'fancy' | 'bride';
export type Wrap = 'none' | 'scarf' | 'shawl' | 'jacket' | 'sari' | 'headphones' | 'strap' | 'badge';
export interface Clothes { top: string; trim: string; bottom: string; wrap: Wrap; wrapColor: string; hat?: 'helmet' | 'cap'; earrings?: string }

export interface Appearance { skin: string; hair: Extract<HairId, 'long' | 'tied' | 'curls' | 'waves'>; hairColor: number; glasses: 'none' | 'round'; braid?: boolean; clothes: Record<'work' | 'warm' | 'cold' | 'fancy' | 'bride', Clothes> }

const wear = (top: string, trim: string, bottom: string, wrap: Wrap = 'none', wrapColor = trim, more: Partial<Clothes> = {}): Clothes => ({ top, trim, bottom, wrap, wrapColor, ...more });
const gold = { earrings: '#f0c04a' } as const;

export const APPEARANCE: Readonly<Record<WomanId, Appearance>> = {
  anjali: { skin: SKINS[4], hair: 'tied', hairColor: 0, glasses: 'none', clothes: {
    work: wear('#2f4a7c', '#f0c04a', '#26365a', 'badge', '#f0c04a'), warm: wear('#2f9a94', '#f3e2b0', '#f1e6cf', 'scarf', '#f0a13c'), cold: wear('#8a3f52', '#e9c9b0', '#2f3540', 'shawl', '#d8a05a'),
    fancy: wear('#2c6f8f', '#e9c46a', '#2c6f8f', 'sari', '#e9c46a', gold), bride: wear('#a82a35', '#f0c04a', '#a82a35', 'sari', '#f0c04a', gold) } },
  samira: { skin: SKINS[2], hair: 'curls', hairColor: 1, glasses: 'none', clothes: {
    work: wear('#6f8a5c', '#dfe6cc', '#5a5240', 'jacket', '#dfe3da'), warm: wear('#e0b04c', '#fff1cf', '#4a5a70'), cold: wear('#4c6b58', '#cfd8b4', '#3f3a34', 'jacket', '#7a5a3c'),
    fancy: wear('#4f7f5a', '#f0d890', '#4f7f5a', 'sari', '#f0d890', gold), bride: wear('#8f2440', '#f0c04a', '#8f2440', 'sari', '#f0c04a', gold) } },
  ishita: { skin: SKINS[1], hair: 'tied', hairColor: 0, glasses: 'round', clothes: {
    work: wear('#e8e2d2', '#8a8272', '#4d5566', 'jacket', '#e8892c', { hat: 'helmet' }), warm: wear('#d8733c', '#ffe0b0', '#39455c', 'scarf', '#f3ead2'), cold: wear('#39608a', '#c9d8e4', '#2c3140', 'shawl', '#c9482f'),
    fancy: wear('#6a2f6e', '#e9c46a', '#6a2f6e', 'sari', '#e9c46a', gold), bride: wear('#b5382a', '#f3cf6a', '#b5382a', 'sari', '#f3cf6a', gold) } },
  noor: { skin: SKINS[6], hair: 'long', hairColor: 2, glasses: 'none', clothes: {
    work: wear('#3a4a6a', '#e9d8a8', '#5a4a3c', 'scarf', '#e8604f'), warm: wear('#e8705a', '#ffe2c4', '#f0e6d2', 'scarf', '#3f8f8a'), cold: wear('#5a3f74', '#e4cdea', '#33303c', 'shawl', '#d9a24a'),
    fancy: wear('#1f7a74', '#f3d98a', '#1f7a74', 'sari', '#f3d98a', gold), bride: wear('#a8263c', '#f3d06a', '#a8263c', 'sari', '#f3d06a', gold) } },
  priya: { skin: SKINS[3], hair: 'long', hairColor: 0, glasses: 'none', clothes: {
    work: wear('#b54a63', '#f0d0d6', '#2e2a38', 'headphones', '#f0ece2'), warm: wear('#7fb0c4', '#f4fafc', '#38415a', 'headphones', '#f0ece2'), cold: wear('#59606e', '#d8dde4', '#2e2a38', 'shawl', '#b54a63'),
    fancy: wear('#c25a86', '#f6dfa0', '#c25a86', 'sari', '#f6dfa0', gold), bride: wear('#b02a48', '#f0c04a', '#b02a48', 'sari', '#f0c04a', gold) } },
  kavya: { skin: SKINS[5], hair: 'waves', hairColor: 1, glasses: 'none', braid: true, clothes: {
    work: wear('#6a5aa8', '#dcd4f4', '#26242f', 'strap', '#30283a'), warm: wear('#4f8f5a', '#eaf3d2', '#d8cdb0', 'strap', '#30283a'), cold: wear('#7a4a34', '#e8c8a4', '#33303a', 'jacket', '#3f5a6a'),
    fancy: wear('#3a4f9a', '#f0d080', '#3a4f9a', 'sari', '#f0d080', gold), bride: wear('#a4303a', '#f0c860', '#a4303a', 'sari', '#f0c860', gold) } },
};

const COLD: readonly string[] = ['winter', 'smog'];
/** What she puts on for this, at this time of the year. */
export function clothesFor(id: WomanId, occasion: Occasion, day: number): Clothes {
  const { clothes } = APPEARANCE[id];
  return clothes[occasion === 'out' ? COLD.includes(seasonOf(day).id) ? 'cold' : 'warm' : occasion];
}
export const clothesKey = (id: WomanId, occasion: Occasion, day: number): string => `${id}-${occasion === 'out' ? COLD.includes(seasonOf(day).id) ? 'cold' : 'warm' : occasion}`;
