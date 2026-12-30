import { placeOf, typos, type ApologyTicket, type FilingTicket, type InvoiceTicket, type MemoTicket, type RedactTicket, type StampTicket } from '../../../game/life/office/tickets/paper.ts';
import { el, rupees } from '../../dom.ts';
import { digit, step, type Launch } from './program.ts';

const press = (className: string, onClick: () => void, ...children: Parameters<typeof el>[2][]): HTMLButtonElement => {
  const button = el('button', className, ...children);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
};

// --- BillFold ---

/** Two heaps of paper slips. A thread goes from an order to its bill, and one bill gets the red stamp. */
export const invoice: Launch<InvoiceTicket> = ({ orders, invoices }, machine) => {
  let held: number | null = null;
  let left = orders.length;
  const slip = ({ client, amount }: { client: string; amount: number }, onClick: () => void): HTMLButtonElement => press('pc-slip', onClick, el('b', '', client), el('span', '', rupees(amount)));
  const wanted = orders.map((order, i) => slip(order, () => hold(i)));
  const bills = invoices.map((bill, i) => slip(bill, () => match(i)));
  const query = press('pc-button', () => stamp(), 'Nobody ordered the one that is left');
  query.disabled = true;

  function hold(i: number): void {
    held = i;
    wanted.forEach((one, j) => one.classList.toggle('is-on', i === j));
    machine.note(`${orders[i].client}, ${rupees(orders[i].amount)}. Where is the bill?`);
  }
  function match(i: number): void {
    if (held === null) return machine.note('Pick the order first');
    if (invoices[i].order !== held) return machine.mistake(invoices[i].client === orders[held].client ? 'Right name, wrong sum. Look twice' : 'That is somebody else’s bill');
    for (const one of [wanted[held], bills[i]]) {
      one.disabled = true;
      one.classList.remove('is-on');
      one.classList.add('is-paid');
    }
    held = null;
    left--;
    query.disabled = left > 0;
    machine.note(left ? `${left} to go` : 'And one bill that nobody ordered');
    if (left) wanted.find((one) => !one.disabled)!.focus();
    else query.focus();
  }
  function stamp(): void {
    bills[invoices.findIndex(({ order }) => order === null)].classList.add('is-query');
    machine.done();
  }
  return {
    body: el('div', 'pc-bills', el('section', '', el('h4', '', 'Orders'), ...wanted), el('section', '', el('h4', '', 'Bills'), ...bills), query),
    key: ({ key }) => {
      const side = bills.includes(document.activeElement as HTMLButtonElement) ? bills : wanted;
      if (key === 'ArrowDown') step(side, 1);
      else if (key === 'ArrowUp') step(side, -1);
      else if (key === 'ArrowRight') step(bills, 1);
      else if (key === 'ArrowLeft') step(wanted, 1);
      else return false;
      return true;
    },
  };
};

// --- Drawer 3 ---

/** A drawer seen from the front, tabs up. A folder goes into a gap. */
export const filing: Launch<FilingTicket> = ({ drawer, folders }, machine) => {
  const inside = [...drawer];
  const waiting = [...folders];
  const rail = el('div', 'pc-drawer');
  const hand = el('div', 'pc-hand');
  const put = (gap: number): void => {
    const [folder] = waiting;
    if (gap !== placeOf(inside, folder)) return machine.mistake(gap > placeOf(inside, folder) ? `${folder} belongs further to the front` : `${folder} belongs further to the back`);
    inside.splice(gap, 0, folder);
    waiting.shift();
    if (!waiting.length) return machine.done();
    machine.note(`${waiting.length} on the desk`);
    show(gap);
  };
  function show(focus = 0): void {
    const gap = (i: number): HTMLElement => {
      const button = press('pc-gap', () => put(i));
      button.setAttribute('aria-label', i ? `After ${inside[i - 1]}` : 'At the very front');
      return button;
    };
    rail.replaceChildren(gap(0), ...inside.flatMap((name, i) => [el('div', 'pc-tab', name), gap(i + 1)]));
    hand.replaceChildren(el('small', '', 'In your hand'), el('div', 'pc-tab is-held', waiting[0]));
    requestAnimationFrame(() => (rail.querySelectorAll<HTMLElement>('.pc-gap')[focus])?.focus({ preventScroll: true }));
  }
  show();
  return {
    body: el('div', 'pc-cabinet', hand, rail),
    key: ({ key }) => {
      const gaps = [...rail.querySelectorAll<HTMLElement>('.pc-gap')];
      if (key === 'ArrowRight' || key === 'ArrowDown') step(gaps, 1);
      else if (key === 'ArrowLeft' || key === 'ArrowUp') step(gaps, -1);
      else return false;
      return true;
    },
  };
};

// --- FormFeed ---

