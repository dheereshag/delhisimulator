import { patched, PATCHES, passes, rosterFaults, type ChartKind, type ChartTicket, type CodeTicket, type FormulaTicket, type RosterTicket, type SlotTicket } from '../../../game/life/office/tickets/figures.ts';
import { el } from '../../dom.ts';
import { digit, step, type Launch } from './program.ts';

const press = (label: string, className: string, onClick: () => void): HTMLButtonElement => {
  const button = el('button', className, label);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
};

// --- SumSheet ---

const LETTERS = ['', 'A', 'B', 'C', 'D'];

/** A sheet like a sheet: click the row that lies, then choose what belongs in the cell. */
export const formula: Launch<FormulaTicket> = ({ rows, broken, fixes, right }, machine) => {
  const line = el('div', 'pc-formula', el('b', '', 'D2'), el('span', '', rows[0].formula));
  const totals = rows.map(({ value }) => press(String(value), 'pc-cell pc-total', () => {}));
  let found = false;

  const choose = (i: number): void => {
    if (i === right) {
      totals[broken].textContent = String(rows[broken].count * rows[broken].price);
      return machine.done();
    }
    machine.mistake(`${fixes[i]} makes it worse, in a new way`);
  };
  const repair = (): void => {
    found = true;
    line.replaceChildren(el('b', '', `D${broken + 2}`), ...fixes.map((fix, i) => press(`${i + 1}  ${fix}`, 'pc-fix', () => choose(i))));
    machine.note('That is the one. What should it say?');
  };
  const inspect = (i: number): void => {
    if (found) return;
    totals.forEach((cell, j) => cell.classList.toggle('is-on', i === j));
    line.replaceChildren(el('b', '', `D${i + 2}`), el('span', '', rows[i].formula));
    if (i === broken) return repair();
    machine.mistake(`Row ${i + 2} is right. ${rows[i].count} times ${rows[i].price} is ${rows[i].value}`);
  };
  totals.forEach((cell, i) => cell.addEventListener('click', () => inspect(i)));

  const head = el('div', 'pc-row pc-head', ...LETTERS.map((letter) => el('span', '', letter || ' ')));
  const names = el('div', 'pc-row', el('i', '', '1'), ...['Item', 'Count', 'Price', 'Total'].map((name) => el('b', 'pc-cell', name)));
  const body = rows.map(({ name, count, price }, i) =>
    el('div', 'pc-row', el('i', '', String(i + 2)), el('span', 'pc-cell', name), el('span', 'pc-cell is-number', String(count)), el('span', 'pc-cell is-number', String(price)), totals[i]));
  return {
    body: el('div', 'pc-sheet', line, el('div', 'pc-grid', head, names, ...body)),
    key: (event) => {
      if (found && digit(event) >= 0 && digit(event) < fixes.length) choose(digit(event));
      else if (event.key === 'ArrowDown') step(totals, 1);
      else if (event.key === 'ArrowUp') step(totals, -1);
      else return false;
      return true;
    },
  };
};

// --- Line Editor ---

/** A dark screen, one missing line and two tests that know better. */
export const code: Launch<CodeTicket> = (ticket, machine) => {
  const { name, args, asks, choices, cases } = ticket;
  let at = 0;
  const slot = el('span', 'pc-slot');
  const tests = el('div', 'pc-tests');
  const show = (): void => { slot.textContent = patched(choices[at], args); };
  const turn = (by: number): void => {
    at = (at + by + choices.length) % choices.length;
    show();
    tests.replaceChildren(el('div', '', 'Not run yet'));
  };
  const run = (): void => {
    tests.replaceChildren(...cases.map(({ a, b, expected }) => {
      const got = PATCHES[choices[at]](a, b);
      return el('div', got === expected ? 'is-good' : 'is-bad', `${got === expected ? 'ok  ' : 'FAIL'} ${name}(${a}, ${b})  wanted ${expected}${got === expected ? '' : `, got ${got}`}`);
    }));
    if (passes(ticket, choices[at])) machine.done();
    else machine.mistake('The tests are not happy');
  };
  turn(0);
  return {
    body: el('div', 'pc-editor',
      el('div', 'is-comment', `// ${asks}`),
      el('div', '', `function ${name}(${args.join(', ')}) {`),
      el('div', 'pc-line', '  return ', press('◂', 'pc-turn', () => turn(-1)), slot, press('▸', 'pc-turn', () => turn(1)), ';'),
      el('div', '', '}'), tests, press('Run tests', 'pc-run', run)),
    key: ({ key }) => {
      if (key === 'ArrowLeft' || key === 'ArrowUp') turn(-1);
      else if (key === 'ArrowRight' || key === 'ArrowDown') turn(1);
      else if (key === 'Enter') run();
      else return false;
      return true;
    },
  };
};

