import { owns, type ItemId } from '../flat.ts';
import type { SimState } from '../../types.ts';

/** The back of the tempo, in squares. Things may stand next to each other but not on each other. */
export const BED = { w: 9, h: 5 } as const;

type Kind = 'soft' | 'heavy' | 'fragile' | 'plain';
export interface Piece { id: string; name: string; w: number; h: number; kind: Kind; color: string }
export interface Placed { piece: Piece; x: number; y: number; turned: boolean }

const ALWAYS: readonly Piece[] = [
  { id: 'mattress', name: 'The mattress', w: 3, h: 2, kind: 'soft', color: '#8fb0c8' },
  { id: 'trunk', name: 'The trunk', w: 2, h: 1, kind: 'heavy', color: '#4f6d8a' },
  { id: 'clothes', name: 'Clothes, in a bedsheet', w: 1, h: 2, kind: 'soft', color: '#d98a8a' },
  { id: 'cups', name: 'Cups, in newspaper', w: 1, h: 1, kind: 'fragile', color: '#f0e6d0' },
  { id: 'god', name: 'The small shelf from Mum', w: 1, h: 1, kind: 'fragile', color: '#e8b13a' },
];
const BOUGHT: ReadonlyArray<Piece & { id: ItemId }> = [
  { id: 'fridge', name: 'The fridge', w: 2, h: 2, kind: 'heavy', color: '#c4453a' },
  { id: 'cooler', name: 'The cooler', w: 2, h: 2, kind: 'heavy', color: '#b9c4c8' },
  { id: 'beanbag', name: 'The beanbag', w: 2, h: 2, kind: 'soft', color: '#3f8f88' },
  { id: 'guitar', name: 'The guitar', w: 3, h: 1, kind: 'fragile', color: '#d8934a' },
  { id: 'bookshelf', name: 'The bookshelf', w: 3, h: 1, kind: 'heavy', color: '#8a5a3c' },
  { id: 'desk', name: 'The desk', w: 3, h: 1, kind: 'plain', color: '#b98556' },
  { id: 'tv', name: 'The television', w: 2, h: 1, kind: 'fragile', color: '#30333f' },
  { id: 'plant', name: 'The plant, who knows', w: 1, h: 1, kind: 'fragile', color: '#6fa85a' },
];

/** Large things first, as the driver says, who has seen it done the other way. */
export const cargo = (state: SimState): Piece[] => [...ALWAYS, ...BOUGHT.filter(({ id }) => owns(state, id))].sort((a, b) => b.w * b.h - a.w * a.h);

export const sizeOf = ({ piece: { w, h }, turned }: Pick<Placed, 'piece' | 'turned'>): { w: number; h: number } => turned ? { w: h, h: w } : { w, h };

const covers = (one: Placed, x: number, y: number): boolean => {
  const { w, h } = sizeOf(one);
  return x >= one.x && x < one.x + w && y >= one.y && y < one.y + h;
};

export function fits(load: readonly Placed[], one: Placed): boolean {
  const { w, h } = sizeOf(one);
  if (one.x < 0 || one.y < 0 || one.x + w > BED.w || one.y + h > BED.h) return false;
  for (let y = one.y; y < one.y + h; y++) for (let x = one.x; x < one.x + w; x++) if (load.some(other => covers(other, x, y))) return false;
  return true;
}

function touching(load: readonly Placed[], one: Placed): Placed[] {
  const { w, h } = sizeOf(one);
  return load.filter(other => {
    if (other === one) return false;
    const { w: ow, h: oh } = sizeOf(other);
    const across = other.x < one.x + w && one.x < other.x + ow;
    const down = other.y < one.y + h && one.y < other.y + oh;
    return (across && (other.y === one.y + h || one.y === other.y + oh)) || (down && (other.x === one.x + w || one.x === other.x + ow));
  });
}

export type Worry = 'safe' | 'loose' | 'squeezed';
/** What will happen to something fragile at the first pothole. */
export function worry(load: readonly Placed[], one: Placed): Worry {
  const beside = touching(load, one).map(({ piece }) => piece.kind);
  return beside.includes('soft') ? 'safe' : beside.includes('heavy') ? 'squeezed' : 'loose';
}

const COSTS: Record<Worry, number> = { safe: 0, loose: 0.1, squeezed: 0.2 };
/** How well it is packed, 0 to 1. */
export function careOf(load: readonly Placed[]): number {
  const cost = load.filter(({ piece }) => piece.kind === 'fragile').reduce((sum, one) => sum + COSTS[worry(load, one)], 0);
  return Math.max(0, Math.round((1 - cost) * 100) / 100);
}

/** The tempo, its driver and his opinions; and what a second trip costs for each thing that did not fit. */
export const TEMPO = { price: 600, again: 150, minutes: 45 } as const;

const DEAR = ['the cup from your first office', 'the framed photograph of the goat', 'the lamp that only you could switch on', 'the clay horse that Guddi made', 'the plate with the blue bird, from home'] as const;
/** One thing always breaks. It is never the ugly one. */
export const breaks = ({ day }: SimState): string => DEAR[day % DEAR.length];
