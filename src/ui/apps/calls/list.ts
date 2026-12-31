import { rupees } from '../../../game/format.ts';
import { CALLER_IDS, CALLERS, missionsDone, missionsOf, MISSION_IDS, offersOf, onMission, planOf, shelved, standingWith, type CallerId, type MissionId } from '../../../game/life/missions.ts';
import type { SimState } from '../../../game/types.ts';
import { bar, button, el } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { caption, callerFace, photo, small } from './parts.ts';

/** From here on they also say what is wrong when they are not ringing. */
const TRUSTED = 20;

/** The call whose words are being read. */
let open: MissionId | null = null;

const terms = (id: MissionId): string => {
  const { minutes, pay } = planOf(id);
  return `${pay ? rupees(pay) : 'No money'} · about ${minutes} min`;
};

/** What he is in the middle of, with the photograph as large as it gets. */
function current(id: MissionId, { state, run, close }: AppContext): HTMLElement {
  const { caller, title, where, hands } = planOf(id);
  const away = state.phase !== 'exploring';
  return el('section', 'grid gap-2 rounded-xl border-2 border-ink bg-[#dcefd9] p-2',
    el('div', 'flex items-center gap-2.5', photo(callerFace(caller), 'size-16'),
      el('div', 'min-w-0 flex-1 leading-tight', el('b', 'block text-[15px]', title), el('span', 'text-[11px] text-ink/80', `For ${CALLERS[caller].name}. ${terms(id)}`))),
    el('p', 'text-xs leading-snug', `${where}. ${hands}.`),
    button('Put it down for now', () => {
      run('missions:drop');
      close();
    }, { disabled: away, className: 'justify-self-start' }));
}

function words(id: MissionId, begun: boolean, { run, close }: AppContext): HTMLElement {
  const { call, where, hands, leaves } = planOf(id);
  return el('div', 'grid gap-1.5 px-1 pb-1 text-xs leading-snug',
    ...call.map(line => el('p', 'rounded-2xl rounded-bl-sm bg-white px-2.5 py-1.5', line)),
    el('p', '', `${where}. ${hands}.`),
    begun && small(`You left it half done. It leaves behind: ${leaves[0].toLowerCase()}${leaves.slice(1)}.`, 'px-0!'),
    button(begun ? 'Take it up again' : 'Say yes', () => {
      open = null;
      run('missions:take', id);
      close();
    }, { primary: true, className: 'justify-self-start' }));
}

function waiting(id: MissionId, begun: boolean, context: AppContext): HTMLElement {
  const { caller, title } = planOf(id);
  const missed = missionsOf(context.state).offers.some(one => one.id === id && one.missed);
  const shown = open === id;
  const head = el('button', 'flex w-full cursor-pointer items-center gap-2 rounded-xl p-1.5 text-left hover:bg-amber/25 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink',
    photo(callerFace(caller)),
    el('span', 'min-w-0 flex-1 leading-tight', el('b', 'block text-[13px]', title), el('span', 'block text-[11px] text-ink/80', `${CALLERS[caller].name}${missed ? ' rang, and you missed it' : ''}. ${begun ? 'Half done' : terms(id)}`)));
  head.type = 'button';
  head.ariaExpanded = String(shown);
  head.addEventListener('click', () => {
    open = shown ? null : id;
    context.refresh();
  });
  return el('div', 'rounded-xl bg-white/60', head, shown && words(id, begun, context));
}

// --- The people behind the numbers ---

const helped = (state: SimState, caller: CallerId): number => MISSION_IDS.filter(id => planOf(id).caller === caller && missionsOf(state).done[id]).length;

function person(caller: CallerId, { state }: AppContext): HTMLElement {
  const { name, about, worry } = CALLERS[caller];
  const standing = standingWith(state, caller);
  return el('div', 'flex items-start gap-2 rounded-xl bg-white/60 p-1.5', photo(callerFace(caller)),
    el('div', 'min-w-0 flex-1 text-[11px] leading-snug',
      el('div', 'flex items-center gap-2', el('b', 'text-[13px]', name), bar(standing / 100, '#3f8f5a')),
      el('p', 'text-ink/80', about), standing >= TRUSTED && el('p', 'mt-1', `“${worry}”`)));
}

function people(context: AppContext): HTMLElement[] {
  const { state } = context;
  const known = CALLER_IDS.filter(id => standingWith(state, id) > 0 || helped(state, id));
  if (!known.length) return [];
  return [caption(`People who have your number · ${missionsDone(state)} of ${MISSION_IDS.length} calls done`), ...known.sort((a, b) => standingWith(state, b) - standingWith(state, a)).map(id => person(id, context))];
}

export function callsPage(context: AppContext): HTMLElement[] {
  const { state } = context;
  const active = onMission(state);
  const [offers, shelf] = [offersOf(state), shelved(state)];
  return [
    ...active ? [current(active, context)] : [],
    ...offers.length ? [caption('Waiting for an answer'), ...offers.map(id => waiting(id, false, context))] : [],
    ...shelf.length ? [caption('Put down, exactly as you left it'), ...shelf.map(id => waiting(id, true, context))] : [],
    ...active || offers.length || shelf.length ? [] : [small('Nobody needs you at the moment. Walk about a little. Somebody will ring, usually by day.')],
    ...people(context),
  ];
}
