import { friendOf, FRIENDS, hearts, unread, type FriendId } from '../../game/life/social.ts';
import { FRIEND_IDS, isFamily, PEOPLE } from '../../game/life/stories/index.ts';
import { sceneOf } from '../../game/life/stories/story.ts';
import { isBirthday } from '../../game/life/stories/talk.ts';
import { saysWhere } from '../../game/life/stories/whereabouts.ts';
import type { SimState } from '../../game/types.ts';
import { button, el, icon } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';
import { callScreen, onTheLine } from './contacts/call.ts';
import { dogName, dogPage, knownDog } from './contacts/dog.ts';
import { caption, dayText, face, idOf, small, tile, type Page } from './contacts/parts.ts';
import { personPage } from './contacts/person.ts';

let page: Page = { at: 'people' };

function open(next: Page, { refresh }: AppContext): void {
  page = next;
  refresh();
}

function tabs(context: AppContext): HTMLElement {
  const news = unread(context.state);
  const tab = (at: 'people' | 'messages', label: string): HTMLElement => button(label, () => open({ at }, context), { primary: page.at === at, className: 'text-center!' });
  return el('div', 'grid grid-cols-2 gap-1.5', tab('people', 'People'), tab('messages', news ? `Messages · ${news} new` : 'Messages'));
}

/** The way back, and where from. */
const back = (label: string, to: Page, context: AppContext): HTMLElement => button(`‹ ${label}`, () => open(to, context), { className: 'justify-self-start' });

// --- People ---

function entry(context: AppContext, id: FriendId): HTMLElement {
  const { state } = context;
  const { met } = friendOf(state, id);
  const sign = sceneOf(state, id) ? 'soc-letter' : isBirthday(id, state.day) ? 'birthday' : null;
  return tile(FRIENDS[id], () => open({ at: 'person', id }, context), face(id, 'size-9'),
    el('span', 'min-w-0 flex-1 leading-tight', el('b', 'block text-xs', FRIENDS[id]), el('span', 'block truncate text-[11px] text-ink/80', met && !isFamily(id) ? saysWhere(id, state) : PEOPLE[id].about)),
    sign && icon(sign, 'size-6'),
    el('span', 'flex items-center gap-0.5 text-xs font-bold tabular-nums', icon(met ? 'heart' : 'heart-empty', 'size-4'), String(hearts(state, id))));
}

function people(context: AppContext): HTMLElement[] {
  const { state } = context;
  const known = FRIEND_IDS.filter(id => friendOf(state, id).met && !isFamily(id)).sort((a, b) => friendOf(state, b).points - friendOf(state, a).points);
  const strangers = FRIEND_IDS.filter(id => !friendOf(state, id).met);
  return [
    tabs(context), caption('Home'), ...FRIEND_IDS.filter(isFamily).map(id => entry(context, id)),
    ...knownDog(state) ? [tile(dogName(state), () => open({ at: 'dog' }, context), face('dog', 'size-9'), el('b', 'flex-1 text-xs', dogName(state)), icon('paw', 'size-6'))] : [],
    ...known.length ? [caption('Friends'), ...known.map(id => entry(context, id))] : [],
    ...strangers.length ? [caption('Not met yet'), ...strangers.map(id => entry(context, id))] : [],
  ];
}

// --- Messages ---

const senders = ({ life: { social: { messages } } }: SimState): string[] => [...new Set(messages.map(({ from }) => from))];
const from = (state: SimState, sender: string) => state.life.social.messages.filter(message => message.from === sender);

function avatar(sender: string): HTMLElement {
  const id = idOf(sender);
  return id ? face(id) : el('span', 'grid size-11 shrink-0 place-items-center rounded-lg border-2 border-ink bg-white/70', icon('mail', 'size-7'));
}

function messages(context: AppContext): HTMLElement[] {
  const { state, run } = context;
  const rows = senders(state).map(sender => {
    const [last] = from(state, sender);
    const fresh = from(state, sender).filter(({ read }) => !read).length;
    return tile(`Messages from ${sender}`, () => {
      open({ at: 'thread', from: sender }, context);
      run('social:read', sender);
    }, avatar(sender),
    el('span', 'min-w-0 flex-1 leading-tight', el('span', 'flex justify-between gap-2 text-[11px]', el('b', 'text-[13px]', sender), dayText(last.day, state.day)), el('span', `block truncate text-[11px] ${fresh ? 'font-bold' : 'text-ink/80'}`, last.text)),
    fresh > 0 && el('b', 'grid min-w-5 place-items-center rounded-full bg-[#c23f38] px-1 text-[11px] text-white', String(fresh)));
  });
  return [tabs(context), ...rows.length ? rows : [small('Nobody has written yet. It is early.')]];
}

function thread(context: AppContext, sender: string): HTMLElement[] {
  const { state } = context;
  const id = idOf(sender);
  let day = 0;
  const lines = [...from(state, sender)].reverse().flatMap(message => {
    const date = message.day !== day && el('div', 'mt-1 text-center text-[11px] text-ink/80', dayText(message.day, state.day));
    day = message.day;
    return [date, el('p', 'mr-8 justify-self-start rounded-2xl rounded-bl-sm bg-white px-3 py-1.5 text-[13px] leading-snug', message.text)];
  }).filter(part => !!part);
  return [
    back('Messages', { at: 'messages' }, context),
    el('div', 'flex items-center gap-2', avatar(sender), el('b', 'flex-1 text-sm', sender), id && button(isFamily(id) ? 'Call or send' : 'About', () => open({ at: 'person', id }, context))),
    ...lines,
  ];
}

function content(context: AppContext): HTMLElement[] {
  switch (page.at) {
    case 'messages': return messages(context);
    case 'thread': return thread(context, page.from);
    case 'person': return [back('Contacts', { at: 'people' }, context), ...personPage(context, page.id)];
    case 'dog': return [back('Contacts', { at: 'people' }, context), ...dogPage(context)];
    default: return people(context);
  }
}

export const contactsApp: PhoneApp = {
  id: 'contacts',
  name: 'Contacts',
  icon: 'contacts',
  color: '#c5e3d2',
  news: state => unread(state) > 0,
  render: context => onTheLine(context.state) ? callScreen(context) : el('div', 'grid grid-cols-[minmax(0,1fr)] gap-1.5 p-2.5', ...content(context)),
};
