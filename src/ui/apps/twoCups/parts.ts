import './twoCups.css';
import { iconUrl } from '../../dom.ts';
import { portraitOf } from '../../../game/art/dating/bust.ts';
import { clothesFor, clothesKey } from '../../../game/art/dating/wardrobe.ts';
import type { FaceMood } from '../../../game/life/dating/script.ts';
import { committed, bondOf, type Bond, type WomanId } from '../../../game/life/dating/state.ts';
import { gapOf } from '../../../game/life/dating/feelings.ts';
import type { SimState } from '../../../game/types.ts';
import { el, icon } from '../../dom.ts';
import { sprite } from '../../home/picture.ts';
import type { AppContext } from '../app.ts';

export type Page = { at: 'people' } | { at: 'look' } | { at: 'alone' } | { at: 'wedding' } | { at: 'person'; id: WomanId } | { at: 'ask'; id: WomanId } | { at: 'when'; id: WomanId; kind: string };
export interface Context extends AppContext { go: (page: Page) => void }

export function press(className: string, onClick: () => void, children: (Node | string | false | null)[], disabled = false): HTMLButtonElement {
  const button = el('button', className, ...children);
  button.type = 'button';
  button.disabled = disabled;
  button.dataset.key = children.find(child => typeof child === 'string') as string | undefined ?? '';
  button.addEventListener('click', onClick);
  return button;
}
export const back = (label: string, page: Page, { go }: Context): HTMLElement => press('cups-back', () => go(page), [label]);

export function face(state: SimState, id: WomanId): HTMLElement {
  const { quarrel, stage } = bondOf(state, id);
  const mood: FaceMood = quarrel ? 'cross' : stage === 'past' ? 'calm' : 'smile';
  return el('span', 'cups-face', sprite(`${clothesKey(id, 'out', state.day)}-${mood}`, () => portraitOf(id, clothesFor(id, 'out', state.day), mood), 1));
}

const WHAT: Readonly<Record<Bond['stage'], string>> = {
  stranger: 'Not met', met: 'You have met', seeing: 'You go out together', together: 'You are together', home: 'You live together', engaged: 'You are getting married', married: 'You are married', past: 'Friends, or nearly',
};
export const stageText = (state: SimState, id: WomanId): string => WHAT[bondOf(state, id).stage];

/** Two cups on a table, as far apart as the two of them are. */
export function table(state: SimState, id: WomanId): HTMLElement {
  const bond = bondOf(state, id);
  const near = committed(bond.stage) && !bond.quarrel;
  const cup = (): HTMLElement => {
    const image = el('img', 'cups-mug [image-rendering:pixelated]');
    Object.assign(image, { src: iconUrl('tea'), alt: '', width: 64, height: 64 });
    return image;
  };
  const scene = el('div', 'cups-table' + (bond.quarrel ? ' is-cross' : ''), cup(), cup());
  scene.style.gap = `${bond.quarrel ? 150 : near && gapOf(bond) === 0 ? 0 : 14 + gapOf(bond) * 4}px`;
  scene.role = 'img';
  scene.ariaLabel = bond.quarrel ? 'Two cups with their backs to each other' : near ? 'Two cups side by side' : 'Two cups on a table, some way apart';
  return scene;
}

export const choice = (picture: string, title: string, detail: string, onClick: () => void, disabled = false): HTMLElement =>
  press('cups-do', onClick, [icon(picture, 'size-7'), title, el('small', '', detail)], disabled);
