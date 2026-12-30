import { Patience } from '../game/patience.ts';

/** The keys that press whatever is highlighted. */
export const CHOOSING: ReadonlySet<string> = new Set(['KeyE', 'Enter', 'Space']);

/** Keeps the keys that choose away from a window that has just opened. See Patience for the rule. */
export function guardWindows(container: HTMLElement): () => void {
  const patience = new Patience();
  const opened = new MutationObserver(changes => {
    if (changes.some(({ target }) => (target as HTMLDialogElement).open)) patience.ask(performance.now());
  });
  const onKey = (event: KeyboardEvent): void => {
    const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
    if (!CHOOSING.has(event.code) || typing || !container.querySelector('dialog[open]')) return;
    if (patience.hears(performance.now())) return;
    event.stopImmediatePropagation();
    event.preventDefault();
  };
  opened.observe(container, { subtree: true, attributeFilter: ['open'] });
  addEventListener('keydown', onKey, true);
  return () => {
    opened.disconnect();
    removeEventListener('keydown', onKey, true);
  };
}

/** E, Enter and Space all press the button he is on, once for each press. True when the key was meant for a button. */
export function pressFocused({ code, repeat, metaKey, ctrlKey, altKey }: KeyboardEvent): boolean {
  const focused = document.activeElement;
  if (!CHOOSING.has(code) || metaKey || ctrlKey || altKey || !(focused instanceof HTMLButtonElement)) return false;
  if (!repeat) focused.click();
  return true;
}
