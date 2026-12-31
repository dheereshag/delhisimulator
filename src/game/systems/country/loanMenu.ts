import { rupees } from '../../format.ts';
import type { Quote } from '../../life/loans.ts';
import type { MenuOption } from '../../types.ts';

/** What the bank offers, one line for each length. The option's id is the number of weeks. One refusal is enough to read. */
export const loanOptions = (quotes: readonly Quote[]): MenuOption[] => quotes.every(({ refusal }) => refusal)
  ? quotes.slice(0, 1).map(({ down, refusal }) => ({ id: 'loan', icon: 'cash', disabled: true, label: `Loan from ${rupees(down)} down · ${refusal}` }))
  : quotes.map(({ weeks, down, emi, refusal }) => ({ id: String(weeks), icon: 'cash', disabled: !!refusal, label: `Loan · ${rupees(down)} now, ${rupees(emi)} a week for ${weeks} weeks${refusal ? ` · ${refusal}` : ''}` }));
