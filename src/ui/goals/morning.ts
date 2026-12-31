import type { DayCard } from '../../game/life/quests/morning.ts';
import { el, icon, rupees } from '../dom.ts';

/** He may be holding a key down from getting up, so the first moment does not count. Walking off leaves time to read. */
const GRACE = { any: 1500, walking: 7000 } as const;
const WALKING = /^(Key[WASD]|Arrow)/;
const STAYS = 16_000;

const line = (picture: string, text: string): HTMLElement => el('div', 'daycard-line', icon(picture, 'size-5'), el('span', '', text));

function build({ day, earned, spent, wages, moment, skills, near, sky, tasks, teaser }: DayCard): HTMLElement {
  return el('aside', 'daycard',
    el('header', '', icon(sky.icon, 'size-7'), el('b', '', `Day ${day}`), el('span', '', `up to ${sky.warm}°`)),
    el('div', '', sky.text),
    (earned > 0 || spent > 0) && el('div', 'daycard-money', earned > 0 && el('span', '', `Earned ${rupees(earned)}`), spent > 0 && el('span', '', `Spent ${rupees(spent)}`)),
    wages && line('cash', wages),
    moment && line('heart', moment),
    skills.length > 0 && line('q-skills', skills.map(({ label, points }) => `${label} +${points}`).join(', ')),
    near && line('q-medal', near.left),
    tasks.length > 0 && el('div', '', el('b', '', 'On the notice board'), el('ul', '', ...tasks.map(text => el('li', '', text)))),
    teaser && line('q-star', teaser));
}

/** Yesterday and today at a glance, beside the street and never in front of it. Any key puts it away. */
export class Morning {
  private readonly container: HTMLElement;
  private card: HTMLElement | null = null;
  private since = 0;
  private timer = 0;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  show(card: DayCard | null): void {
    this.hide();
    if (!card) return;
    this.card = build(card);
    this.card.setAttribute('role', 'status');
    this.since = performance.now();
    // Under everything else, so that whatever is said comes before it.
    this.container.prepend(this.card);
    addEventListener('keydown', this.onKey, { capture: true });
    this.timer = window.setTimeout(() => this.hide(), STAYS);
  }

  private readonly onKey = ({ code, repeat }: KeyboardEvent): void => {
    const grace = WALKING.test(code) ? GRACE.walking : GRACE.any;
    if (!repeat && performance.now() - this.since > grace) this.hide();
  };

  private hide(): void {
    clearTimeout(this.timer);
    removeEventListener('keydown', this.onKey, { capture: true });
    const { card } = this;
    this.card = null;
    if (card) card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).onfinish = () => card.remove();
  }
}
