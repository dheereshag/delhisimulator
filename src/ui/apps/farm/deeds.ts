import { farmOf } from '../../../game/life/farm.ts';
import { CLASHES, PAPERS, plotAt, plotStep, type PlotStep } from '../../../game/life/farm/plot.ts';
import { agendaOf } from '../../../game/systems/country/agenda.ts';
import { el } from '../../dom.ts';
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
export function deedsPage(context: AppContext): HTMLElement {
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
