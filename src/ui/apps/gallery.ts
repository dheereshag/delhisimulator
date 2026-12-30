import { render } from '../../game/art/pix.ts';
import { postcards } from '../../game/art/trips/postcards.ts';
import { LAND_IDS, LANDS } from '../../game/life/abroad/places.ts';
import { abroadIn, visits } from '../../game/life/journey.ts';
import { starsIn, SUBJECTS, type Subject } from '../../game/life/outings/album.ts';
import { TRIP_IDS, TRIPS, type TripId } from '../../game/life/outings/places.ts';
import { loadPrint } from '../../game/life/outings/prints.ts';
import { canHang, HANGS, sellable, SOUVENIRS } from '../../game/life/outings/wares.ts';
import { friendOf } from '../../game/life/social.ts';
import { formatClock } from '../../game/simulation.ts';
import type { SimState } from '../../game/types.ts';
import { el, icon } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';

type Page = 'photographs' | 'things';
const PAGES: readonly (readonly ['home' | TripId, string])[] = [['home', 'Our side of the city'], ...TRIP_IDS.map(id => [id, TRIPS[id].name] as const)];
/** Another country gets its pages once he has been there. */
const pagesOf = (state: SimState): readonly (readonly [Subject['page'], string])[] =>
  [...PAGES, ...LAND_IDS.filter(id => abroadIn(state) === LANDS[id].country || visits(state, LANDS[id].country)).map(id => [id, LANDS[id].name] as const)];

let page: Page = 'photographs';
let opened: string | null = null;
/** Pictures as they come out of the drawer. The key changes with every better one. */
const prints = new Map<string, string | null>();
const cards = new Map<TripId, string>();

function print({ life: { outings: { film, album } } }: SimState, id: string, refresh: () => void): string | null {
  const { day, minute } = album[id];
  const key = [film, id, day, minute].join();
  const known = prints.get(key);
  if (known !== undefined) return known;
  prints.set(key, null);
  void loadPrint(film, id).then((picture) => {
    prints.set(key, picture);
    if (picture) refresh();
  });
  return null;
}

function cardUrl(id: TripId): string {
  const known = cards.get(id);
  if (known) return known;
  const { w, h, data } = render(postcards[id]);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  canvas.getContext('2d')!.putImageData(new ImageData(data, w, h), 0, 0);
  const url = canvas.toDataURL();
  cards.set(id, url);
  return url;
}

function press(className: string, run: () => void, ...children: Parameters<typeof el>[2][]): HTMLButtonElement {
  const button = el('button', className, ...children);
  button.type = 'button';
  button.addEventListener('click', run);
  return button;
}

