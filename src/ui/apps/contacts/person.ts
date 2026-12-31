import { friendOf, FRIENDS, hearts, type FriendId } from '../../../game/life/social.ts';
import { doneAtHome, SUMS } from '../../../game/life/stories/family.ts';
import { GIFTS } from '../../../game/life/stories/gifts.ts';
import { inPocket, knownTaste, mayGive, POSTAGE } from '../../../game/life/stories/giving.ts';
import { isFamily, PEOPLE } from '../../../game/life/stories/index.ts';
import { daysUntil } from '../../../game/life/stories/perks.ts';
import { opensWhen, sceneOf, stepOf, storyOver } from '../../../game/life/stories/story.ts';
import { saysWhere } from '../../../game/life/stories/whereabouts.ts';
import type { Perk } from '../../../game/life/stories/types.ts';
import { stat } from '../../../game/life/stats.ts';
import type { SimState } from '../../../game/types.ts';
import { button, el, icon, row, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { dial } from './call.ts';
import { birthdayText, caption, face, heartRow, small, wallOf } from './parts.ts';

function head({ state }: AppContext, id: FriendId): HTMLElement {
  const card = el('div', 'grid gap-2 rounded-xl border-2 border-ink p-2.5 text-ink',
    el('div', 'flex items-center gap-2.5', face(id, 'size-16 bg-white/40'),
      el('div', 'min-w-0 flex-1 leading-tight', el('div', 'text-base font-bold', FRIENDS[id]), el('div', 'text-xs', PEOPLE[id].about))),
    heartRow(state, id),
    el('div', 'grid gap-0.5 text-[11px]', !isFamily(id) && el('div', '', saysWhere(id, state)), el('div', '', birthdayText(id, state.day))));
  card.style.background = wallOf(id);
  return card;
}

/** The scene that waits, or how far off the next one is. */
function story(context: AppContext, id: FriendId): HTMLElement[] {
  const { state, run } = context;
  const { scenes } = friendOf(state, id);
  const { story: all } = PEOPLE[id];
  const [scene, step] = [sceneOf(state, id), stepOf(state, id)];
  const told = all.slice(0, scenes).map(({ title }, i) => el('li', 'flex gap-1.5', el('span', 'w-3 text-right tabular-nums', String(i + 1)), title));
  const next = all[scenes];
  const followed = state.life.social.followed === id;
  const now = scene && step ? el('div', 'grid gap-1.5 rounded-xl border-2 border-ink bg-[#ffe9c4] p-2',
    el('div', 'text-[13px] font-bold', scene.title), el('div', 'text-xs leading-snug', step.goal),
    el('div', 'flex items-center justify-between gap-2 text-[11px]', opensWhen(state, id) || 'Now is a good time',
      step.do !== 'phone' && button(followed ? 'On the map' : 'Show on the map', () => run('social:follow', id), { disabled: followed })))
    : next && small(hearts(state, id) >= next.hearts ? 'There is more to come. Not today.' : `There is more to come, at ${next.hearts} hearts.`);
  return [caption(storyOver(state, id) ? 'Story, told to the end' : 'Story'), now, told.length && el('ol', 'grid gap-0.5 px-1 text-[11px]', ...told)].filter(part => !!part) as HTMLElement[];
}

function favour(state: SimState, id: FriendId, perk: Perk): HTMLElement {
  const known = hearts(state, id) >= perk.hearts;
  const wait = daysUntil(state, id, perk);
  const status = !known ? `${perk.hearts} hearts` : wait ? `In ${wait} ${wait === 1 ? 'day' : 'days'}` : 'Ask in person';
  const line = row(known ? 'heart' : 'heart-empty', known ? perk.label : 'Not that close yet', known && perk.note, el('span', 'text-[11px] whitespace-nowrap', status));
  return line;
}

/** What he has learned about their taste, by trying. */
function taste(state: SimState, id: FriendId): HTMLElement | null {
  const known = knownTaste(state, id);
  if (!known.length) return null;
  return el('div', 'flex flex-wrap items-center gap-1.5 px-1 text-[11px]', 'Was pleased with', ...known.map(gift => el('span', 'flex items-center gap-1 rounded-full bg-white/60 px-1.5 py-0.5', icon(`gift-${gift}`, 'size-5'), GIFTS[gift].label)));
}

// --- Only for the two at home ---

function money({ state, run }: AppContext): HTMLElement[] {
  const done = doneAtHome(state);
  return [
    caption('Send money home'),
    el('div', 'grid grid-cols-3 gap-1.5', ...SUMS.map(sum => button(rupees(sum), () => run('social:send', String(sum)), { disabled: state.balanceInr < sum, className: 'text-center! text-sm' }))),
    small(stat(state, 'sentHome') ? `${rupees(stat(state, 'sentHome'))} so far.` : 'There is always something that needs mending, and nobody will say what.'),
    ...done.length ? [el('ul', 'flex flex-wrap gap-1.5 px-1 text-[11px]', ...done.map(({ about }) => el('li', 'rounded-full bg-[#cfe3c4] px-2 py-0.5', about)))] : [],
  ];
}

function parcel({ state, run }: AppContext, id: FriendId): HTMLElement[] {
  const gifts = inPocket(state);
  if (!gifts.length) return [caption('Send a parcel'), small('Mr. Gupta has presents on his counter, and so has the Sunday bazaar.')];
  return [caption('Send a parcel'), ...mayGive(state, id)
    ? gifts.map(gift => row(`gift-${gift}`, GIFTS[gift].label, `Postage ${rupees(POSTAGE)}`, button('Post it', () => run('social:parcel', `${id}:${gift}`), { disabled: state.balanceInr < POSTAGE })))
    : [small('The last parcel has only just arrived. Give it a few days.')]];
}

export function personPage(context: AppContext, id: FriendId): HTMLElement[] {
  const { state } = context;
  const home = isFamily(id);
  return [
    head(context, id),
    home && button(`Call ${FRIENDS[id]}`, () => dial(id, context), { primary: true, className: 'w-full text-center! text-sm' }),
    ...friendOf(state, id).met ? story(context, id) : [small('You have not really talked yet.')],
    ...id === 'mom' ? money(context) : [],
    ...home ? parcel(context, id) : [],
    caption('Favours'), ...PEOPLE[id].perks.map(perk => home && hearts(state, id) >= perk.hearts ? familyFavour(context, id, perk) : favour(state, id, perk)),
    taste(state, id),
  ].filter(part => !!part) as HTMLElement[];
}

/** Nobody can walk up to Mum, so she is asked from here. */
function familyFavour({ state, run }: AppContext, id: FriendId, perk: Perk): HTMLElement {
  const wait = daysUntil(state, id, perk);
  return row('heart', perk.label, perk.note, wait ? el('span', 'text-[11px] whitespace-nowrap', `In ${wait} ${wait === 1 ? 'day' : 'days'}`) : button('Ask', () => run('social:ask', `${id}:${perk.hearts}`)));
}
