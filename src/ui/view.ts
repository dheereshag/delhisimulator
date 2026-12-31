import { chooseView, distinctViews, savedView, VIEWS, type ViewId } from '../game/view.ts';
import { button, el } from './dom.ts';

const here = (): ViewId[] => distinctViews(innerWidth, innerHeight, devicePixelRatio);

/** The distance in use. In a small window two of them may look the same. */
function current(views: readonly ViewId[]): ViewId {
  const saved = savedView();
  return views.includes(saved) ? saved : views.at(-1)!;
}

/** The next distance, and back to the closest after the furthest. Returns its name. */
export function stepView(): string {
  const views = here();
  const next = views[(views.indexOf(current(views)) + 1) % views.length];
  chooseView(next);
  return VIEWS[next].name;
}

/** Close, Normal, Far. The street behind the window moves at once. */
export function cameraRow(): HTMLElement {
  const views = here();
  const row = el('div', 'flex items-center gap-1.5', el('span', 'mr-1', 'Camera'));
  row.append(...views.map(id => {
    const choice = button(VIEWS[id].name, () => {
      chooseView(id);
      row.replaceWith(cameraRow());
    }, { primary: id === current(views), className: 'flex-1 text-center!' });
    choice.setAttribute('aria-pressed', String(id === current(views)));
    return choice;
  }));
  return row;
}
