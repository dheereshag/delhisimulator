import type { Cue } from '../audio.ts';
import type { Tone } from '../bridge.ts';
import { rupees } from '../format.ts';
import { borrowCash, closeLoan, payArrears, redeemBy, type Loan, type LoanNews } from '../life/loans.ts';
import type { SimState } from '../types.ts';
import type { System, World } from './world.ts';

interface Message { title: (news: LoanNews) => string; text: string; tone: Tone; icon: string; cue: Cue }

/** What his phone says when the bank has something to tell him. Ordinary instalments are not worth a message. */
const MESSAGES: Partial<Record<LoanNews['kind'], Message>> = {
  taken: { title: ({ label }) => `Loan approved · ${label}`, text: 'Dear customer, congratulations. We now know where you live.', tone: 'info', icon: 'bank', cue: 'stamp' },
  late: { title: ({ label }) => `Instalment missed · ${label}`, text: 'A small penalty and a long text message. Pay in the Bank app before next Saturday.', tone: 'bad', icon: 'bank', cue: 'message' },
  agents: { title: ({ label, amount }) => `${rupees(amount)} overdue · ${label}`, text: 'Two polite men asked the whole lane where you live.', tone: 'bad', icon: 'bank', cue: 'phone' },
  notice: { title: ({ label }) => `Final notice · ${label}`, text: 'One more missed Saturday and they come with a truck.', tone: 'bad', icon: 'towtruck', cue: 'phone' },
  seized: { title: ({ label }) => `Taken by the bank · ${label}`, text: 'Pay everything overdue by {day} and it comes back. After that it is auctioned.', tone: 'bad', icon: 'towtruck', cue: 'clank' },
  redeemed: { title: ({ label }) => `Yours again · ${label}`, text: 'It has a new scratch. The yard says it was always there.', tone: 'good', icon: 'towtruck', cue: 'quest' },
  auction: { title: ({ label, amount }) => `Auctioned for ${rupees(amount)} · ${label}`, text: 'The debt is settled first. The Bank app has the arithmetic.', tone: 'bad', icon: 'gavel', cue: 'bell' },
  closed: { title: ({ label }) => `Paid off · ${label}`, text: 'Nobody owns a piece of you any more. Not that piece, anyway.', tone: 'gold', icon: 'bank', cue: 'quest' },
};

/** The same news about a home, which nobody takes away on a truck. */
const AT_HOME: Partial<Record<LoanNews['kind'], string>> = {
  agents: 'Mr. Khanna from the bank is standing at your door. He is more embarrassed than you are, and he can help.',
  notice: 'One more missed Saturday and the bank changes the lock. Let a room, ask Mr. Khanna, pay a part: today is still early enough.',
  seized: 'There is a new lock on the door. Pay everything overdue by {day} and the home is yours again. After that it is auctioned.',
  redeemed: 'The old key fits again. Your furniture is waiting in Lane No. 9.',
  closed: 'Every brick of it. Even the one behind the calendar.',
};
export const HOME_LOAN = 'your home';

/** What the bank has taken from him and not yet sold, by the name it has in the news. */
export const taken = ({ life: { loans } }: SimState, label: string): Loan | undefined =>
  loans.active.find((loan) => loan.label === label && loan.auctionDay !== null);

function wordsOf(state: SimState, { kind, label }: LoanNews): string {
  const text = label === HOME_LOAN && AT_HOME[kind] || MESSAGES[kind]!.text;
  const loan = taken(state, label);
  return text.replace('{day}', loan ? redeemBy(loan) : 'the auction');
}

/** Loans and everything that comes from not paying them. The rules are in life/loans.ts. */
export function createBank(world: World): System {
  function tell(before: SimState): void {
    const { news } = world.state.life.loans;
    const known = news.indexOf(before.life.loans.news[0]);
    for (const item of news.slice(0, known < 0 ? news.length : known).reverse()) {
      const message = MESSAGES[item.kind];
      if (!message) continue;
      world.toast(message.title(item), { text: wordsOf(world.state, item), tone: message.tone, icon: item.label === HOME_LOAN && message.icon === 'towtruck' ? 'notice' : message.icon });
      world.audio.cue(message.cue);
    }
  }

  function change(next: (state: SimState) => SimState): void {
    const before = world.state;
    world.apply(next);
    tell(before);
  }

  return {
    time: tell,
    command: (action, arg) => {
      if (action === 'bank:borrow') change((state) => borrowCash(state, Number(arg)));
      else if (action === 'bank:pay') change((state) => payArrears(state, Number(arg)));
      else if (action === 'bank:close') change((state) => closeLoan(state, Number(arg)));
      else return false;
      return true;
    },
  };
}
