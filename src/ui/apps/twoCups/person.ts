import { planName, slotsFor, whenText, mayNotAsk, mayNotWrite, NOTES, type NoteKind } from '../../../game/life/dating/diary.ts';
import { signs } from '../../../game/life/dating/feelings.ts';
import { KIND_IDS, kindOf, reason } from '../../../game/life/dating/kinds.ts';
import { womanOf } from '../../../game/life/dating/people.ts';
import { ahead, isSpecial, openSpecials, SPECIALS, unsaid } from '../../../game/life/dating/specials.ts';
import { bondOf, committed, datingOf, type WomanId } from '../../../game/life/dating/state.ts';
import { mayComeAlong } from '../../../game/life/dating/street.ts';
import { tripOf } from '../../../game/life/journey.ts';
import { rupees } from '../../../game/format.ts';
import type { SimState } from '../../../game/types.ts';
import { weekday } from '../../../game/calendar.ts';
import { el } from '../../dom.ts';
import { back, choice, press, stageText, table, type Context } from './parts.ts';

const SHOWN = 10;

export function thread(state: SimState, who: string): HTMLElement {
  const notes = datingOf(state).notes.filter(note => note.who === who).slice(-SHOWN);
  let day = 0;
  return el('div', 'cups-notes', ...notes.flatMap(note => {
    const date = note.day !== day && el('span', 'cups-day', note.day === state.day ? 'Today' : note.day === state.day - 1 ? 'Yesterday' : `${weekday(note.day)}, day ${note.day}`);
    day = note.day;
    return [date, el('p', note.mine ? 'is-mine' : '', note.text)];
  }));
}

/** What she has told him. It is worth reading before an evening. */
function remembered(state: SimState, id: WomanId): HTMLElement[] {
  const { told } = bondOf(state, id);
  const facts = womanOf(id).facts.filter(fact => told.includes(fact.id));
  return facts.length ? [el('h3', '', 'What she has told you'), el('ul', 'cups-signs', ...facts.map(({ note }) => el('li', '', note)))] : [];
}

function open(state: SimState, id: WomanId): HTMLElement[] {
  const { stage } = bondOf(state, id);
  if (!committed(stage) || stage === 'married') return [];
  const left = unsaid(state, womanOf(id));
  return left.length ? [el('h3', '', 'Not said yet'), el('ul', 'cups-signs', ...left.map(line => el('li', '', line)))] : [];
}

/** There is a ticket in his pocket. She may have the seat beside it. */
function journey({ state, run }: Context, id: WomanId): HTMLElement[] {
  if (mayComeAlong(state, id)) return [press('cups-pick', () => run('dating:along', id), ['Ask her to fly with you'])];
  return tripOf(state)?.companion === id ? [el('p', '', 'She has the seat next to yours on the plane.')] : [];
}

export function personPage(context: Context, id: WomanId): HTMLElement[] {
  const { state, run, go } = context;
  const woman = womanOf(id);
  const bond = bondOf(state, id);
  const why = mayNotAsk(state, id);
  const hush = mayNotWrite(state, id);
  const hint = ahead(state, id);
  const { goal: { title, steps } } = woman;
  return [
    back('Everybody', { at: 'people' }, context),
    el('div', '', el('h2', '', `${woman.name}, ${woman.age}`), el('div', '', `${woman.job}. ${stageText(state, id)}.`)), el('p', '', woman.about),
    table(state, id),
    el('ul', 'cups-signs', ...signs(bond, woman.name).map(sign => el('li', '', sign))),
    press('cups-main', () => go({ at: 'ask', id }), [why ?? (bond.quarrel ? 'Ask to see her' : 'Ask her out')], !!why),
    ...(hint ? [el('p', '', hint + '.')] : []),
    ...journey(context, id),
    el('h3', '', 'Messages'),
    thread(state, id),
    el('div', 'cups-row', ...(Object.keys(NOTES) as NoteKind[]).map(kind => press('cups-pick', () => run('dating:write', `${id}|${kind}`), [NOTES[kind].label], !!hush))),
    ...(hush ? [el('p', '', hush)] : []),
    el('h3', '', title),
    el('p', '', bond.goal ? `Week ${bond.goal} of ${steps.length}. ${steps[bond.goal - 1]}` : 'She has only just started.'),
    ...remembered(state, id), ...open(state, id),
  ];
}

const price = (cash: number): string => cash ? rupees(-cash) : 'Free';

export function askPage(context: Context, id: WomanId): HTMLElement[] {
  const { state, go } = context;
  const { dates } = bondOf(state, id);
  const special = openSpecials(state, id).map(kind => choice(SPECIALS[kind].icon, SPECIALS[kind].name, `${SPECIALS[kind].about} · ${price(SPECIALS[kind].cash)}`, () => go({ at: 'when', id, kind })));
  const quarrel = !!bondOf(state, id).quarrel;
  const usual = quarrel ? [] : KIND_IDS.filter(kind => (kindOf(kind).after ?? 0) <= dates).map(kind => {
    const { icon: picture, name, about, cash } = kindOf(kind);
    const none = !slotsFor(state, kind).length;
    return choice(picture, `${name} · ${price(cash)}`, none ? reason(state, kind) : about, () => go({ at: 'when', id, kind }), none);
  });
  const later = quarrel ? 0 : KIND_IDS.length - usual.length;
  return [
    back(womanOf(id).name, { at: 'person', id }, context),
    el('h2', '', 'What shall we do?'),
    ...(special.length ? [el('h3', '', 'Between the two of you'), ...special, ...(quarrel ? [] : [el('h3', '', 'Going out')])] : []), ...usual,
    ...(later ? [el('p', '', `${later} bigger ideas can wait until you know each other better.`)] : []),
  ];
}

export function whenPage(context: Context, id: WomanId, kind: string): HTMLElement[] {
  const { state, run, go } = context;
  const { about } = isSpecial(kind) ? SPECIALS[kind] : kindOf(kind);
  return [
    back('Something else', { at: 'ask', id }, context),
    el('h2', '', planName(kind)), el('p', '', about + '.'),
    el('h3', '', 'When?'),
    ...slotsFor(state, kind).map(slot => press('cups-pick', () => {
      go({ at: 'person', id });
      run('dating:ask', `${id}|${kind}|${slot.day}|${slot.minute}`);
    }, [whenText(state.day, slot).replace(/^./, first => first.toUpperCase())])),
    el('p', '', 'She will answer when she has looked at her week. Being on time is noticed.'),
  ];
}
