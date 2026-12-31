import { el } from '../dom.ts';

/** A button that keeps the focus when the sheet is drawn again. */
export function press(key: string, className: string, onClick: () => void, ...children: Parameters<typeof el>[2][]): HTMLButtonElement {
  const button = el('button', className, ...children);
  button.type = 'button';
  button.dataset.key = key;
  button.addEventListener('click', onClick);
  return button;
}
