import './goals.css';
import { heroSprite, signature } from '../../game/art/hero.ts';
import { keepsake } from '../../game/art/quests/pictures.ts';
import type { GameBridge } from '../../game/bridge.ts';
import { figureOf } from '../../game/life/body.ts';
import { guestsAt } from '../../game/life/quests/ending.ts';
import type { Leaf } from '../../game/life/quests/pages.ts';
import { Patience } from '../../game/patience.ts';
import type { SimState } from '../../game/types.ts';
import { el, icon, resumeIfClear } from '../dom.ts';
import { sprite } from '../home/picture.ts';
import { CHOOSING } from '../press.ts';

/** The picture that closed a chapter, with him as he looks today and whoever is close to him. */
export function chapterPicture(state: SimState, id: string, scale: number): HTMLImageElement {
  const figure = figureOf(state);
  const guests = guestsAt(state);
  return sprite(`keepsake-${id}-${signature(figure)}-${guests.join('-')}`, () => keepsake(id, { hero: heroSprite(figure), guests }), scale);
}

/** Pages of his story, one at a time. The street waits while he reads. */
export class Pages {
  private readonly dialog = el('dialog', 'trunkleaf pointer-events-auto');
  private readonly bridge: GameBridge;
  private leaves: readonly Leaf[] = [];
  private at = 0;
  private readonly patience = new Patience();
  private state: SimState | null = null;

  constructor(container: HTMLElement, bridge: GameBridge) {
    this.bridge = bridge;
    this.dialog.tabIndex = -1;
    bridge.subscribe(({ state }) => { this.state = state; });
    this.dialog.addEventListener('close', () => resumeIfClear(bridge));
    this.dialog.addEventListener('keyup', event => event.stopPropagation());
    this.dialog.addEventListener('keydown', this.onKey);
    container.append(this.dialog);
  }

  get open(): boolean {
    return this.dialog.open;
  }

  show(leaves: readonly Leaf[]): void {
    if (!leaves.length || !this.state) return;
    this.leaves = leaves;
    this.at = 0;
    this.bridge.getCommands()?.setPaused(true);
    if (!this.open) this.dialog.showModal();
    this.draw();
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (!CHOOSING.has(event.code)) return;
    event.preventDefault();
    if (this.patience.hears(performance.now()) && !event.repeat) this.next();
  };

  private next(): void {
    this.at++;
    if (this.at < this.leaves.length) this.draw();
    else this.dialog.close();
  }

  private draw(): void {
    this.patience.ask(performance.now());
    const { kind, over, title, lines, from, picture, reward, rows, next } = this.leaves[this.at];
    const onward = el('button', 'trunkleaf-next', `${next} (E)`);
    onward.type = 'button';
    onward.addEventListener('click', () => this.next());
    this.dialog.className = `trunkleaf pointer-events-auto is-${kind} ${picture ? 'has-picture' : ''}`;
    this.dialog.setAttribute('aria-label', `${over}: ${title}`);
    this.dialog.replaceChildren(
      ...picture ? [el('div', 'trunkleaf-picture', chapterPicture(this.state!, picture, 3))] : [],
      el('div', 'trunkleaf-text',
        el('div', '', el('div', 'trunkleaf-over', over), el('h2', '', title)),
        kind === 'photo' && from && el('div', 'trunkleaf-from', from),
        rows && el('dl', '', ...rows.flatMap(([label, value]) => [el('dt', '', label), el('dd', '', value)])),
        ...lines.map(line => el('p', '', line)),
        kind === 'letter' && from && el('div', 'trunkleaf-from', from),
        reward && el('div', 'trunkleaf-envelope', icon('mail', 'size-6'), reward),
        onward));
    this.dialog.scrollTop = 0;
    onward.focus({ preventScroll: true });
  }
}
