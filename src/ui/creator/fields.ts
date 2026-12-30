import { BUILDS, PASTS, STARTS, type Draft, type PastId, type StartId } from '../../game/life/body.ts';
import { FACES, GLASSES, HAIR, HAIR_COLORS, HEIGHTS, ids, NAME_LENGTH, FIRST_SHIRTS, SHIRTS, SKINS, tidyName, type Look } from '../../game/life/look.ts';
import { el } from '../dom.ts';
import type { Field } from './landlady.ts';

/** One line of the form. `refresh` shows the draft as it is, and `step` moves to the next or previous answer. */
export interface FormRow { field: Field; root: HTMLElement; focus: () => void; refresh: (draft: Draft) => void; step: (draft: Draft, by: number) => Draft }

type Change = (field: Field, change: (draft: Draft) => Draft) => void;

/** A question with a list of answers, by number. */
interface Question { field: Field; label: string; count: number; get: (draft: Draft) => number; set: (draft: Draft, index: number) => Draft }

const restyled = (draft: Draft, change: Partial<Look>): Draft => ({ ...draft, look: { ...draft.look, ...change } });
const numbered = (field: 'skin' | 'height' | 'hairColor' | 'shirt', label: string, count: number): Question =>
  ({ field, label, count, get: draft => draft.look[field], set: (draft, index) => restyled(draft, { [field]: index }) });
function named<K extends 'hair' | 'face' | 'glasses'>(field: K, label: string, options: readonly Look[K][]): Question {
  return { field, label, count: options.length, get: draft => options.indexOf(draft.look[field]), set: (draft, index) => restyled(draft, { [field]: options[index] }) };
}

const STARTING = Object.keys(STARTS) as StartId[];
const BEFORE = ids(PASTS) as PastId[];
const QUESTIONS = {
  skin: numbered('skin', 'Skin', SKINS.length),
  height: numbered('height', 'Height', HEIGHTS.length),
  hair: named('hair', 'Hair', ids(HAIR)),
  hairColor: numbered('hairColor', 'Hair colour', HAIR_COLORS.length),
  face: named('face', 'Face', ids(FACES)),
  glasses: named('glasses', 'Glasses', ids(GLASSES)),
  build: { field: 'build', label: 'Build', count: STARTING.length, get: ({ build }) => STARTING.indexOf(build), set: (draft, index) => ({ ...draft, build: STARTING[index] }) },
  shirt: numbered('shirt', 'Shirt', FIRST_SHIRTS),
  past: { field: 'past', label: 'Before Delhi', count: BEFORE.length, get: ({ past }) => BEFORE.indexOf(past), set: (draft, index) => ({ ...draft, past: BEFORE[index] }) },
} as const satisfies Partial<Record<Field, Question>>;

const stepOf = ({ get, set, count }: Question) => (draft: Draft, by: number): Draft => set(draft, (get(draft) + by + count) % count);

/** Any answer to every question, except for his name. */
export function shuffled(draft: Draft, roll: () => number = Math.random): Draft {
  return Object.values(QUESTIONS).reduce<Draft>((next, { set, count }) => set(next, Math.floor(roll() * count)), draft);
}

function line(label: string, id: string, control: HTMLElement): HTMLElement {
  const name = el('span', 'creator-label', label);
  name.id = id;
  control.setAttribute('aria-labelledby', id);
  return el('div', 'creator-line', name, control);
}

/** All answers side by side. The whole group is one stop for Tab. */
function choices(question: Question, change: Change, className: string, face: (index: number) => HTMLElement): FormRow {
  const { field, label, count, get, set } = question;
  const options = Array.from({ length: count }, (_, index) => {
    const option = face(index);
    option.setAttribute('role', 'radio');
    option.addEventListener('click', () => {
      // Safari leaves the focus where it was.
      option.focus();
      change(field, draft => set(draft, index));
    });
    return option;
  });
  const group = el('div', className, ...options);
  group.setAttribute('role', 'radiogroup');
  let chosen = 0;
  return {
    field, root: line(label, 'creator-' + field, group), step: stepOf(question),
    focus: () => options[chosen].focus(),
    refresh: draft => {
      const had = options.includes(document.activeElement as HTMLElement);
      chosen = get(draft);
      options.forEach((option, index) => {
        option.ariaChecked = String(index === chosen);
        option.tabIndex = index === chosen ? 0 : -1;
      });
      if (had) options[chosen].focus();
    },
  };
}

