import { FRIENDS, type FriendId } from '../../../game/life/social.ts';
import { calledToday, episode } from '../../../game/life/stories/family.ts';
import { openNow, sceneOf, stepOf } from '../../../game/life/stories/story.ts';
import { idleLine, nextTalk, noticeFor } from '../../../game/life/stories/talk.ts';
import type { Beat, Question, Reply } from '../../../game/life/stories/types.ts';
import type { SimState } from '../../../game/types.ts';
import { button, el } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { face, wallOf } from './parts.ts';

interface Said { by: 'them' | 'me' | 'note'; text: string }
interface Asked { replies: readonly Reply[]; answer: (index: number) => void }
/** `shown` of the lines have been heard, and `after` follows the last of them. */
interface Call { id: FriendId; day: number; said: Said[]; shown: number; asked: Asked | null; after: (() => void) | null; title: string }

/** It rings for this long, and then a line lasts as long as it takes to read. */
const RINGING = 1100;
const reading = ({ text }: Said): number => 900 + text.length * 38;

let call: Call | null = null;
let timer = 0;

/** A call that he walked away from yesterday is over. */
export function onTheLine({ day }: SimState): boolean {
  if (call && call.day !== day) call = null;
  return call !== null;
}

const isQuestion = (beat: Beat): beat is Question => typeof beat === 'object' && 'ask' in beat;

/** One beat as lines on the screen. Whoever else is at home picks up under the same number. */
function linesOf(id: FriendId, beat: Exclude<Beat, Question>): Said[] {
  if (typeof beat === 'string') return [{ by: 'them', text: beat }];
  return Object.entries(beat).map(([by, text]) => ({ by: by === 'me' ? 'me' : by === '*' ? 'note' : 'them', text: by === 'me' || by === '*' || by === id ? text! : `${FRIENDS[by as FriendId]}: ${text}` }));
}

/** Everything up to the next question, and the question. */
function play(now: Call, beats: readonly Beat[], asked: number, context: AppContext, done: () => void): void {
  const at = beats.findIndex(isQuestion);
  for (const beat of at < 0 ? beats : beats.slice(0, at)) now.said.push(...linesOf(now.id, beat as Exclude<Beat, Question>));
  now.after = at < 0 ? done : null;
  if (at < 0) return;
  const { ask, replies } = beats[at] as Question;
  put(now, ask, replies, index => {
    context.run('social:reply', `${now.id}:${asked}:${index}`);
    play(now, beats.slice(at + 1), asked + 1, context, done);
  });
}

function put(now: Call, ask: string, replies: readonly Reply[], then: (index: number) => void): void {
  now.said.push({ by: 'them', text: ask });
  now.asked = {
    replies,
    answer: index => {
      now.asked = null;
      now.said.push({ by: 'me', text: replies[index][0] }, { by: 'them', text: replies[index][1] });
      then(index);
    },
  };
}

/** The daily piece of the serial, which only Mum tells. */
function goodbye(now: Call, context: AppContext): void {
  if (now.id !== 'mom' || calledToday(context.state)) return;
  now.said.push({ by: 'them', text: episode(context.state) });
  context.run('social:call');
}

/** The next line, or whatever comes after the last one. */
function onward(now: Call): void {
  now.shown = Math.min(now.said.length, now.shown + 1);
  if (now.shown < now.said.length || !now.after) return;
  const { after } = now;
  now.after = null;
  after();
}

