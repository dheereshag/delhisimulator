import './talk.css';
import type { TalkView } from '../game/life/dating/script.ts';
import { el } from './dom.ts';

const AROUND = 2 * Math.PI * 48;

/** The ring a cup has left. During a silence it dries up. */
function ring(left = 1): SVGSVGElement {
  const picture = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  picture.setAttribute('viewBox', '0 0 112 112');
  picture.setAttribute('class', 'napkin-ring');
  picture.setAttribute('aria-hidden', 'true');
  picture.innerHTML = `<circle cx="56" cy="56" r="48"/><circle class="is-left" cx="56" cy="56" r="48" stroke-dasharray="${AROUND * left} ${AROUND}"/>`;
  return picture;
}

/** What people say at a table with him. The scene behind it holds the keys. */
export class Talk {
  private readonly napkin = el('section', 'napkin');
  private words = '';

  constructor(container: HTMLElement) {
    this.napkin.hidden = true;
    this.napkin.setAttribute('aria-live', 'polite');
    this.napkin.setAttribute('aria-label', 'Conversation');
    // A click must not take the keyboard away from the game.
    this.napkin.addEventListener('mousedown', event => event.preventDefault());
    container.append(this.napkin);
  }

  show(view: TalkView | null): void {
    const { napkin } = this;
    napkin.hidden = !view;
    if (!view) return void (this.words = '');
    const words = JSON.stringify([view.name, view.text, view.options]);
    if (words !== this.words) this.write(view);
    this.words = words;
    [...napkin.querySelectorAll('button')].forEach((button, i) => button.setAttribute('aria-current', String(i === view.at)));
    if (view.quiet !== undefined) napkin.querySelector('.is-left')!.setAttribute('stroke-dasharray', `${AROUND * view.quiet} ${AROUND}`);
  }

  private write({ who, name, color, text, options, choose, quiet }: TalkView): void {
    const { napkin } = this;
    napkin.className = 'napkin' + (who === 'note' ? ' is-note' : '');
    napkin.style.setProperty('--hers', color);
    const replies = options.map((label, i) => {
      const button = el('button', '', el('span', '', String(i + 1)), el('span', '', label));
      button.type = 'button';
      button.addEventListener('click', () => choose(i));
      return button;
    });
    napkin.replaceChildren(ring(quiet ?? 0), ...[
      who !== 'note' && el('div', 'napkin-name', name),
      el('p', 'napkin-words', text),
      replies.length > 0 && el('div', 'napkin-replies', ...replies),
      !replies.length && quiet === undefined && el('span', 'napkin-next', 'E · Next'),
    ].filter(part => part !== false));
    napkin.onclick = replies.length ? null : () => choose(0);
  }
}