function choice(className: string, ...children: (Node | string)[]): HTMLButtonElement {
  const button = el('button', className, ...children);
  button.type = 'button';
  return button;
}

function swatch(color: string, name: string, number?: number): HTMLElement {
  const patch = el('i', 'creator-patch');
  patch.style.background = color;
  const button = choice('creator-swatch', patch, number ? el('span', '', String(number)) : '');
  button.ariaLabel = name;
  return button;
}

/** One answer at a time, with an arrow on either side for the mouse. */
function stepper(question: Question, change: Change, answer: (index: number) => string): FormRow {
  const { field, label, count, get } = question;
  const step = stepOf(question);
  const value = el('output', 'creator-value');
  const arrow = (by: number, sign: string): HTMLElement => {
    const button = choice('creator-arrow', sign);
    button.tabIndex = -1;
    button.ariaHidden = 'true';
    button.addEventListener('click', () => { change(field, draft => step(draft, by)); control.focus(); });
    return button;
  };
  const control = el('div', 'creator-stepper', arrow(-1, '‹'), value, arrow(1, '›'));
  control.tabIndex = 0;
  control.setAttribute('role', 'spinbutton');
  control.ariaValueMin = '1';
  control.ariaValueMax = String(count);
  return {
    field, root: line(label, 'creator-' + field, control), step, focus: () => control.focus(),
    refresh: draft => {
      value.textContent = answer(get(draft));
      control.ariaValueNow = String(get(draft) + 1);
      control.ariaValueText = value.textContent;
    },
  };
}

function nameRow(change: Change): FormRow {
  const input = el('input', 'creator-name');
  Object.assign(input, { maxLength: NAME_LENGTH, autocomplete: 'off', spellcheck: false, placeholder: 'Aman' });
  input.addEventListener('input', () => change('name', draft => ({ ...draft, name: tidyName(input.value) })));
  return {
    field: 'name', root: line('Name', 'creator-name', input), step: draft => draft,
    focus: () => { input.focus(); input.select(); },
    refresh: ({ name }) => { if (input.value !== name) input.value = name; },
  };
}

function past(index: number): HTMLElement {
  const { label, effect } = PASTS[BEFORE[index]];
  return choice('creator-past', el('i', 'creator-tick'), el('span', '', label, el('small', '', effect)));
}

const values = <T extends object>(table: T): T[keyof T][] => Object.values(table);

/** The whole form, in the order she reads it out. */
export function formRows(change: Change): FormRow[] {
  return [
    nameRow(change),
    choices(QUESTIONS.skin, change, 'creator-swatches', index => swatch(SKINS[index], `Skin tone ${index + 1}`, index + 1)),
    stepper(QUESTIONS.height, change, index => `${HEIGHTS[index].label}, ${HEIGHTS[index].metric}`),
    stepper(QUESTIONS.hair, change, index => values(HAIR)[index]),
    choices(QUESTIONS.hairColor, change, 'creator-swatches', index => swatch(HAIR_COLORS[index].color, HAIR_COLORS[index].label)),
    stepper(QUESTIONS.face, change, index => values(FACES)[index]),
    stepper(QUESTIONS.glasses, change, index => values(GLASSES)[index]),
    stepper(QUESTIONS.build, change, index => BUILDS[STARTING[index]].label),
    choices(QUESTIONS.shirt, change, 'creator-swatches', index => swatch(SHIRTS[index].color, SHIRTS[index].label)),
    choices(QUESTIONS.past, change, 'creator-pasts', past),
  ];
}
