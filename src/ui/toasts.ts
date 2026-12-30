import { el, icon, TONES } from './dom.ts';
import { merge, staying, type Notice } from './toasts/merge.ts';

const ROOM = 3;
/** Milliseconds between two looks at whether he has eyes for them again. */
const LOOK = 300;

/** Short notes above the telephone, where they cover neither faces nor what these say. They wait while he is busy with something. */
export class Toasts {
  private readonly stack = el('div', 'toasts');
  private readonly busy: () => boolean;
  private waiting: Notice[] = [];
  private timer = 0;

  constructor(container: HTMLElement, busy: () => boolean) {
    this.busy = busy;
    this.stack.setAttribute('role', 'status');
    container.append(this.stack);
  }

  add(notice: Notice): void {
    this.waiting.push(notice);
    this.look();
  }

  private readonly look = (): void => {
    clearTimeout(this.timer);
    const room = ROOM - this.stack.children.length;
    if (!this.busy() && room > 0) {
      for (const notice of merge(this.waiting, room)) this.show(notice);
      this.waiting = [];
    }
    if (this.waiting.length) this.timer = window.setTimeout(this.look, LOOK);
  };

  private show(notice: Notice): void {
    const { title, text, tone = 'info', icon: picture } = notice;
    const box = el('div', 'toast', picture && icon(picture, 'size-6'),
      el('div', 'leading-tight', el('div', 'text-xs font-bold', title), text && el('div', 'text-[11px] font-normal', text)));
    box.style.borderLeftColor = TONES[tone];
    this.stack.append(box);
    box.animate([{ transform: 'translateX(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
    setTimeout(() => {
      box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => box.remove();
    }, staying(notice));
  }
}
