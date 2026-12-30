import { rupees } from '../../../game/format.ts';
import { claims, missedFrom, pressing, pressureOf, TIME, trouble, type Claim } from '../../../game/life/pressure.ts';
import { button, el } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { caption, photo, pursuerFace, small } from './parts.ts';

const MOST = 5;
/** What each size of file means in the street. */
const MEANS = [
  'Empty. Nobody is waiting for you anywhere.', 'Somebody will ring about it. That is all, for now.', 'Somebody is waiting for you in a place where you are likely to come past.',
  'Two people are waiting, and once a day one of them walks after you. Corners and crowds help.', 'There may be a yellow boot on your scooter. The counter at the Permit House takes it off.',
  'All of them will be at your gate this evening, from eight to eleven. There will be chairs.',
] as const;

/** The folder itself. Slips stick out of it, one for each. */
function folder(count: number): HTMLElement {
  const slips = Array.from({ length: MOST }, (_, i) => {
    const slip = el('span', `h-9 w-10 rounded-t-sm border-2 border-b-0 border-ink ${i < count ? 'border-t-[6px] border-t-air bg-white' : 'invisible'}`);
    slip.style.transform = `translateY(${i % 2 * 5}px) rotate(${(i - 2) * 1.5}deg)`;
    return slip;
  });
  return el('div', 'mt-1',
    el('div', 'flex justify-evenly px-3', ...slips),
    el('div', 'relative grid gap-1 rounded-lg rounded-tl-none border-2 border-ink bg-[#e9c78e] px-3 py-2.5',
      el('b', 'text-[15px]', count ? `${count} of ${MOST} slips` : 'Your file'), el('p', 'text-xs leading-snug', MEANS[count])));
}

const times = (count: number): string => count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`;

function matter(claim: Claim & { slips: number }, { state, run }: AppContext): HTMLElement {
  const { id, who, about, sum, slips } = claim;
  const rung = pressureOf(state).slips[id]?.rung ?? 0;
  const missed = missedFrom(state, id);
  const free = state.phase === 'exploring';
  return el('div', 'grid gap-1.5 rounded-xl bg-white/60 p-1.5',
    el('div', 'flex items-center gap-2', photo(pursuerFace(claim)),
      el('div', 'min-w-0 flex-1 leading-tight', el('b', 'block text-[13px]', who), el('span', 'text-[11px] text-ink/80', `About ${about}. ${slips === 1 ? 'One slip' : `${slips} slips`}${missed ? `, rang ${times(missed)}` : ''}`))),
    el('div', 'flex flex-wrap gap-1.5',
      sum !== null && button(`Pay ${rupees(sum)} · ${TIME.call} min`, () => run('pressure:pay', id), { primary: true, disabled: !free || state.balanceInr < sum }),
      button(`Say “tomorrow” · ${TIME.call} min`, () => run('pressure:ring', id), { disabled: !free })),
    rung > 0 && small('They have heard “tomorrow” before. Saying it again costs you some respect.'));
}

export function filePage(context: AppContext): HTMLElement[] {
  const { state } = context;
  const live = pressing(state);
  const quiet = claims(state).filter(({ id }) => !live.some(one => one.id === id));
  return [
    folder(trouble(state)),
    ...live.map(claim => matter(claim, context)),
    ...quiet.length ? [caption('Told “tomorrow”'), ...quiet.map(({ who, about }) => small(`${who}, about ${about}`))] : [],
    ...live.some(({ sum }) => sum === null) ? [small('Where no sum is given, money does not help. Go and see them, and listen.')] : [],
  ];
}
