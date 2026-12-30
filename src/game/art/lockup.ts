import type { Incident } from '../incidents.ts';
import type { Figure } from '../life/body.ts';
import { HERO, heroSprite } from './hero.ts';
import { people } from './people.ts';
import { Pix } from './pix.ts';

type Scene = Pick<Incident, 'days' | 'typed' | 'typing' | 'out'>;

const [WIDE, HIGH, FLOOR] = [160, 90, 72] as const;
const [FACING, RIGHT] = [0, 9] as const;
/** The sky in the small window. */
const sky = (minute: number): string => minute < 330 || minute >= 1140 ? '#27304f' : minute < 420 || minute >= 1050 ? '#d99a6c' : '#9caebf';

function room(p: Pix, days: number, minute: number): void {
  p.rect(0, 0, WIDE, HIGH, '#252631');
  p.box(4, 4, 152, 62, '#6d6a5f', '#8d8a7a', '#403837');
  p.rect(4, 43, 152, 22, '#4b615b');
  p.rect(4, 42, 152, 1, '#87917c');
  p.specks(4, 6, 152, 58, ['#34383b', '#978a77'], 300, 3, 0.4);
  p.rect(4, 66, 152, 20, '#584e46');
  for (let x = 3; x < WIDE; x += 16) p.line(x, 66, x - 12, 85, '#3f3832');
  p.box(14, 14, 23, 15, sky(minute), '#292c32', '#292c32');
  for (let x = 15; x <= 36; x += 5) p.rect(x, 15, 2, 14, '#2e3436');
  for (let i = 0; i < Math.min(days, 12); i++) p.line(43 + i * 3, 30, 42 + i * 3, 37, '#c6b99e');
}

function bench(p: Pix): void {
  p.box(10, 58, 38, 7, '#876844', '#c89965', '#3d3129');
  for (const x of [13, 42]) p.rect(x, 65, 3, 6, '#322d2d');
  p.rect(12, 56, 17, 4, '#695e79');
}

/** Two trays, a typewriter from before anybody was born, and a glass of tea that belongs to whoever types. */
function desk(p: Pix, typed: number): void {
  p.box(115, 69, 40, 5, '#8a6238', '#c18f56', '#4c3420');
  for (const x of [117, 150]) p.rect(x, 74, 3, 9, '#5d4128');
  p.box(133, 63, 13, 6, '#39424f', '#66748a', '#1f242d');
  p.rect(135, 59, 9, 4, '#f4ecd8');
  p.rect(136, 61, 6, 1, '#8b8577');
  p.rect(149, 64, 4, 5, '#c98a3e');
  for (let i = 0; i < 5 - typed; i++) p.rect(117, 67 - i * 2, 7, 1, i % 2 ? '#d8cba9' : '#f4ecd8');
}

function bars(p: Pix, open: boolean): void {
  for (let x = 6; x < (open ? 74 : 104); x += 12) p.rect(x, 5, 3, 76, '#191c25');
  p.box(4, 45, open ? 74 : 104, 4, '#21232a', '#414451', '#161820');
  p.rect(105, 5, 5, 76, '#171821');
  // An open door is seen from its edge.
  if (open) p.box(76, 5, 5, 76, '#2a2d38', '#4b4f5e', '#161820');
  else p.box(102, 47, 9, 6, '#bc8a47', '#e4b96e', '#78512c');
}

function sign(p: Pix): void {
  p.box(43, 8, 62, 11, '#252631', '#a8a08a', '#16151c');
  p.text(47, 11, 'POLICE LOCKUP', '#f2c879');
}

function stand(p: Pix, figure: Figure, x: number, frame: number = FACING): void {
  p.offset(x, FLOOR - HERO.h);
  heroSprite(figure).draw(p, frame);
  p.offset(0);
}

function officer(p: Pix, x: number, frame: number): void {
  p.offset(x, 52);
  people['person-police'].draw(p, frame);
  p.offset(0);
}

/** Whoever types sits at the desk. The officer tries out the bench meanwhile, because it is free. */
export function drawLockup(canvas: HTMLCanvasElement, figure: Figure, { days, typed, typing, out }: Scene, minute: number): void {
  const p = new Pix(WIDE, HIGH);
  room(p, days, minute);
  bench(p);
  if (!typing) officer(p, 128, 6);
  else {
    officer(p, 28, FACING);
    stand(p, figure, 122);
  }
  desk(p, typed);
  if (!typing && !out) stand(p, figure, 63);
  bars(p, typing || out !== null);
  sign(p);
  if (out) stand(p, figure, 86, RIGHT);
  canvas.width = p.w;
  canvas.height = p.h;
  canvas.getContext('2d')!.putImageData(new ImageData(p.data, p.w, p.h), 0, 0);
}
