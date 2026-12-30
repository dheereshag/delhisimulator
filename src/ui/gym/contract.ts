import { PLAN_IDS, type PlanId } from '../../game/life/gym.ts';
import { CLAUSES, PLANS, type Clause } from '../../game/life/gym/houses.ts';
import { hasRead, signed } from '../../game/life/gym/membership.ts';
import { el, rupees } from '../dom.ts';
import { loanActs, memberActs, payAct, press, priceOf, receipt, standingLine } from './plans.ts';
import type { Sheet, SheetContext } from './sheet.ts';

/** TwentyFour: very few words, and then a great many that nobody was meant to see. */
class Contract implements Sheet {
  readonly label = 'The TwentyFour contract';
  readonly look = 'glass';
  private plan: PlanId = 'month';
  private at = 0;
  private lamp = false;
  private stood = false;
  private readonly small = el('div', 'glass-small');
  /** Clauses the lamp has been on. Nobody photographs what he cannot see. */
  private readonly seen = new Set<string>();
  private readonly ctx: SheetContext;
  private readonly release = (): void => this.light(false);

  constructor(ctx: SheetContext) {
    this.ctx = ctx;
    addEventListener('pointerup', this.release);
  }

  closed(): void {
    removeEventListener('pointerup', this.release);
  }

  private get signed(): boolean { return signed(this.ctx.state(), this.ctx.house); }

  render(): HTMLElement[] {
    this.small.replaceChildren(...CLAUSES.map((clause, i) => this.clause(clause, i)));
    queueMicrotask(() => this.shine());
    return [
      this.head(),
      el('div', 'glass-prices', ...PLAN_IDS.map(id => this.price(id))),
      el('p', 'glass-sum', this.sum()),
      this.small,
      el('p', 'glass-hint', this.hint()),
      el('div', 'glass-pen', ...this.pen()),
      this.acts(),
    ];
  }

  key({ key, code, repeat }: KeyboardEvent): boolean {
    if (code === 'Space') {
      if (!repeat) this.light(true);
      return true;
    }
    if (code === 'KeyE' && document.activeElement instanceof HTMLDialogElement) {
      const { id } = CLAUSES[this.at];
      if (this.seen.has(id)) this.ctx.run('gym:read', id);
      return true;
    }
    const step = Number(key === 'ArrowDown') - Number(key === 'ArrowUp');
    if (step) this.move(step);
    return !!step;
  }

  keyUp({ code }: KeyboardEvent): void {
    if (code === 'Space') this.light(false);
  }

  // --- The small print ---

  /** Moves the pool of light without drawing the sheet again. */
  private shine(): void {
    const { small } = this;
    small.classList.toggle('is-lit', this.lamp);
    const clause = small.children[this.at] as HTMLElement | undefined;
    if (!clause) return;
    for (const child of small.children) child.classList.toggle('is-near', child === clause);
    clause.scrollIntoView({ block: 'nearest' });
  }

  private move(step: number): void {
    this.at = (this.at + step + CLAUSES.length) % CLAUSES.length;
    if (this.lamp) this.seen.add(CLAUSES[this.at].id);
    this.ctx.refresh();
  }

  private light(on: boolean): void {
    if (this.lamp === on) return;
    this.lamp = on;
    this.seen.add(CLAUSES[this.at].id);
    this.ctx.refresh();
  }

  private clause({ id, no, text }: Clause, i: number): HTMLElement {
    const { life: { gym } } = this.ctx.state();
    const line = el('p', `glass-clause ${gym.struck.includes(id) ? 'is-struck' : ''} ${gym.read.includes(id) ? 'is-kept' : ''}`, el('b', '', `${no}.`), ` ${text}`);
    line.addEventListener('pointerdown', () => {
      this.at = i;
      this.light(true);
    });
    return line;
  }

  private hint(): string {
    if (this.lamp) return 'Your phone is lighting it';
    const known = CLAUSES.some(({ id }) => hasRead(this.ctx.state(), id));
    return `Hold Space to light the small print · ↑ ↓ moves · E photographs it${known ? '' : ' · nobody ever has'}`;
  }

  private pen(): HTMLElement[] {
    const { ctx } = this;
    const { id, no, strike } = CLAUSES[this.at];
    const { life: { gym } } = ctx.state();
    const known = gym.read.includes(id);
    const lit = this.seen.has(id);
    const acts = [press({ key: 'keep', label: known ? `Clause ${no} is in your phone` : `Photograph clause ${no}`, note: known || lit ? undefined : 'Light it first', disabled: known || !lit, run: () => ctx.run('gym:read', id) })];
    if (strike && !this.signed) {
      const gone = gym.struck.includes(id);
      acts.push(press({ key: 'strike', label: gone ? 'Crossed out' : strike, note: known ? undefined : 'Read it first', disabled: gone || !known, run: () => ctx.run('gym:strike', id) }));
    }
    return acts;
  }

  // --- The large print ---

  private head(): HTMLElement {
    const line = this.stood && !this.signed ? 'Please sit. The joining fee has just been waived.' : standingLine(this.ctx.state(), this.ctx.house) ?? 'Always.';
    return el('header', '', el('h2', '', '24'), el('p', '', line));
  }

  private price(id: PlanId): HTMLElement {
    const { state, house } = this.ctx;
    const { label, days } = PLANS[id];
    const button = el('button', 'glass-price', el('span', '', label), el('strong', '', rupees(priceOf(state(), house, id))), el('span', '', days === 1 ? '1 day' : `${days} days`));
    button.type = 'button';
    button.dataset.key = id;
    button.setAttribute('aria-pressed', String(id === this.plan));
    button.addEventListener('click', () => {
      this.plan = id;
      this.ctx.refresh();
    });
    return button;
  }

  private sum(): string {
    return receipt(this.ctx.state(), this.ctx.house, this.plan).map(([label, amount]) => `${label} ${rupees(amount)}`).join('  +  ').replaceAll('+  ', '+ ');
  }

  private acts(): HTMLElement {
    const { ctx, plan } = this;
    const pay = payAct(ctx, plan);
    const main = this.signed ? pay : { ...pay, label: `Sign · ${rupees(priceOf(ctx.state(), ctx.house, plan))}` };
    return el('div', 'gym-acts', press(main, 'is-main'), this.standUp(), ...[...loanActs(ctx, plan), ...memberActs(ctx)].map(act => press(act)));
  }

  private standUp(): HTMLElement | null {
    const { ctx } = this;
    if (ctx.state().life.gym.haggled || this.signed) return null;
    return press({ key: 'stand', label: 'Stand up to leave', run: () => {
      this.stood = true;
      ctx.run('gym:stand');
    } });
  }
}

export const contract = (ctx: SheetContext): Sheet => new Contract(ctx);
