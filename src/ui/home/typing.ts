import { jobsLeft, LINES, nextJob, RATES, wage, type Fix } from '../../game/life/flat/typing.ts';
import { el, rupees } from '../dom.ts';
import { press } from './press.ts';
import type { Build } from './sheet.ts';

/** Somebody's emergency, one wrong word at a time. The first letter is always given. */
export const typing: Build = (context) => {
  const job = nextJob(context.state());
  const mended: boolean[] = [];
  let started = false;
  let typed = '';
  let slips = 0;
  let seconds = 0;
  let paid: number | null = null;
  const clock = el('time', 'page-clock');

  const at = (): Fix => job.lines[mended.length];
  const count = (): number => mended.filter(Boolean).length;

  function start(): void {
    started = true;
    typed = at().right[0];
    context.refresh();
  }

  function next(right: boolean): void {
    mended.push(right);
    if (mended.length < LINES) {
      typed = at().right[0];
      return context.refresh();
    }
    paid = count() ? wage(count(), slips, seconds) : 0;
    if (count()) context.run('home:typed', `${count()} ${slips} ${Math.round(seconds)}`);
    context.refresh();
  }

  function letter(char: string): void {
    const { right } = at();
    if (right[typed.length] !== char) {
      slips++;
      document.querySelector('.page-gap')?.animate([{ translate: '-3px' }, { translate: '3px' }, { translate: 0 }], 120);
      return;
    }
    typed += char;
    if (typed === right) next(true);
    else context.refresh();
  }

  function line({ before, wrong, after, right }: Fix, i: number): HTMLElement {
    const now = i === mended.length && started;
    const done = i < mended.length;
    const word = done ? el('ins', mended[i] ? '' : 'is-left', mended[i] ? right : wrong) : now
      ? el('span', 'page-fix', el('del', '', wrong), el('span', 'page-gap', el('b', '', typed), '_'.repeat(right.length - typed.length)))
      : el('u', '', wrong);
    return el('li', now ? 'is-now' : '', before, word, after);
  }

  function footer(): HTMLElement {
    if (paid !== null) {
      return el('footer', '', el('p', '', count() === LINES ? '“You have saved us. Nobody must know.”' : count() ? '“Better. The rest we will call a style.”' : '“I see. We will print it as it is.”'),
        el('strong', '', paid ? `${rupees(paid)} received` : 'No pay'), press('done', 'page-button', () => context.close(), 'Shut it down'));
    }
    if (!started) {
      return el('footer', '', el('p', '', `“${job.note}”`), press('start', 'page-button', start, 'Open the file'));
    }
    return el('footer', '', el('p', '', `Type the right word. Tab leaves it as it is. ${rupees(RATES.line)} a line, ${rupees(RATES.quick)} more if all are done within a minute.`), clock);
  }

  return {
    label: 'Typing job', look: 'screen',
    render: () => [
      el('header', '', el('b', '', job.what), el('span', '', `${job.client}. ${jobsLeft(context.state())} left today`)),
      el('ol', 'page', ...job.lines.map(line)), footer(),
    ],
    key: ({ key, repeat }) => {
      if (!started || paid !== null) return false;
      if (key === 'Tab') next(false);
      else if (/^[a-z]$/i.test(key)) {
        if (!repeat) letter(key.toLowerCase());
      } else return false;
      return true;
    },
    frame: (dt) => {
      if (!started || paid !== null) return;
      seconds += dt;
      clock.textContent = `${Math.floor(seconds)} s`;
      clock.classList.toggle('is-late', seconds > RATES.within);
    },
  };
};