// --- WhoWhen ---

/** A wall planner. Boxes go on and off until nobody complains. */
export const roster: Launch<RosterTicket> = (ticket, machine) => {
  const { people, days, need, most } = ticket;
  const plan = people.map(() => days.map(() => false));
  const faults = el('ul', 'pc-faults');
  const boxes: HTMLButtonElement[][] = people.map(({ name, off }, p) => days.map((day, d) => {
    const box = press(off === d ? 'off' : '', `pc-shift ${off === d ? 'is-off' : ''}`, () => {
      plan[p][d] = !plan[p][d];
      refresh();
    });
    box.setAttribute('aria-label', `${name}, ${day}`);
    return box;
  }));
  const hang = press('Hang it up', 'pc-button is-main', () => {
    const [first] = rosterFaults(ticket, plan);
    if (first) machine.mistake(first);
    else machine.done();
  });
  function refresh(): void {
    boxes.forEach((week, p) => week.forEach((box, d) => {
      box.classList.toggle('is-on', plan[p][d]);
      box.setAttribute('aria-pressed', String(plan[p][d]));
    }));
    const left = rosterFaults(ticket, plan);
    faults.replaceChildren(...(left.length ? left.slice(0, 5) : ['It adds up. Somebody should photograph this']).map((fault) => el('li', '', fault)));
  }
  refresh();
  const head = el('div', 'pc-week', el('span'), ...days.map((day) => el('b', '', day)));
  const move = (dx: number, dy: number): void => {
    const p = Math.max(0, boxes.findIndex((week) => week.includes(document.activeElement as HTMLButtonElement)));
    const d = boxes[p].indexOf(document.activeElement as HTMLButtonElement);
    boxes[(p + dy + people.length) % people.length][(Math.max(0, d) + dx + days.length) % days.length].focus();
  };
  const body = el('div', 'pc-planner',
    el('p', '', `${need} people every day, nobody more than ${most} days.`),
    head, ...people.map(({ name }, p) => el('div', 'pc-week', el('span', '', name), ...boxes[p])), faults, hang);
  body.style.setProperty('--days', String(days.length));
  return {
    body,
    key: ({ key }) => {
      const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[key];
      if (by) move(...by);
      return !!by;
    },
  };
};

// --- PictureChart ---

const INKS = ['#6a2c3a', '#5c6b4e', '#d9a441', '#3d5a74', '#9b6a48', '#7a7463', '#a34b3a', '#4f7a72'];

function svg(tag: string, set: Record<string, string | number>, ...children: SVGElement[]): SVGElement {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(set)) element.setAttribute(name, String(value));
  element.append(...children);
  return element;
}

const [W, H] = [150, 96];

function bars(values: readonly number[], from: number): SVGElement[] {
  const top = Math.max(...values);
  const width = (W - 24) / values.length;
  return values.map((value, i) => {
    const h = Math.max(2, (value - from) / (top - from) * (H - 24));
    return svg('rect', { x: 18 + i * width, y: H - 12 - h, width: width - 4, height: h, fill: INKS[i % 5] });
  });
}

function slices(values: readonly number[], squash: number): SVGElement[] {
  const sum = values.reduce((a, b) => a + b);
  let angle = -Math.PI / 2;
  const at = (turn: number): string => `${75 + Math.cos(turn) * 40} ${46 + Math.sin(turn) * 40 * squash}`;
  return values.map((value, i) => {
    const start = at(angle);
    const sweep = value / sum * Math.PI * 2;
    angle += sweep;
    return svg('path', { d: `M75 46 L${start} A40 ${40 * squash} 0 ${sweep > Math.PI ? 1 : 0} 1 ${at(angle)} Z`, fill: INKS[i % INKS.length], stroke: '#ece5cf' });
  });
}

const axis = (from: number): SVGElement[] => [svg('path', { d: `M16 8 V${H - 12} H${W - 4}`, fill: 'none', stroke: '#22201c' }), label(2, H - 12, String(from))];

function label(x: number, y: number, words: string): SVGElement {
  const text = svg('text', { x, y, 'font-size': 9, fill: '#22201c' });
  text.textContent = words;
  return text;
}

