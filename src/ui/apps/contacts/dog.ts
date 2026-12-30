import { dogOf, FINDS, isHis, NAME_LENGTH, tidyDogName, wantsName } from '../../../game/life/stories/dog.ts';
import type { SimState } from '../../../game/types.ts';
import { button, el } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { caption, face, small, wallOf } from './parts.ts';

/** Whether she has a page in the book yet. */
export const knownDog = (state: SimState): boolean => isHis(state) || wantsName(state);
export const dogName = (state: SimState): string => state.life.social.petName ?? 'The dog at the gate';

/** What he has typed so far, because every redraw builds a new field. */
let typed: string | null = null;

function naming({ state, run, refresh }: AppContext): HTMLElement {
  const field = el('input', 'min-w-0 flex-1 rounded-lg border-2 border-ink bg-white px-2 py-1 text-sm font-bold text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink');
  Object.assign(field, { value: typed ?? state.life.social.petName ?? '', maxLength: NAME_LENGTH, placeholder: 'A name', ariaLabel: 'Her name', autocomplete: 'off', spellcheck: false });
  const save = (): void => {
    if (!tidyDogName(field.value)) return;
    run('pet:name', field.value);
    typed = null;
    refresh();
  };
  field.addEventListener('input', () => { typed = field.value; });
  field.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Enter') save();
  });
  return el('div', 'flex gap-1.5', field, button(isHis(state) ? 'Rename' : 'That is it', save, { primary: true }));
}

export function dogPage(context: AppContext): HTMLElement[] {
  const { state, run } = context;
  const { found, staying } = dogOf(state);
  const card = el('div', 'flex items-center gap-2.5 rounded-xl border-2 border-ink p-2.5', face('dog', 'size-16'),
    el('div', 'min-w-0 leading-tight', el('div', 'text-base font-bold', dogName(state)), el('div', 'text-xs', isHis(state) ? 'Brown, mostly. Owns the lane, and half of your bed.' : 'She has decided. Now it is your turn.')));
  card.style.background = wallOf('dog');
  return [
    card, caption(isHis(state) ? 'Her name' : 'What is she called?'), naming(context),
    ...isHis(state) ? [
      caption('Today'),
      button(staying ? 'Take her along' : 'Leave her at the gate', () => run(staying ? 'pet:come' : 'pet:stay'), { className: 'w-full text-center!' }),
      small(staying ? 'She is at the gate, pretending that this was her plan.' : 'She walks with you, runs behind the scooter, and catches up when you stop. After a biscuit she finds more.'),
      caption(`Things she has brought · ${found.length} of ${FINDS.length}`),
      found.length ? el('ul', 'grid gap-1 px-1 text-[11px] leading-snug', ...FINDS.filter(({ id }) => found.includes(id)).map(({ name, line }) => el('li', '', el('b', '', name + '. '), line))) : small('Nothing yet. She is still looking for the right thing.'),
    ] : [],
  ];
}
