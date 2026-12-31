import { farmOf, holds } from '../../../game/life/farm.ts';
import { deedStep, FIELD_IDS, FOR_SALE, type DeedStep, type FieldId } from '../../../game/life/farm/acres.ts';
import { CLASHES, PAPERS, plotAt, plotStep, type PlotStep } from '../../../game/life/farm/plot.ts';
import { agendaOf } from '../../../game/systems/country/agenda.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { note, press } from './kit.ts';

const LABELS = PAPERS[0].lines.map(([label]) => label);
/** What the last wrong guess was, until the next one. */
let agrees = '';

const STORY: Partial<Record<PlotStep, string>> = {
  papers: 'Three offices, one field. Press the two lines on which they do not agree.', accountant: 'Mahipal has to come out of the register, and Dharampal has to go in.', stone: 'The register is right. Now the ground has to be.', register: 'All three agree. That has not happened since 1961.', owner: 'Plot 214/2. Owner: you.',
};

function line(label: string, i: number, { state, run, refresh }: AppContext): HTMLElement {
  const found = farmOf(state).plot.marks.includes(label);
  const cells = PAPERS.map(({ lines }) => el('td', '', lines[i][1]));
  const button = press('mark:' + label, label, () => {
    agrees = label in CLASHES ? '' : label;
    run('farm:mark', label);
    refresh();
  });
  button.disabled = plotStep(state) !== 'papers' || found;
  return el('tr', found ? 'is-marked' : '', el('th', '', button), ...cells);
}

/** The deed, the register and the map, in the same room for the first time. */
function plotPapers(context: AppContext): HTMLElement {
  const { state } = context;
  if (!plotAt(state, 'papers')) return el('div', '', el('h2', '', 'Papers'), note('A field has papers. This one has three, in a tin box, under a bed that is not yours. Yet.'));
  const { marks } = farmOf(state).plot;
  const todo = agendaOf(state).plot;
  return el('div', '',
    el('h2', '', 'Plot 214/2', el('small', '', STORY[plotStep(state)] ?? '')),
    el('table', 'farm-papers', el('thead', '', el('tr', '', el('td'), ...PAPERS.map(({ title, year }) => el('th', '', title, el('small', '', year))))), el('tbody', '', ...LABELS.map((label, i) => line(label, i, context)))),
    ...marks.map(label => note(CLASHES[label])),
    agrees && plotStep(state) === 'papers' && note(`${agrees}: all three say the same. For once.`),
    todo && plotStep(state) !== 'papers' && note(`${todo.title}. ${todo.detail}.`));
}

// --- The other fields ---

const WHERE: Partial<Record<DeedStep, (id: FieldId) => string>> = {
  papers: () => 'Three papers. Press the line on which they do not agree.', office: () => 'Jagdish has to write it down, or the council takes the form. He is out Tue, Thu and Fri.',
  queue: () => 'The form is in the tray.', pay: id => `Everything agrees. ${rupees(FOR_SALE[id].price)}, to the owner.`,
};

function fieldLine(id: FieldId, i: number, { state, run, refresh }: AppContext): HTMLElement {
  const { papers, clash } = FOR_SALE[id];
  const [label] = papers[0].lines[i];
  const found = deedStep(state, id) !== 'papers' && clash[0] === label;
  const button = press(`deed:${id}:${label}`, label, () => {
    agrees = clash[0] === label ? '' : label;
    run('farm:deed', `${id}:${label}`);
    refresh();
  });
  button.disabled = deedStep(state, id) !== 'papers';
  return el('tr', found ? 'is-marked' : '', el('th', '', button), ...papers.map(({ lines }) => el('td', '', lines[i][1])));
}

function fieldPapers(context: AppContext, id: FieldId): HTMLElement[] {
  const { state } = context;
  const { name, number, papers, clash, about, price } = FOR_SALE[id];
  const step = deedStep(state, id);
  const heading = el('h3', '', `${name}, No. ${number}`, el('small', '', holds(state, id) ? 'Yours.' : step === 'untold' ? `${rupees(price)}. ${about}.` : WHERE[step]?.(id) ?? ''));
  if (step === 'untold' || holds(state, id)) return [heading];
  const table = el('table', 'farm-papers', el('thead', '', el('tr', '', el('td'), ...papers.map(({ title, year }) => el('th', '', title, el('small', '', year))))), el('tbody', '', ...papers[0].lines.map((_, i) => fieldLine(id, i, context))));
  return [heading, table, step === 'papers' ? (agrees ? note(`${agrees}: all three say the same.`) : null) : note(clash[1])].filter(each => each !== null);
}

/** The plot with the house on it, and whatever else is for sale round the village. */
export function deedsPage(context: AppContext): HTMLElement {
  const { state } = context;
  const page = plotPapers(context);
  if (plotAt(state, 'tenant')) page.append(...FIELD_IDS.flatMap(id => fieldPapers(context, id)));
  return page;
}