export function dial(id: FriendId, context: AppContext): void {
  const { state, run, refresh } = context;
  const step = stepOf(state, id);
  const now: Call = call = { id, day: state.day, said: [], shown: 0, asked: null, after: null, title: FRIENDS[id] };
  const talk = nextTalk(state, id);
  if (step?.do === 'phone' && openNow(state, id)) {
    now.title = sceneOf(state, id)!.title;
    play(now, step.beats ?? [], 0, context, () => {
      goodbye(now, context);
      run('social:scene', id);
    });
  } else if (talk) {
    const remark = noticeFor(state, id);
    if (remark) now.said.push({ by: 'them', text: remark });
    put(now, talk.say, talk.replies, index => {
      run('social:answer', `${id}:${index}`);
      now.after = () => goodbye(now, context);
    });
  } else {
    now.said.push({ by: 'them', text: idleLine(id, state.day + Math.floor(state.minuteOfDay)) });
    now.after = () => goodbye(now, context);
  }
  refresh();
}

const LOOK = {
  them: 'mr-6 rounded-2xl rounded-bl-sm bg-paper text-ink', me: 'ml-10 justify-self-end rounded-2xl rounded-br-sm bg-amber text-ink', note: 'mx-3 text-center text-white/85 italic',
} as const;

const WIDE = 'w-full text-[13px]';

/** What he can press: on to the next line, one of the answers, or the red one. */
function buttons(now: Call, refresh: () => void): HTMLElement[] {
  const press = (label: string, then: () => void, look: Parameters<typeof button>[2]): HTMLElement => button(label, () => {
    then();
    refresh();
  }, look);
  const { asked } = now;
  if (now.shown < now.said.length) return [press(now.shown ? 'Go on' : 'Ringing…', () => onward(now), { className: `${WIDE} bg-paper! text-center!` })];
  if (asked) return asked.replies.map(([label], i) => press(label, () => {
    asked.answer(i);
    now.shown++; // what he says himself he does not have to wait for
  }, { primary: i === 0, className: i ? `${WIDE} bg-paper!` : WIDE }));
  return [press('Hang up', () => { call = null; }, { className: `${WIDE} bg-[#c23f38]! text-center! text-white! hover:bg-[#a8352f]!` })];
}

/** The call goes on by itself for as long as somebody is looking. */
function keepTalking(now: Call, screen: HTMLElement, refresh: () => void): void {
  clearTimeout(timer);
  if (now.shown >= now.said.length) return;
  const last = now.said[now.shown - 1];
  timer = window.setTimeout(() => {
    if (call !== now || !screen.checkVisibility()) return;
    onward(now);
    refresh();
  }, last ? reading(last) : RINGING);
}

/** The newest line in view, and the keyboard on the first button again after a redraw. */
function settle(lines: readonly HTMLElement[], foot: HTMLElement): void {
  lines.at(-1)?.scrollIntoView({ block: 'end' });
  if (!document.activeElement?.closest('button')) foot.querySelector('button')?.focus({ preventScroll: true });
}

export function callScreen({ refresh }: AppContext): HTMLElement {
  const now = call!;
  const { id, title } = now;
  const lines = now.said.slice(0, now.shown).map(({ by, text }) => el('p', `scroll-mb-40 px-3 py-1.5 text-[13px] leading-snug ${LOOK[by]}`, text));
  const foot = el('div', 'sticky bottom-0 -mx-3 -mb-3 grid gap-1.5 bg-[#33434a] p-3', ...buttons(now, refresh));
  // A key that is held down must not talk its way through the whole call.
  foot.addEventListener('keydown', event => { if (event.repeat) event.preventDefault(); });
  const status = !now.shown ? 'Ringing' : title === FRIENDS[id] ? 'On the line' : title;
  const screen = el('div', 'flex min-h-full flex-col gap-2 bg-[#33434a] p-3 text-white',
    el('div', 'flex items-center gap-3', face(id, 'size-16'), el('div', 'min-w-0 leading-tight', el('div', 'text-base font-bold', FRIENDS[id]), el('div', 'text-xs text-white/85', status))),
    el('div', 'grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-1.5', ...lines), foot);
  screen.style.boxShadow = `inset 0 6px 0 ${wallOf(id)}`;
  requestAnimationFrame(() => settle(lines, foot));
  keepTalking(now, screen, refresh);
  return screen;
}
