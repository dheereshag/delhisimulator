import { el } from '../../dom.ts';

/** A button typed onto the form. */
export function press(label: string, note: string | null, onClick: () => void, { disabled = false, main = false } = {}): HTMLButtonElement {
  const button = el('button', `file-button ${main ? 'is-main' : ''}`, label, note && el('small', '', note));
  button.type = 'button';
  button.disabled = disabled;
  button.addEventListener('click', onClick);
  return button;
}

/** A question on the form with its answer in a box. */
export function choice<T extends string>(label: string, options: readonly (readonly [T, string])[], value: T, onChange: (value: T) => void): HTMLElement {
  const select = el('select', 'file-select', ...options.map(([id, text]) => {
    const option = el('option', '', text);
    option.value = id;
    return option;
  }));
  select.value = value;
  select.addEventListener('change', () => onChange(select.value as T));
  return el('label', 'file-field', el('span', '', label), select);
}

export const typed = (left: string, right: string): HTMLElement => el('div', 'file-line', el('span', '', left), el('span', '', right));
export const section = (title: string): HTMLElement => el('h3', 'file-head', title);
export const ink = (words: string): HTMLElement => el('p', 'file-ink', words);
