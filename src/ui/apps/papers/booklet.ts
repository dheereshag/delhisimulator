import { cover, dataPage, stampPage, STAMPS_A_PAGE, visaPage } from '../../../game/art/passport/booklet.ts';
import { figureOf } from '../../../game/life/body.ts';
import { COUNTRIES, papersOf, passportAt, visaStatus } from '../../../game/life/papers.ts';
import { VISAS } from '../../../game/life/papers/visas.ts';
import type { Pix } from '../../../game/art/pix.ts';
import type { SimState } from '../../../game/types.ts';
import { el } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { picture, plain } from './kit.ts';

interface Page { draw: () => Pix; says: string; under?: string }

let at = 0;
let turned = false;

function pages(state: SimState): Page[] {
  const { number, issued, face, visas, stamps } = papersOf(state);
  const { name } = state.life.body;
  const stuck = COUNTRIES.filter(id => ['granted', 'expired'].includes(visaStatus(state, id)));
  const sheets = Array.from({ length: Math.max(1, Math.ceil((stamps.length + 1) / STAMPS_A_PAGE)) }, (_, i) => stamps.slice(i * STAMPS_A_PAGE, (i + 1) * STAMPS_A_PAGE));
  return [
    { draw: cover, says: 'The cover, navy blue with gold', under: 'Thirty-six pages. It still smells of the machine.' },
    { draw: () => dataPage({ name, number, issued, face: face ?? 'calm', figure: figureOf(state) }), says: `${name}, number ${number}, issued on day ${issued}`, under: 'Good for ten years. So is the photograph.' },
    ...stuck.map((id, i) => ({ draw: () => visaPage(id, name, visas[id]!.until, 4 + i), says: `Visa for ${VISAS[id].name}, until day ${visas[id]!.until}`, under: visaStatus(state, id) === 'expired' ? 'Ran out. It still looks good.' : undefined })),
    ...sheets.map((sheet, i) => ({ draw: () => stampPage(sheet, 4 + stuck.length + i), says: sheet.length ? sheet.map(({ place, day, way }) => `${way === 'in' ? 'Into' : 'Out of'} ${place}, day ${day}`).join('. ') : 'An empty page', under: sheet.length ? undefined : 'Empty. It is the good kind of empty.' })),
  ];
}

export function booklet({ state, refresh }: AppContext): HTMLElement {
  const where = passportAt(state);
  if (where) return el('div', 'booklet', el('p', '', `It lies in a drawer at the desk of ${VISAS[where].name}, until day ${papersOf(state).visas[where]!.day}. You keep touching the pocket.`));
  const all = pages(state);
  at = Math.min(at, all.length - 1);
  const go = (by: number) => (): void => {
    at += by;
    turned = true;
    refresh();
  };
  const back = plain('page:back', 'Back', go(-1));
  const next = plain('page:next', 'Turn', go(1));
  back.disabled = at === 0;
  next.disabled = at === all.length - 1;
  const { draw, says, under } = all[at];
  const canvas = picture(draw(), 2, says);
  canvas.classList.toggle('is-turned', turned);
  turned = false;
  return el('div', 'booklet', canvas, el('nav', '', back, `${at + 1} of ${all.length}`, next), under && el('p', '', under));
}