/** One claim after another on perforated paper. Two rubber stamps. */
export const stamp: Launch<StampTicket> = ({ limit, claims }, machine) => {
  let at = 0;
  const paper = el('div', 'pc-claim');
  const show = (): void => {
    const { who, what, amount, receipt } = claims[at];
    paper.replaceChildren(
      el('small', '', `Claim ${at + 1} of ${claims.length}`), el('b', '', who), el('span', '', what), el('strong', '', rupees(amount)),
      el('em', receipt ? '' : 'is-missing', receipt ? 'Receipt attached' : 'Receipt: “my dog”'));
  };
  const why = (): string => {
    const { amount, receipt } = claims[at];
    return amount > limit ? `Over ${rupees(limit)}` : !receipt ? 'No receipt' : 'That is not a work expense';
  };
  const decide = (yes: boolean): void => {
    const { ok } = claims[at];
    if (yes !== ok) return machine.mistake(ok ? 'That one was fine. Read the card again' : why());
    paper.dataset.stamp = yes ? 'Paid' : 'No';
    paper.classList.remove('is-fed');
    void paper.offsetWidth;
    paper.classList.add('is-fed');
    if (++at === claims.length) return machine.done();
    show();
  };
  show();
  return {
    body: el('div', 'pc-claims',
      el('aside', 'pc-card', el('b', '', 'We pay when'), el('span', '', 'it is for work'), el('span', '', `it is ${rupees(limit)} or less`), el('span', '', 'there is a receipt')),
      paper, el('div', 'pc-stamps', press('pc-rubber is-yes', () => decide(true), 'Y  Pay'), press('pc-rubber is-no', () => decide(false), 'N  Refuse'))),
    key: ({ key }) => {
      if (key === 'y' || key === 'Y' || key === 'ArrowLeft') decide(true);
      else if (key === 'n' || key === 'N' || key === 'ArrowRight') decide(false);
      else return false;
      return true;
    },
  };
};

// --- Marker ---

/** A typed letter and a fat black pen. */
export const redact: Launch<RedactTicket> = ({ rule, words }, machine) => {
  let left = words.filter(({ secret }) => secret).length;
  const send = press('pc-button is-main', () => left ? machine.mistake(`${left === 1 ? 'One thing' : `${left} things`} can still be read`) : machine.done(), 'Send it');
  const text = words.map(({ text: word, secret }) => {
    const button = press('pc-word', () => {
      if (!secret) return machine.mistake(`“${word.replace(/[.,]$/, '')}” gives nothing away`);
      button.classList.add('is-black');
      button.disabled = true;
      left--;
      if (!left) send.focus();
    }, word);
    return button;
  });
  return {
    body: el('div', 'pc-letter', el('p', 'pc-rule', 'Black out: ', el('b', '', rule.toLowerCase())), el('div', 'pc-typed', ...text.flatMap((word) => [word, ' '])), send),
    key: ({ key }) => {
      if (key === 'ArrowRight' || key === 'ArrowDown') step(text, 1);
      else if (key === 'ArrowLeft' || key === 'ArrowUp') step(text, -1);
      else return false;
      return true;
    },
  };
};

// --- PostMaster, writing ---

const PARTS = ['How it begins', 'What happens now', 'How it ends'];

/** A letter that writes itself, one sentence at a time, if he lets it. */
export const apology: Launch<ApologyTicket> = ({ client, wrong, parts }, machine) => {
  let at = 0;
  const letter = el('div', 'pc-draft', el('p', '', `To: ${client}`), el('p', '', `Subject: ${wrong}`), el('hr'));
  const options = el('div', 'pc-sentences');
  const choose = (i: number): void => {
    const { options: lines, right, hint } = parts[at];
    if (i !== right) return machine.mistake(hint);
    letter.append(el('p', 'is-written', lines[i]));
    if (++at === parts.length) return machine.done();
    show();
  };
  function show(): void {
    options.replaceChildren(el('small', '', PARTS[at]), ...parts[at].options.map((line, i) => press('pc-sentence', () => choose(i), el('b', '', `${i + 1} `), line)));
  }
  show();
  return {
    body: el('div', 'pc-mail', letter, options),
    key: (event) => {
      const i = digit(event);
      const buttons = [...options.querySelectorAll<HTMLElement>('button')];
      if (i >= 0 && i < buttons.length) choose(i);
      else if (event.key === 'ArrowDown') step(buttons, 1);
      else if (event.key === 'ArrowUp') step(buttons, -1);
      else return false;
      return true;
    },
  };
};

// --- TypeWright ---

/** A sheet in a typewriter. It does not forgive, but it rounds. */
export const memo: Launch<MemoTicket> = ({ lines }, machine) => {
  let at = 0;
  const wanted = el('p', 'pc-wanted');
  const field = el('input', 'pc-typing');
  field.setAttribute('aria-label', 'Type the line above');
  field.spellcheck = false;
  field.autocomplete = 'off';
  const paper = el('div', 'pc-typed');
  const mark = (): void => {
    const line = lines[at];
    wanted.replaceChildren(...[...line].map((letter, i) => el('span', i < field.value.length ? (field.value[i] === letter ? 'is-good' : 'is-bad') : '', letter)));
  };
  const next = (): void => {
    const line = lines[at];
    const wrong = typos(line, field.value.trim());
    if (field.value.trim().length < line.length * 0.7) return machine.note('There is more on that line');
    // One slip on a line is a personality. Every two after that are a mistake.
    for (let i = 1; i < Math.min(5, wrong); i += 2) machine.mistake(`${wrong} wrong letters`);
    paper.append(el('p', '', field.value.trim()));
    field.value = '';
    if (++at === lines.length) return machine.done();
    mark();
  };
  field.addEventListener('input', () => {
    mark();
    if (field.value === lines[at]) next();
  });
  mark();
  requestAnimationFrame(() => field.focus());
  return {
    body: el('div', 'pc-writer', paper, wanted, field),
    key: ({ key }) => {
      if (key !== 'Enter') return document.activeElement === field && key !== 'Escape';
      next();
      return true;
    },
  };
};
