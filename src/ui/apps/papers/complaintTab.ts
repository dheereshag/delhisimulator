import { choicesFor, FACT_LABELS, FACTS, QUESTION_PRICE, QUESTIONS, reportable, running, STRONG, type Fact } from '../../../game/life/papers/complaints.ts';
import { OFFICES, type OfficeId } from '../../../game/life/papers/offices.ts';
import { papersOf, type Complaint } from '../../../game/life/papers.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { act, keyed, note, title } from './kit.ts';

let writing: OfficeId | null = null;
let given: Partial<Record<Fact, string>> = {};
/** What came back to a question that was too long or too loud. */
let reply = '';

function fact(office: OfficeId, id: Fact, refresh: () => void): HTMLElement {
  return el('fieldset', '', el('legend', '', FACT_LABELS[id]), ...choicesFor(office, id).map((words, i) => {
    const input = keyed(`fact:${id}:${i}`, el('input'));
    Object.assign(input, { type: 'radio', name: `fact-${id}`, checked: given[id] === words });
    input.addEventListener('change', () => {
      given = { ...given, [id]: words };
      refresh();
    });
    return el('label', '', input, words);
  }));
}

function form(office: OfficeId, { run, refresh }: AppContext): HTMLElement {
  const complete = FACTS.every(id => given[id]);
  const stop = (): void => {
    writing = null;
    given = {};
  };
  return el('section', 'facts', title('Written complaint'), note(`They have to read it if ${STRONG} of the 4 are right. It was all on a nameplate, over a window, on the clock and on the slip.`),
    ...FACTS.map(id => fact(office, id, refresh)),
    act({ key: 'send', label: 'Send it', note: complete ? 'An answer comes tomorrow' : 'All four, please', main: true, disabled: !complete, run: () => {
      const answers = FACTS.map(id => given[id]).join('|');
      stop();
      run('papers:complain', `${office}|${answers}`);
    } }),
    act({ key: 'tear', label: 'Tear it up', run: () => { stop(); refresh(); } }));
}

const STANDS: Record<Complaint['step'], string> = {
  filed: 'Sent. It has a number, and the number has a stamp. The answer comes tomorrow.',
  resolved: '“Resolved.” Nothing has changed. That is how you know that it was resolved.',
  returned: 'Sent back. Too much of it was wrong.',
  reopened: 'Open again. Now one question in writing. By law somebody has to answer it.',
  asked: 'The question lies on somebody’s desk. It takes two days, most of them silence.',
  moved: 'A chair was heard moving. They ask you to come in, politely.',
  heard: 'Heard.',
};

function step(one: Complaint, { state, run, refresh }: AppContext): HTMLElement {
  const office = one.office as OfficeId;
  const { name, counter } = OFFICES[office];
  return el('section', '', title(`${name}, ${counter}`), note(STANDS[one.step]),
    one.step === 'resolved' && act({ key: `reopen:${office}`, label: 'Open it again', main: true, run: () => run('papers:reopen', office) }),
    ...(one.step === 'reopened' ? QUESTIONS.map(({ id, text, reply: words, works }) => act({
      key: `ask:${id}`, label: `“${text}”`, note: `${rupees(QUESTION_PRICE)}, in writing`, disabled: state.balanceInr < QUESTION_PRICE,
      run: () => {
        reply = works ? '' : words;
        run('papers:question', `${office}|${id}`);
        refresh();
      },
    })) : []),
    one.step === 'reopened' && reply && note(`The answer: “${reply}”`));
}

export function complaintTab(context: AppContext): HTMLElement {
  const { state, refresh } = context;
  const open = reportable(state);
  if (writing && open.includes(writing)) return form(writing, context);
  const going = running(state);
  const heard = papersOf(state).complaints.filter(({ step: at }) => at === 'heard');
  return el('div', '', ...going.map(one => step(one, context)),
    title('Somebody mentioned money'),
    note(open.length ? 'Whoever hinted at it in the last seven days can be written about. It takes most of a week.' : 'Nobody in the last seven days. This page waits.'),
    ...open.map(office => act({ key: `write:${office}`, label: `Write about ${OFFICES[office].name}`, note: OFFICES[office].counter, run: () => { writing = office; refresh(); } })),
    heard.length > 0 && title('Heard'), ...heard.map(({ office, day }) => note(`${OFFICES[office as OfficeId].name}, day ${day}. Correct ever since, or for four weeks.`)));
}
