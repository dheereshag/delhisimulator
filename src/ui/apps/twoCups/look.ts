import { mix } from '../../../game/art/figure/solid.ts';
import type { Sprite } from '../../../game/art/pix.ts';
import { SKINS } from '../../../game/life/look.ts';
import { buyGold, GOLD, looksLeft, nextProfile, PROFILES, reach, type Profile } from '../../../game/life/dating/app.ts';
import { clothesFor } from '../../../game/art/dating/wardrobe.ts';
import { portraitOf } from '../../../game/art/dating/bust.ts';
import { datingOf } from '../../../game/life/dating/state.ts';
import { rupees } from '../../../game/format.ts';
import type { SimState } from '../../../game/types.ts';
import { el } from '../../dom.ts';
import { sprite } from '../../home/picture.ts';
import { press, type Context } from './parts.ts';

/** Pictures that people have chosen themselves, which explains the picture. */
const selfie = ({ skin, color, hair }: Profile): Sprite => ({ w: 44, h: 44, draw: p => {
  const [tone, dark] = [SKINS[skin], '#2a1c1c'];
  p.rect(0, 0, 44, 44, '#a9c4cc');
  p.oval(36, 8, 6, 6, '#f6e6a8');
  p.rect(0, 30, 44, 14, '#86a888');
  if (hair === 'long') p.rect(11, 12, 22, 24, dark);
  p.oval(22, 40, 14, 9, color);
  p.rect(19, 27, 6, 6, mix(tone, '#1f1a3a', 0.2));
  p.oval(22, 20, 8, 10, tone);
  p.oval(22, 12, 9, 5, dark);
  if (hair === 'bun') p.oval(22, 6, 4, 4, dark);
  if (hair === 'cap') { p.rect(13, 9, 18, 5, color); p.rect(10, 13, 24, 2, mix(color, '#1f1a3a', 0.3)); }
  for (const x of [17, 25]) { p.rect(x, 19, 3, 2, '#ffffff'); p.rect(x + 1, 19, 1, 2, dark); }
  p.rect(19, 25, 6, 1, '#a8283c');
} });

function card(context: Context, profile: Profile): HTMLElement {
  const { state, run } = context;
  const { id, name, age, line, facts, is } = profile;
  const picture = el('div', 'cups-picture', sprite('cups-' + id, () => is ? portraitOf(is, clothesFor(is, 'out', state.day)) : selfie(profile), 4));
  picture.style.background = is ? '#cfdde2' : '#a9c4cc';
  return el('div', 'cups-card', picture,
    el('h2', '', name.includes(',') ? name : `${name}, ${age}`), el('p', '', `“${line}”`),
    el('ul', 'cups-signs', ...facts.map(fact => el('li', '', fact))),
    el('div', 'cups-choice', press('cups-pick', () => run('dating:look', id + '|no'), ['Drink alone']), press('cups-main', () => run('dating:look', id + '|yes'), ['Pour two cups'])));
}

/** What became of the last one he said yes to today. */
function last(state: SimState): HTMLElement | null {
  const { seen, liked } = datingOf(state);
  const [id, day] = (seen.at(-1) ?? '@').split('@');
  const profile = PROFILES.find(one => one.id === id);
  return profile && liked.includes(id) && Number(day) === state.day ? el('p', 'cups-plan', profile.then) : null;
}

export function lookPage(context: Context): HTMLElement[] {
  const { state, run } = context;
  const next = nextProfile(state);
  const { people, why } = reach(state);
  const gold = datingOf(state).gold;
  const result = last(state);
  return [
    ...(result ? [result] : []),
    next ? card(context, next) : el('p', '', looksLeft(state) ? 'That was everybody. The app suggests a larger city, or a wider idea of love.' : 'No more cups today. The kettle needs a rest, and so do you.'),
    el('p', '', `Your picture has been shown to ${people} people. ${why}`),
    gold ? el('p', '', 'You have Gold. The cups are yellow. That was all of it.')
      : press('cups-pick', () => run('dating:gold'), [`Two Cups Gold · ${rupees(GOLD)}`], buyGold(state) === state),
  ];
}