function stars(count: number): HTMLElement {
  const row = el('span', 'album-stars', el('b', '', '★'.repeat(count)), '★'.repeat(5 - count));
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${count} of 5 stars`);
  return row;
}

function photograph(url: string | null, name: string): HTMLElement {
  if (!url) return el('span', 'album-dark');
  const image = el('img', 'album-photo');
  image.src = url;
  image.alt = name;
  return image;
}

// --- Photographs ---

function slot(subject: Subject, { state, refresh }: AppContext): HTMLElement {
  const { id, name, hint } = subject;
  const shot = state.life.outings.album[id];
  if (!shot) return el('li', 'album-empty', el('b', '', name), hint);
  return el('li', '', press('album-print', () => {
    opened = id;
    refresh();
  }, photograph(print(state, id, refresh), name), el('span', 'album-name', name), stars(shot.stars)));
}

function album(context: AppContext): HTMLElement {
  const { state } = context;
  const taken = Object.keys(state.life.outings.album).length;
  return el('div', 'album-pages',
    el('p', 'album-count', taken ? `${taken} of ${SUBJECTS.filter(({ page }) => pagesOf(state).some(([id]) => id === page)).length} subjects, ${starsIn(state)} stars` : 'Empty. Delhi is outside, and it is holding still for nobody.'),
    ...pagesOf(state).map(([id, name]) => el('section', '', el('h3', '', name), el('ul', 'album-grid', ...SUBJECTS.filter(subject => subject.page === id).map(subject => slot(subject, context))))));
}

function table({ state, run }: AppContext, id: string): HTMLElement | null {
  if (!friendOf(state, 'kavya').met) return null;
  const { sold, hanging } = state.life.outings;
  if (sold.includes(id)) return el('p', 'album-note', 'Sold from Kavya’s table. It hangs in a stranger’s kitchen now.');
  if (hanging.includes(id)) return el('p', 'album-note', 'On Kavya’s table until Sunday.');
  if (!sellable(state).includes(id)) return el('p', 'album-note', 'Kavya takes nothing below four stars. She says that it is nothing personal, twice.');
  if (!canHang(state)) return el('p', 'album-note', `Kavya’s table is full. She hangs ${HANGS} a week.`);
  return press('album-button', () => run('trips:hang', id), 'Give Kavya a print to sell');
}

function closeUp(context: AppContext, id: string): HTMLElement {
  const { state, refresh } = context;
  const { name, hint } = SUBJECTS.find(subject => subject.id === id)!;
  const shot = state.life.outings.album[id];
  return el('div', 'album-close',
    press('album-button', () => {
      opened = null;
      refresh();
    }, 'Back to the album'),
    el('figure', 'album-print', photograph(print(state, id, refresh), name), el('figcaption', 'album-name', name), stars(shot.stars)),
    el('p', 'album-note', `Day ${shot.day}, ${formatClock(shot.minute)}. ${shot.stars === 5 ? 'There is nothing to add.' : hint}`),
    table(context, id));
}

// --- Cards and souvenirs ---

function things({ state }: AppContext): HTMLElement {
  const { postcards: owned, souvenirs, posted } = state.life.outings;
  const card = (id: TripId): HTMLElement => {
    if (!owned.includes(id)) return el('li', 'album-empty', el('b', '', TRIPS[id].name), 'The rack beside the metro stairs. Twenty rupees.');
    const image = el('img', 'w-full [image-rendering:pixelated]');
    image.src = cardUrl(id);
    image.alt = TRIPS[id].name;
    return el('li', 'album-card', image, el('span', 'album-name', id in posted ? posted[id] ? 'The other one is on its way to Mum' : 'The other one is on Mum’s fridge' : TRIPS[id].postcard));
  };
  return el('div', 'album-pages',
    el('h3', '', 'Postcards'), el('ul', 'album-grid', ...TRIP_IDS.map(card)),
    el('h3', '', 'On the shelf in my room'),
    el('ul', 'grid gap-2', ...TRIP_IDS.map((id) => {
      const { name, icon: picture, note } = SOUVENIRS[id];
      return souvenirs.includes(id) ? el('li', 'album-thing', icon(picture, 'size-10'), el('span', '', el('b', '', name), note)) : el('li', 'album-thing is-missing', el('span', '', el('b', '', TRIPS[id].name), 'Something from there would look good here.'));
    })));
}

export const galleryApp: PhoneApp = {
  id: 'gallery', name: 'Album', icon: 'snapshot', color: '#4a5a52',
  render(context) {
    const { state, run, refresh, close } = context;
    if (opened && !state.life.outings.album[opened]) opened = null;
    if (opened) return el('div', 'album', closeUp(context, opened));
    const tab = (id: Page, name: string): HTMLElement => {
      const button = press('album-tab', () => {
        page = id;
        refresh();
      }, name);
      button.setAttribute('aria-pressed', String(page === id));
      return button;
    };
    return el('div', 'album',
      press('album-shutter', () => {
        close();
        run('trips:camera');
      }, icon('snapshot', 'size-7'), 'Take a photograph'),
      el('nav', 'album-tabs', tab('photographs', 'Photographs'), tab('things', 'Cards and things')),
      page === 'photographs' ? album(context) : things(context));
  },
};
