import type { Pix } from '../pix.ts';
import { FOOT, night, type Facade } from './facade.ts';
import { paintAvenue, paintEdges, paintGardens, paintGreens } from './ground.ts';
import { houseFronts } from './houses.ts';
import { FRONTS, SHEET, type FrontId } from './plan.ts';
import { shopFronts } from './shops.ts';

const FACADES: Record<FrontId, Facade> = { ...houseFronts, ...shopFronts };
export interface Sheets { day: Pix; lit: Pix }

function eachFront(p: Pix, paint: (front: Facade, w: number) => void): void {
  for (const [id, { x, w }] of Object.entries(FRONTS) as [FrontId, typeof FRONTS[FrontId]][]) {
    p.offset(x);
    paint(FACADES[id], w);
  }
  p.offset(0);
}

/** Soft shade at the foot of the houses, and the gardens between them. */
function between(p: Pix): void {
  p.rect(0, FOOT - 22, SHEET.w, 22, '#28523a');
  p.specks(0, FOOT - 24, SHEET.w, 22, ['#3a7048', '#1f4030', '#5f9657'], 5200, 3);
}

/** One job at a time, so that the city does not stop while the enclave is being swept. */
export const JOBS: readonly ((sheets: Sheets) => void)[] = [
  ({ day }) => paintGardens(day),
  ({ day }) => between(day),
  ({ day }) => paintAvenue(day),
  ({ day }) => eachFront(day, (front, w) => {
    day.rect(3, FOOT, w, 5, '#2c2b36', 0.25);
    front.draw(day);
  }),
  ({ day }) => paintGreens(day),
  ({ day }) => paintEdges(day),
  ({ lit }) => eachFront(lit, front => night(lit, front)),
];
