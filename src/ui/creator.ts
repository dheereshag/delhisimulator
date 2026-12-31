import { Howl } from 'howler';
import { firstDraft, type Draft } from '../game/life/body.ts';
import { el } from './dom.ts';
import { formRows, shuffled, type FormRow } from './creator/fields.ts';
import { OPENING, remarkOn, type Field, type Remark } from './creator/landlady.ts';
import { Stage } from './creator/stage.ts';

const PREJUDICE = 'Some people here will treat these differently. That is about them.';
/** Milliseconds between her opening questions, and before she goes on to something else. */
const PATIENCE = 3200;

const wait = (ms: number): Promise<void> => new Promise(done => setTimeout(done, ms));
const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The first time the street has anything to say, its HUD appears. A street that never does must not keep him here. */
async function streetDrawn(): Promise<void> {
  const hud = document.getElementById('hud');
  for (let waited = 0; hud?.hidden && waited < 10_000; waited += 50) await wait(50);
}

/**
 * He is measured against the door while his landlady fills in her form. Resolves with his answers once he has moved
 * in, or with null if he goes back. After moving in the screen stays up until the street behind it has been drawn.
 */
export function openCreator(): Promise<Draft | null> {
  return new Promise(done => new Creator(done));
}

class Creator {
  private draft = firstDraft();
  private readonly stage = new Stage(this.draft);
  private readonly rows: FormRow[] = formRows((field, change) => this.change(field, change));
  private readonly remark = el('p', 'creator-remark');
  private readonly stamp = el('b', 'creator-stamp', 'Moved in');
  private readonly buttons = [
    this.button('Shuffle', () => this.shuffle()), this.button('Back', () => this.goBack()), this.button('Move in', () => void this.moveIn(), 'creator-go'),
  ];
  private readonly form = this.buildForm();
  private readonly screen = el('section', 'creator', this.stage.root, this.remark, this.form);
  private readonly done: (draft: Draft | null) => void;
  /** The title screen, which nobody should be able to reach through the form. */
  private readonly behind = ([...document.body.children] as HTMLElement[]).filter(element => !element.inert);
  private talk = 0;
  private finished = false;

  constructor(done: (draft: Draft | null) => void) {
    this.done = done;
    this.screen.setAttribute('role', 'dialog');
    this.screen.setAttribute('aria-labelledby', 'creator-title');
    this.remark.setAttribute('aria-live', 'polite');
    // On the window, because a click beside the form takes the focus away from it.
    addEventListener('keydown', this.press, true);
    this.block(true);
    this.refresh();
    document.body.append(this.screen);
    this.buttons[2].focus({ preventScroll: true });
    this.open(0);
  }

  // --- The form ---

  private buildForm(): HTMLElement {
    const title = el('h2', 'creator-title', 'Tenant form');
    title.id = 'creator-title';
    const lines = this.rows.flatMap(({ field, root }) => field === 'height' ? [root, el('p', 'creator-note', PREJUDICE)] : [root]);
    return el('div', 'creator-paper', el('div', 'creator-sheet', title, el('div', 'creator-lines', ...lines), el('div', 'creator-buttons', ...this.buttons), this.stamp));
  }

  private button(label: string, press: () => void, className = ''): HTMLButtonElement {
    const button = el('button', `creator-button ${className}`, label);
    button.type = 'button';
    button.addEventListener('click', press);
    return button;
  }

  private refresh(): void {
    for (const row of this.rows) row.refresh(this.draft);
  }

  private change(field: Field, change: (draft: Draft) => Draft): void {
    if (this.finished) return;
    this.draft = change(this.draft);
    this.refresh();
    this.stage.show(this.draft, field);
    const remark = remarkOn(field, this.draft);
    if (remark) this.say(remark);
  }

  private shuffle(): void {
    this.change('hair', shuffled);
    this.say({ who: 'Landlady', words: 'One moment. I was writing about the other one.' });
  }

  // --- Keys: up and down choose the line, left and right the answer ---

  private readonly press = (event: KeyboardEvent): void => {
    // The alarm is already ringing behind the door, and Enter would answer it.
    if (this.finished) return event.stopImmediatePropagation();
    if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    const { code, target } = event;
    const typing = target instanceof HTMLInputElement;
    const keys: Record<string, () => unknown> = {
      ArrowUp: () => this.move(-1), ArrowDown: () => this.move(1),
      ArrowLeft: () => !typing && this.turn(-1), ArrowRight: () => !typing && this.turn(1),
      Escape: () => this.goBack(), KeyR: () => !typing && this.shuffle(),
      Enter: () => target !== this.buttons[0] && target !== this.buttons[1] && void this.moveIn(),
    };
    // Otherwise the page scrolls, or the focused button is pressed as well.
    if (code in keys && keys[code]() !== false) event.preventDefault();
  };

  private block(blocked: boolean): void {
    for (const element of this.behind) element.inert = blocked;
  }

  private get at(): number {
    return this.rows.findIndex(({ root }) => root.contains(document.activeElement));
  }

  private move(by: number): void {
    const { at, rows } = this;
    const next = at < 0 ? (by < 0 ? rows.length - 1 : 0) : at + by;
    if (next < 0 || next === rows.length) this.buttons[2].focus();
    else rows[next].focus();
  }

  private turn(by: number): void {
    const row = this.rows[this.at];
    if (row) return this.change(row.field, draft => row.step(draft, by));
    const button = this.buttons.indexOf(document.activeElement as HTMLButtonElement);
    this.buttons[(Math.max(0, button) + by + this.buttons.length) % this.buttons.length].focus();
  }

  // --- What is said ---

  private open(line: number): void {
    this.say(OPENING[line]);
    if (line + 1 < OPENING.length) this.talk = window.setTimeout(() => this.open(line + 1), PATIENCE);
  }

  private say({ who, words }: Remark): void {
    clearTimeout(this.talk);
    this.remark.replaceChildren(el('span', '', who), words);
  }

  // --- The way out ---

  private goBack(): void {
    if (this.finished) return;
    this.block(false);
    this.close();
    this.done(null);
  }

  private close(): void {
    this.finished = true;
    clearTimeout(this.talk);
    removeEventListener('keydown', this.press, true);
    this.stage.destroy();
    this.screen.remove();
  }

  /** The stamp comes down, and only then does the street begin to load, which takes a moment nobody notices. */
  private async moveIn(): Promise<void> {
    if (this.finished) return;
    this.finished = true;
    clearTimeout(this.talk);
    this.screen.classList.add('stamped');
    new Howl({ src: ['sounds/stamp.wav'], volume: 0.22, autoplay: true });
    await wait(calm() ? 120 : 620);
    this.block(false);
    this.done(this.draft);
    await wait(300);
    new Howl({ src: ['sounds/door-open.wav'], volume: 0.06, autoplay: true });
    await Promise.all([this.stage.leave(), streetDrawn()]);
    this.screen.classList.add('leaving');
    await wait(450);
    this.close();
  }
}
