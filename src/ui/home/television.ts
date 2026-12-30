import { programmes, type Programme } from '../../game/life/flat/channels.ts';
import { seen } from '../../game/life/flat/pastimes.ts';
import { el } from '../dom.ts';
import { sprite } from './picture.ts';
import { press } from './press.ts';
import { scene } from './scenes.ts';
import type { Build } from './sheet.ts';

/** Seconds that one line stays on the screen, and how often the picture changes. */
const [LINE, BEAT] = [3.4, 0.5];
const NOTE = 'A whole programme takes 10 min. The first three of the day are fun. The same button again brings the next line.';

/** Seven channels, all of them sure of themselves. */
export const television: Build = (context) => {
  // The day may turn while he watches; the evening's guide does not.
  const guide = programmes(context.state());
  let on: Programme | null = null;
  let clock = 0;
  /** It counts when he has seen it to the end. Looking in on all seven is free, and nothing. */
  let over = false;
  const pictures = el('div', 'tube-pictures');
  const words = el('p', 'tube-words');
  const note = el('p', 'tube-note', NOTE);
  words.setAttribute('aria-live', 'polite');

  /** On to the next line, for people who read faster than the news. */
  function skip(): void {
    clock = (line() + 1) * LINE;
  }

  function end(programme: Programme): void {
    const fresh = !seen(context.state(), programme.channel);
    over = true;
    context.run('home:watch', programme.channel);
    note.textContent = fresh ? `That was ${programme.name}. 10 min gone, and you do not want them back.` : 'You knew how that would end.';
  }

  const line = (): number => Math.min((on?.lines.length ?? 1) - 1, Math.floor(clock / LINE));

  function tune(next: Programme): void {
    if (on === next && !over) return skip();
    on = next;
    clock = 0;
    over = false;
    pictures.replaceChildren(...[0, 1].map(beat => sprite(`tv-${next.channel}-${beat}`, () => scene(next.channel, beat), 5)));
    words.textContent = next.lines[0];
    note.textContent = NOTE;
    context.run('home:tune', next.channel);
    context.refresh();
  }

  const buttons = (): HTMLElement => el('div', 'tube-guide', ...guide.map((programme, i) => {
    const button = press(programme.channel, 'tube-channel', () => tune(programme), el('b', '', String(i + 1)), programme.name, seen(context.state(), programme.channel) && el('small', '', 'seen today'));
    button.setAttribute('aria-pressed', String(on === programme));
    return button;
  }));

  return {
    label: 'Television', look: 'tube',
    render: () => [
      el('div', 'tube-screen', on ? pictures : el('p', 'tube-off', 'Seven channels. Pick one with 1 to 7.'), on && words),
      el('h2', '', on ? on.title : 'Nothing is on yet'), buttons(),
      note,
    ],
    key: ({ key, repeat }) => {
      const programme = guide[Number(key) - 1];
      if (programme && !repeat) tune(programme);
      return !!programme;
    },
    frame: (dt) => {
      if (!on) return;
      clock += dt;
      const shown = on.lines[line()];
      if (words.textContent !== shown) words.textContent = shown;
      if (!over && clock >= on.lines.length * LINE) end(on);
      pictures.classList.toggle('is-second', Math.floor(clock / BEAT) % 2 === 1);
    },
    closed: () => context.run('home:up'),
  };
};
