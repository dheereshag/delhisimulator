import { PAGES, pageById, type Page } from '../../game/life/flat/pages.ts';
import { readToday } from '../../game/life/flat/pastimes.ts';
import { el } from '../dom.ts';
import { press } from './press.ts';
import type { Build } from './sheet.ts';

const SPINES = ['#b54a43', '#355f86', '#d8a13f', '#4a7a4c', '#7a4a7a', '#c9773a', '#2f6a6a', '#8a3540', '#5a6a9a', '#a8883e', '#6a4a34', '#3f7f8a'] as const;
const INK_ON = ['#fff8e7', '#fff8e7', '#2a1c1a', '#fff8e7', '#fff8e7', '#2a1c1a', '#fff8e7', '#fff8e7', '#fff8e7', '#2a1c1a', '#fff8e7', '#fff8e7'] as const;

/** A dozen books, one page each. */
export const books: Build = (context) => {
  let open: Page | null = null;
  let learnt = false;

  function read(page: Page): void {
    const state = context.state();
    learnt = !state.life.flat.pages.includes(page.id) && !readToday(state);
    open = page;
    context.run('home:read', page.id);
    context.refresh();
  }

  function spine(page: Page, i: number): HTMLElement {
    const known = context.state().life.flat.pages.includes(page.id);
    const book = press(page.id, 'spine' + (known ? ' is-read' : ''), () => read(page), el('span', '', page.book));
    book.style.setProperty('--cloth', SPINES[i]);
    book.style.color = INK_ON[i];
    book.style.height = `${218 + (i * 37) % 44}px`;
    book.setAttribute('aria-label', page.book + (known ? ', read' : ''));
    return book;
  }

  const shelf = (): HTMLElement[] => {
    const { pages } = context.state().life.flat;
    return [el('div', 'spines', ...PAGES.map(spine)),
      el('p', 'shelf-note', pages.length === PAGES.length ? 'All twelve. Now for the second reading, which is where the money is.' : readToday(context.state())
        ? 'One page a day goes in. The rest is for pleasure.' : `${pages.length} of ${PAGES.length} read. A new page a day makes you a little smarter.`)];
  };

  const spread = ({ book, by, title, words }: Page): HTMLElement[] => [
    el('div', 'spread', el('div', 'leaf is-left', el('h2', '', book), el('p', '', by), learnt && el('p', 'leaf-note', 'Something new went in. Smarts +9')),
      el('div', 'leaf', el('h3', '', title), ...words.map(text => el('p', '', text)))),
    press('shelf', 'leaf-back', () => {
      open = null;
      context.refresh();
    }, 'Put it back'),
  ];

  return { label: 'Bookshelf', look: 'books', render: () => open ? spread(pageById(open.id)!) : shelf() };
};
