import { Pix } from '../../../game/art/pix.ts';
import { POSTERS } from '../../../game/art/passport/worldwide.ts';
import { COUNTRIES, holds, issued, papersOf, visaStatus, type Country } from '../../../game/life/papers.ts';
import { expected } from '../../../game/life/papers/folder.ts';
import { applyProblem, costOf, planOf, planProblem, requirements, VISAS } from '../../../game/life/papers/visas.ts';
import type { SimState } from '../../../game/types.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { act, note, picture, plain, title } from './kit.ts';

let chosen: Country | null = null;

function poster(country: Country, scale: number): HTMLCanvasElement {
  const pix = new Pix(48, 44);
  POSTERS[country](pix, 0, 0);
  return picture(pix, scale, '');
}

function standing(state: SimState, country: Country): string {
  const visa = papersOf(state).visas[country];
  switch (visaStatus(state, country)) {
    case 'waiting': return `They are reading it until day ${visa!.day}`;
    case 'granted': return `Good until day ${visa!.until}`;
    case 'expired': return 'Ran out';
    case 'refused': return `Refused on day ${visa!.day}`;
    default: return `${rupees(costOf(country))}, ${VISAS[country].days} ${VISAS[country].days === 1 ? 'day' : 'days'}`;
  }
}

function desks(state: SimState, refresh: () => void): HTMLElement {
  return el('div', '', title('Five desks on a carpet'),
    note(issued(state) ? 'Worldwide Visa Lounge, beside the Permit House. 9:30 to 6, not on Sundays.' : 'They want to see a passport first. You can already read what else they want.'),
    ...COUNTRIES.map(id => {
      const button = plain(`visa:${id}`, '', () => { chosen = id; refresh(); }, 'desk');
      button.append(poster(id, 1), el('strong', '', VISAS[id].name), el('span', 'papers-note', standing(state, id)));
      return button;
    }));
}

/** Where he says that he will sleep. Somebody with a ruler reads this. */
function nights(country: Country, { state, run }: AppContext): HTMLElement {
  const { nights: count, stops } = VISAS[country];
  const plan = planOf(state, country);
  const problem = planProblem(state, country);
  return el('section', '', title('A bed for every night'),
    note(`The towns lie along one railway line, in this order: ${stops.map(({ name }) => name).join(', ')}. You can do one stop a day.`),
    el('ol', 'nights mt-1.5', ...Array.from({ length: count }, (_, night) => el('li', '', `Night ${night + 1}`, el('div', '', ...stops.map(({ name }, i) => {
      const button = plain(`night:${night}:${i}`, name, () => run('papers:night', `${country}|${night}|${i}`));
      button.setAttribute('aria-pressed', String(plan[night] === i));
      button.disabled = night > plan.length;
      return button;
    }))))),
    note(problem ?? 'Nobody with a ruler could object to this.'));
}

function details(country: Country, context: AppContext): HTMLElement {
  const { state, run, refresh } = context;
  const { name, manner, needs, insurance } = VISAS[country];
  const visa = papersOf(state).visas[country];
  const letter = expected(state, 'leave');
  return el('div', '',
    plain('visa:back', 'All five', () => { chosen = null; refresh(); }, 'mb-2 underline'),
    el('div', 'flex items-center gap-3', poster(country, 2), el('div', '', el('strong', 'text-base', name), note(`${manner}.`), note(standing(state, country)))),
    visa?.status === 'refused' && note(`“${visa.reason}”`),
    title('They want'),
    el('ul', 'needs', ...requirements(state, country).map(({ label, met, note: why }) => el('li', met ? 'is-met' : 'is-open', el('b', '', met ? '✓' : '!'), el('div', '', el('strong', '', label), why && el('div', 'papers-note', `${why.replace(/\.$/, '')}.`))))),
    insurance ? note(`${rupees(insurance)} of the price is an insurance for a leg.`) : null,
    needs.includes('interview') && note('They also want to talk. Five questions about the plan, the money and Mum, eight seconds for each. One may be wrong.'),
    needs.includes('leave') && !holds(state, 'leave') && act({ key: 'leave', label: 'Ask for a letter that wants you back', note: letter === null ? 'From work, or else from Mum. Tomorrow' : `Comes on day ${letter}`, disabled: letter !== null, run: () => run('papers:leave') }),
    needs.includes('plan') && nights(country, context),
    title('Then'), note(applyProblem(state, country) ?? 'Everything is there. The desk is at the Worldwide Visa Lounge.'));
}

export const visaTab = (context: AppContext): HTMLElement => chosen ? details(chosen, context) : desks(context.state, context.refresh);
