import { practice, share, SONGS, songsOpen, STRINGS, TIERS, tierOf, touch, untilNext, type Note, type Song, type Touch } from '../../game/life/flat/guitar.ts';
import { bar, el } from '../dom.ts';
import { press } from './press.ts';
import type { Build, SheetContext } from './sheet.ts';
import { strike } from './strings.ts';

const KEYS = ['A', 'S', 'D', 'F'] as const;
/** Seconds a note is on its way along the string, and a breath before the first one. */
const [TRAVEL, COUNT_IN] = [2.2, 2.4];
/** Where the sound hole is, as a share of the neck. */
const HOLE = 0.14;
const WORDS: Record<Touch, string> = { clean: 'Clean', dull: 'Dull', missed: 'Missed' };

interface Round { song: Song; at: number; touches: (Touch | null)[]; strays: number; markers: HTMLElement[]; done: boolean }

/** What he tells himself, by how much of the song could be heard. */
const verdict = (part: number): string => part > 0.92 ? 'That was the song. All of it. In order.' : part > 0.7 ? 'You could tell which song it was. You could even like it.' :
  part > 0.4 ? 'The song was in there. It got out in places.' : 'The song has asked not to be named.';

function songList(context: SheetContext, begin: (song: Song) => void): HTMLElement {
  const state = context.state();
  const open = songsOpen(state);
  return el('ol', 'neck-songs', ...SONGS.map(({ id, title, about }, i) => {
    const best = state.life.flat.guitar.best[id];
    const row = press(id, 'neck-song', () => begin(SONGS[i]), el('b', '', i < open ? title : 'Something harder'),
      el('span', '', i < open ? about : i === open ? `After ${untilNext(state)} more points of practice` : 'After that'), best !== undefined && el('i', '', `${Math.round(best * 100)}%`));
    row.disabled = i >= open;
    return el('li', '', row);
  }));
}

function progress(context: SheetContext): HTMLElement {
  const state = context.state();
  const tier = tierOf(state);
  const next = TIERS[tier + 1];
  const from = TIERS[tier].from;
  return el('div', 'neck-tier', el('b', '', TIERS[tier].name), el('span', '', TIERS[tier].learnt),
    next ? bar((practice(state) - from) / (next.from - from), 'var(--color-bulb)', 'h-2') : null);
}

/** Four strings, four keys, and a song that comes down the neck towards the hole. */
export const guitar: Build = (context) => {
  let round: Round | null = null;
  let played = false;
  let last: { touches: Touch[]; strays: number; song: Song } | null = null;
  const neck = el('div', 'neck');
  const word = el('p', 'neck-word');

  function begin(song: Song): void {
    last = null;
    round = { song, at: -COUNT_IN, touches: song.notes.map(() => null), strays: 0, markers: song.notes.map(marker), done: false };
    neck.replaceChildren(...strings(), ...round.markers);
    word.textContent = 'Press the key when the note reaches the ring. Extra notes spoil the song.';
    context.refresh();
  }

  function strings(): HTMLElement[] {
    return Array.from({ length: STRINGS }, (_, i) => {
      const line = press('string-' + i, 'neck-string', () => hit(i), el('kbd', '', KEYS[i]));
      line.style.top = `${(i + 0.5) / STRINGS * 100}%`;
      line.style.setProperty('--thick', `${4 - i * 0.8}px`);
      line.tabIndex = -1;
      line.setAttribute('aria-label', `String ${KEYS[i]}`);
      return line;
    });
  }

  function marker({ string }: Note): HTMLElement {
    const dot = el('i', 'neck-note', KEYS[string]);
    dot.style.top = `${(string + 0.5) / STRINGS * 100}%`;
    return dot;
  }

  function hit(string: number): void {
    if (!round || round.done) return;
    const { song: { notes }, touches, at, markers } = round;
    const state = context.state();
    const tier = tierOf(state);
    let nearest = -1;
    for (const [i, note] of notes.entries()) {
      if (touches[i] || note.string !== string || Math.abs(note.at - at) > 0.32) continue;
      if (nearest < 0 || Math.abs(note.at - at) < Math.abs(notes[nearest].at - at)) nearest = i;
    }
    if (nearest < 0) return stray(string);
    const how = touch(notes[nearest].at - at, tier);
    touches[nearest] = how;
    markers[nearest].className = 'neck-note is-' + how;
    strike(notes[nearest].hz, how, tier, state.muted);
    word.textContent = WORDS[how];
    shake(string, how);
  }

  /** Nothing was asked of that string just now. */
  function stray(string: number): void {
    round!.strays++;
    word.textContent = 'Nobody wrote that one';
    shake(string, 'dull');
  }

  function shake(string: number, how: Touch): void {
    const line = neck.querySelectorAll<HTMLElement>('.neck-string')[string];
    line.classList.remove('is-clean', 'is-dull', 'is-missed');
    void line.offsetWidth;
    line.classList.add('is-' + how);
  }

  function move({ song: { notes }, at, touches, markers }: Round): void {
    for (const [i, note] of notes.entries()) {
      const ahead = note.at - at;
      if (!touches[i] && ahead < -0.24) {
        touches[i] = 'missed';
        markers[i].className = 'neck-note is-missed';
        word.textContent = WORDS.missed;
      }
      const shown = ahead < TRAVEL && ahead > -0.5;
      markers[i].style.visibility = shown ? 'visible' : 'hidden';
      if (shown) markers[i].style.left = `${(HOLE + (1 - HOLE) * ahead / TRAVEL) * 100}%`;
    }
  }

  function finish({ song, touches, strays }: Round): void {
    round = null;
    played = true;
    last = { song, strays, touches: touches.map(one => one ?? 'missed') };
    context.run('home:strum', `${song.id} ${share(last.touches, strays).toFixed(3)}`);
    context.refresh();
  }

  function result(): HTMLElement | null {
    if (!last) return null;
    const { touches, strays, song } = last;
    const part = share(touches, strays);
    const count = (kind: Touch): number => touches.filter(one => one === kind).length;
    return el('div', 'neck-result', el('strong', '', `${Math.round(part * 100)}%`),
      el('p', '', verdict(part)), el('p', '', `${count('clean')} clean, ${count('dull')} dull, ${count('missed')} missed${strays ? `, ${strays} that nobody wrote` : ''}`),
      press('again', 'neck-again', () => begin(song), 'Play it again, 15 min'));
  }

  return {
    label: 'Guitar', look: 'guitar',
    render: () => round ? [el('h2', '', round.song.title), neck, word] : [el('h2', '', last ? last.song.title : 'What shall it be?'), result(), songList(context, begin), progress(context)],
    key: ({ code, repeat }) => {
      const string = (KEYS as readonly string[]).indexOf(code.replace('Key', ''));
      if (!round || string < 0) return false;
      if (!repeat) hit(string);
      return true;
    },
    frame: (dt) => {
      if (!round) return;
      round.at += dt;
      move(round);
      if (round.at > round.song.notes.at(-1)!.at + 1) finish(round);
    },
    closed: () => { if (played) context.run('home:strummed'); },
  };
};