const DRAW: Record<ChartKind, (values: readonly number[]) => SVGElement[]> = {
  line: (values) => [...axis(0), svg('polyline', {
    points: values.map((value, i) => `${20 + i * (W - 30) / (values.length - 1)},${H - 12 - value / 100 * (H - 24)}`).join(' '), fill: 'none', stroke: INKS[0], 'stroke-width': 3,
  })],
  bars: (values) => [...axis(0), ...bars(values, 0)],
  cut: (values) => {
    const from = Math.min(...values) - 2;
    return [...axis(from), ...bars(values, from)];
  },
  pie: (values) => slices(values, 1),
  // Three dimensions: a dark side below the lid.
  cake: (values) => [svg('path', { d: 'M35 46 v16 a40 18 0 0 0 80 0 v-16 z', fill: '#3b2a22' }), ...slices(values, 0.45)],
};
const CHART_NAMES: Record<ChartKind, string> = { line: 'Line', bars: 'Bars from zero', cut: 'Bars, zoomed in', pie: 'Pie', cake: 'Pie, now in 3-D' };

/** A gallery of pictures of the same numbers. One of them tells the truth. */
export const chart: Launch<ChartTicket> = ({ rounds }, machine) => {
  let round = 0;
  const body = el('div', 'pc-gallery');
  const choose = (i: number): void => {
    const { options, right, why } = rounds[round];
    if (options[i] !== right) return machine.mistake(why);
    if (++round === rounds.length) return machine.done();
    machine.note(`${why}. Next`);
    show();
  };
  function show(): void {
    const { asks, values, options } = rounds[round];
    body.replaceChildren(
      el('p', '', `“${asks}”`, el('small', '', ` ${round + 1} of ${rounds.length}`)),
      el('div', 'pc-frames', ...options.map((kind, i) => {
        const frame = press('', 'pc-frame', () => choose(i));
        frame.append(svg('svg', { viewBox: `0 0 ${W} ${H}` }, ...DRAW[kind](values)), `${i + 1}  ${CHART_NAMES[kind]}`);
        return frame;
      })));
  }
  show();
  return {
    body,
    key: (event) => {
      const i = digit(event);
      if (i >= 0 && i < rounds[round].options.length) choose(i);
      else if (event.key === 'ArrowRight') step([...body.querySelectorAll<HTMLElement>('.pc-frame')], 1);
      else if (event.key === 'ArrowLeft') step([...body.querySelectorAll<HTMLElement>('.pc-frame')], -1);
      else return false;
      return true;
    },
  };
};

// --- DayPlanner ---

const clock = (half: number): string => `${(9 + Math.floor((half + 2) / 2)) % 12 || 12}:${half % 2 ? '30' : '00'}`;

/** Everybody's day as a strip of tape. Somewhere all the tapes have the same hole. */
export const slot: Launch<SlotTicket> = ({ length, people, starts }, machine) => {
  const halves = people[0].busy.length;
  let at = 0;
  const window = el('div', 'pc-window');
  const place = (half: number): void => {
    at = Math.max(0, Math.min(halves - length, half));
    window.style.gridColumn = `${at + 2} / span ${length}`;
    window.textContent = clock(at);
  };
  const book = (): void => {
    if (starts.includes(at)) return machine.done();
    const busy = people.find(({ busy: taken }) => taken.slice(at, at + length).some(Boolean))!;
    machine.mistake(`${busy.name} is busy then`);
  };
  const hours = el('div', 'pc-strip pc-hours', el('span'), ...Array.from({ length: halves }, (_, i) => el('small', '', i % 2 ? '' : clock(i))));
  const strips = people.map(({ name, busy }) => el('div', 'pc-strip', el('span', '', name), ...busy.map((taken, i) => {
    const cell = el('i', taken ? 'is-busy' : '');
    cell.addEventListener('click', () => { place(i); book(); });
    cell.addEventListener('mouseenter', () => place(i));
    return cell;
  })));
  const finder = el('div', 'pc-strip pc-finder', el('span', '', 'Meeting'), window);
  place(0);
  const body = el('div', 'pc-day', el('p', '', `Everybody, for ${length === 3 ? 'an hour and a half' : 'one hour'}.`), hours, ...strips, finder, press('Book it', 'pc-button is-main', book));
  body.style.setProperty('--halves', String(halves));
  return {
    body,
    key: ({ key }) => {
      if (key === 'ArrowLeft') place(at - 1);
      else if (key === 'ArrowRight') place(at + 1);
      else if (key === 'Enter') book();
      else return false;
      return true;
    },
  };
};
