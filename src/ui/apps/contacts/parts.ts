import { dogs, family, friendKey, friends } from '../../../game/art/friends.ts';
import { render, type Sprite } from '../../../game/art/pix.ts';
import { dayOfYear, weekday, YEAR } from '../../../game/calendar.ts';
import { FRIENDS, hearts, MAX_HEARTS, type FriendId } from '../../../game/life/social.ts';
import { PEOPLE } from '../../../game/life/stories/index.ts';
import type { SimState } from '../../../game/types.ts';
import { el, icon } from '../../dom.ts';

/** The page he has open. A person's page has a way back to the list it came from. */
export type Page = { at: 'people' } | { at: 'messages' } | { at: 'person'; id: FriendId } | { at: 'thread'; from: string } | { at: 'dog' };
export type Face = FriendId | 'dog';

/** What everybody is photographed in front of. */
const WALLS: Record<Face, string> = {
  aunty: '#d8c58f', chai_tapri: '#e6b98a', general_store: '#e3a79a', mobile_shop: '#a9c9e8', uncle: '#b9d3b0', priya: '#a5d4d0', rohit: '#f0d58a',
  neha: '#e8bfa6', imran: '#a8b9d8', kavya: '#f0b8a0', boss: '#a9c79a', mom: '#f3cf9a', guddi: '#c9b2e6', dog: '#bcd6c2',
};

const portraits = new Map<Face, string>();

function spriteOf(id: Face): Sprite {
  if (id === 'dog') return dogs['dog-his'];
  return id === 'mom' || id === 'guddi' ? family[id] : friends[friendKey(id)];
}

/** Head and shoulders, cut from the same drawing that walks about outside. */
function portrait(id: Face): string {
  const known = portraits.get(id);
  if (known) return known;
  const pix = render({ ...spriteOf(id), frames: 1 });
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [14, 14];
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), id === 'dog' ? -14 : -1, 0);
  const url = canvas.toDataURL();
  portraits.set(id, url);
  return url;
}

export function face(id: Face, size = 'size-11'): HTMLElement {
  const image = el('img', 'size-full [image-rendering:pixelated]');
  image.src = portrait(id);
  image.alt = '';
  const frame = el('span', `block shrink-0 overflow-hidden rounded-lg border-2 border-ink ${size}`, image);
  frame.style.background = WALLS[id];
  return frame;
}

export const wallOf = (id: Face): string => WALLS[id];
export const idOf = (name: string): FriendId | undefined => (Object.keys(FRIENDS) as FriendId[]).find(id => FRIENDS[id] === name);

/** Ten hearts in a row. */
export function heartRow(state: SimState, id: FriendId): HTMLElement {
  const full = hearts(state, id);
  const line = el('div', 'flex gap-0.5', ...Array.from({ length: MAX_HEARTS }, (_, i) => icon(i < full ? 'heart' : 'heart-empty', 'size-4')));
  line.role = 'img';
  line.ariaLabel = `${full} of ${MAX_HEARTS} hearts`;
  return line;
}

export function birthdayText(id: FriendId, day: number): string {
  const left = (PEOPLE[id].birthday - dayOfYear(day) + YEAR) % YEAR;
  if (!left) return 'Birthday today';
  return left === 1 ? 'Birthday tomorrow' : `Birthday on ${weekday(day + left)}, in ${left} days`;
}

export const dayText = (day: number, today: number): string => day === today ? 'Today' : day === today - 1 ? 'Yesterday' : `${today - day} days ago`;

/** A whole row that can be pressed. */
export function tile(label: string, onClick: () => void, ...children: Parameters<typeof el>[2][]): HTMLButtonElement {
  const button = el('button', 'flex w-full cursor-pointer items-center gap-2 rounded-xl bg-white/60 p-1.5 text-left hover:bg-amber/25 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink', ...children);
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.addEventListener('click', onClick);
  return button;
}

export const caption = (text: string): HTMLElement => el('h3', 'mt-2 px-1 text-xs font-bold text-ink', text);
export const small = (text: string, className = ''): HTMLElement => el('p', `px-1 text-[11px] leading-snug text-ink/80 ${className}`, text);
